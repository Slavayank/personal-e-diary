use crate::platform;
use std::{cell::Cell, io, ptr};
use windows_sys::{
    Win32::{
        Foundation::{HMODULE, HWND, LPARAM, LRESULT, WPARAM},
        System::{
            LibraryLoader::GetModuleHandleW,
            Power::{
                HPOWERNOTIFY, RegisterPowerSettingNotification, RegisterSuspendResumeNotification,
                UnregisterPowerSettingNotification, UnregisterSuspendResumeNotification,
            },
            SystemServices::GUID_SESSION_DISPLAY_STATUS,
        },
        UI::{
            Input::KeyboardAndMouse::{GetLastInputInfo, LASTINPUTINFO},
            WindowsAndMessaging::*,
        },
    },
    core::GUID,
};

const WINDOW_CLASS: &str = "PersonalDiaryWidgetPowerMonitor";
const DISPLAY_OFF: u32 = 0;
const DISPLAY_ON: u32 = 1;
const DISPLAY_DIMMED: u32 = 2;

#[derive(Clone, Copy, Default)]
struct PowerState {
    display_off: bool,
    suspended: bool,
    waiting_for_input: bool,
    input_before_sleep: Option<u32>,
    interrupted: bool,
}

impl PowerState {
    fn display(&mut self, display: u32) {
        let off = match display {
            DISPLAY_OFF => true,
            DISPLAY_ON | DISPLAY_DIMMED => false,
            _ => return,
        };
        if self.display_off != off {
            self.display_off = off;
            self.interrupted = true;
        }
    }

    fn suspend(&mut self, last_input: Option<u32>) {
        if !self.suspended {
            self.input_before_sleep = last_input;
        }
        self.suspended = true;
        self.waiting_for_input = true;
        self.interrupted = true;
    }

    fn resume(&mut self, with_user: bool) {
        self.suspended = false;
        if with_user {
            self.waiting_for_input = false;
        }
        self.interrupted = true;
    }

    fn sample_allowed(&mut self, saver_running: bool, input: Option<u32>) -> bool {
        if !self.suspended
            && self.waiting_for_input
            && input.is_some()
            && self.input_before_sleep != input
        {
            self.waiting_for_input = false;
        }
        !self.suspended && !self.display_off && !self.waiting_for_input && !saver_running
    }
}

#[repr(C)]
struct DisplayNotification {
    setting: GUID,
    length: u32,
    state: u32,
}

pub struct PowerMonitor {
    window: HWND,
    instance: HMODULE,
    display: HPOWERNOTIFY,
    suspend: HPOWERNOTIFY,
    state: Box<Cell<PowerState>>,
}

impl PowerMonitor {
    pub fn new() -> io::Result<Self> {
        let name = platform::wide(WINDOW_CLASS);
        let state = Box::new(Cell::new(PowerState::default()));
        unsafe {
            let instance = GetModuleHandleW(ptr::null());
            let class = WNDCLASSW {
                lpfnWndProc: Some(window_proc),
                hInstance: instance,
                lpszClassName: name.as_ptr(),
                ..Default::default()
            };
            if RegisterClassW(&class) == 0 {
                return Err(io::Error::last_os_error());
            }
            // A hidden top-level window receives power broadcasts even while the widget is in the tray.
            let window = CreateWindowExW(
                WS_EX_TOOLWINDOW,
                name.as_ptr(),
                ptr::null(),
                WS_POPUP,
                0,
                0,
                0,
                0,
                ptr::null_mut(),
                ptr::null_mut(),
                instance,
                ptr::from_ref(state.as_ref()).cast(),
            );
            if window.is_null() {
                let error = io::Error::last_os_error();
                UnregisterClassW(name.as_ptr(), instance);
                return Err(error);
            }
            let mut monitor = Self {
                window,
                instance,
                state,
                display: 0,
                suspend: 0,
            };
            monitor.display = RegisterPowerSettingNotification(
                window,
                &GUID_SESSION_DISPLAY_STATUS,
                DEVICE_NOTIFY_WINDOW_HANDLE,
            );
            if monitor.display == 0 {
                eprintln!(
                    "Windows display notifications are unavailable: {}",
                    io::Error::last_os_error()
                );
            }
            monitor.suspend =
                RegisterSuspendResumeNotification(window, DEVICE_NOTIFY_WINDOW_HANDLE);
            if monitor.suspend == 0 {
                eprintln!(
                    "Direct sleep registration failed: {}",
                    io::Error::last_os_error()
                );
            }
            Ok(monitor)
        }
    }

    pub fn poll(&self, saver_running: bool) -> (bool, bool) {
        let mut state = self.state.get();
        let input = if state.waiting_for_input && !state.suspended {
            last_input_tick()
        } else {
            None
        };
        let allowed = state.sample_allowed(saver_running, input);
        let interrupted = std::mem::take(&mut state.interrupted);
        self.state.set(state);
        (allowed, interrupted)
    }
}

impl Drop for PowerMonitor {
    fn drop(&mut self) {
        unsafe {
            if self.suspend != 0 {
                UnregisterSuspendResumeNotification(self.suspend);
            }
            if self.display != 0 {
                UnregisterPowerSettingNotification(self.display);
            }
            DestroyWindow(self.window);
            UnregisterClassW(platform::wide(WINDOW_CLASS).as_ptr(), self.instance);
        }
    }
}

unsafe extern "system" fn window_proc(
    window: HWND,
    message: u32,
    kind: WPARAM,
    data: LPARAM,
) -> LRESULT {
    unsafe {
        if message == WM_NCCREATE {
            let create = &*(data as *const CREATESTRUCTW);
            SetWindowLongPtrW(window, GWLP_USERDATA, create.lpCreateParams as isize);
        }
        if message == WM_POWERBROADCAST {
            let cell = GetWindowLongPtrW(window, GWLP_USERDATA) as *const Cell<PowerState>;
            if let Some(cell) = cell.as_ref() {
                let mut state = cell.get();
                match kind as u32 {
                    PBT_APMSUSPEND => state.suspend(last_input_tick()),
                    PBT_APMRESUMEAUTOMATIC | PBT_APMRESUMECRITICAL => state.resume(false),
                    PBT_APMRESUMESUSPEND => state.resume(true),
                    PBT_POWERSETTINGCHANGE if data != 0 => {
                        let header = &*(data
                            as *const windows_sys::Win32::System::Power::POWERBROADCAST_SETTING);
                        let expected = GUID_SESSION_DISPLAY_STATUS;
                        let guid = &header.PowerSetting;
                        if header.DataLength == 4
                            && guid.data1 == expected.data1
                            && guid.data2 == expected.data2
                            && guid.data3 == expected.data3
                            && guid.data4 == expected.data4
                        {
                            let event = &*(data as *const DisplayNotification);
                            state.display(event.state);
                        }
                    }
                    _ => {}
                }
                cell.set(state);
                return 1;
            }
        }
        DefWindowProcW(window, message, kind, data)
    }
}

pub fn last_input_tick() -> Option<u32> {
    let mut input = LASTINPUTINFO {
        cbSize: size_of::<LASTINPUTINFO>() as u32,
        dwTime: 0,
    };
    (unsafe { GetLastInputInfo(&mut input) } != 0).then_some(input.dwTime)
}

pub fn screensaver_running() -> bool {
    let mut running = 0i32;
    let success = unsafe {
        SystemParametersInfoW(
            SPI_GETSCREENSAVERRUNNING,
            0,
            ptr::from_mut(&mut running).cast(),
            0,
        )
    };
    success != 0 && running != 0
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn automatic_wake_waits_for_user_and_saver_is_independent() {
        let mut state = PowerState::default();
        assert!(state.sample_allowed(false, Some(10)));
        state.suspend(Some(10));
        assert!(!state.sample_allowed(false, Some(11)));
        state.resume(false);
        assert!(!state.sample_allowed(false, Some(10)));
        assert!(!state.sample_allowed(true, Some(11)));
        assert!(state.sample_allowed(false, Some(11)));
    }

    #[test]
    fn receives_power_messages_in_a_native_window() {
        let monitor = PowerMonitor::new().unwrap();
        assert_ne!(monitor.display, 0, "display notifications registered");
        assert_ne!(monitor.suspend, 0, "sleep notifications registered");
        let display = |state| {
            let payload = DisplayNotification {
                setting: GUID_SESSION_DISPLAY_STATUS,
                length: 4,
                state,
            };
            unsafe {
                SendMessageW(
                    monitor.window,
                    WM_POWERBROADCAST,
                    PBT_POWERSETTINGCHANGE as usize,
                    ptr::from_ref(&payload) as isize,
                );
            }
        };
        display(DISPLAY_DIMMED);
        assert_eq!(monitor.poll(false), (true, false));
        display(DISPLAY_OFF);
        assert_eq!(monitor.poll(false), (false, true));
        display(DISPLAY_ON);
        assert_eq!(monitor.poll(false), (true, true));
        assert_eq!(monitor.poll(true), (false, false));
        assert_eq!(monitor.poll(false), (true, false));
        for event in [PBT_APMSUSPEND, PBT_APMRESUMEAUTOMATIC] {
            unsafe {
                SendMessageW(monitor.window, WM_POWERBROADCAST, event as usize, 0);
            }
            assert!(!monitor.state.get().sample_allowed(false, None));
        }
        unsafe {
            SendMessageW(
                monitor.window,
                WM_POWERBROADCAST,
                PBT_APMRESUMESUSPEND as usize,
                0,
            );
        }
        assert_eq!(monitor.poll(false), (true, true));
    }
}
