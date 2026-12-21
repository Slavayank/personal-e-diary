use crate::{platform, power, service};
use chrono::{DateTime, FixedOffset, NaiveDate, TimeDelta};
use serde::{Deserialize, Serialize};
use std::{collections::BTreeMap, fs, io, path::PathBuf, time::Instant};
use windows_sys::Win32::{
    Foundation::CloseHandle,
    System::{
        StationsAndDesktops::*,
        SystemInformation::GetTickCount,
        Threading::{OpenProcess, PROCESS_QUERY_LIMITED_INFORMATION, QueryFullProcessImageNameW},
    },
    UI::WindowsAndMessaging::{
        GetClassNameW, GetForegroundWindow, GetWindowTextW, GetWindowThreadProcessId,
    },
};

const IDLE_MS: u32 = 180_000;
const MAX_SAMPLE_MS: u64 = 2_500;
const WINDOWS_SHELL: &str = "diary-windows-shell.exe";

fn explorer_process(class: &str) -> &'static str {
    match class {
        "CabinetWClass" | "ExploreWClass" => "explorer.exe",
        _ => WINDOWS_SHELL,
    }
}

fn app_label(app: &str) -> String {
    if is_browser(app) {
        return "Browser".into();
    }
    let label = match app {
        WINDOWS_SHELL
        | "shellexperiencehost.exe"
        | "startmenuexperiencehost.exe"
        | "sihost.exe"
        | "searchhost.exe"
        | "searchapp.exe"
        | "searchui.exe"
        | "textinputhost.exe"
        | "lockapp.exe"
        | "logonui.exe"
        | "taskhostw.exe"
        | "runtimebroker.exe"
        | "applicationframehost.exe"
        | "systemsettings.exe"
        | "windowsinternal.composableshell.experiences.textinput.inputapp.exe"
        | "shelldialoghost.exe"
        | "shellhost.exe"
        | "widgetservice.exe"
        | "widgets.exe"
        | "dwm.exe"
        | "ctfmon.exe" => "Windows interface",
        "active-time.exe" => "Active time",
        "explorer.exe" => "File Explorer",
        "chatgpt.exe" => "ChatGPT",
        "code.exe" => "Visual Studio Code",
        "code - insiders.exe" => "Visual Studio Code Insiders",
        "windowsterminal.exe" | "wt.exe" => "Windows Terminal",
        "powershell.exe" | "pwsh.exe" => "PowerShell",
        "cmd.exe" => "Command Prompt",
        "notepad.exe" => "Notepad",
        "calc.exe" | "calculatorapp.exe" => "Calculator",
        "mspaint.exe" | "paintapp.exe" => "Paint",
        "snippingtool.exe" => "Snipping Tool",
        "taskmgr.exe" => "Task Manager",
        "winword.exe" => "Microsoft Word",
        "excel.exe" => "Microsoft Excel",
        "powerpnt.exe" => "Microsoft PowerPoint",
        "outlook.exe" | "olk.exe" => "Microsoft Outlook",
        "telegram.exe" => "Telegram",
        "discord.exe" => "Discord",
        "obsidian.exe" => "Obsidian",
        "slack.exe" => "Slack",
        "spotify.exe" => "Spotify",
        "other.exe" => "Other application",
        _ => {
            let name = app.strip_suffix(".exe").unwrap_or(app);
            let mut chars = name.chars();
            return chars
                .next()
                .into_iter()
                .flat_map(char::to_uppercase)
                .chain(chars)
                .collect();
        }
    };
    label.to_owned()
}

struct Focus {
    app: String,
    site: Option<&'static str>,
    idle_ms: u32,
}

fn is_browser(app: &str) -> bool {
    matches!(
        app,
        "chrome.exe"
            | "chromium.exe"
            | "ego.exe"
            | "ego-browser.exe"
            | "egobrowser.exe"
            | "msedge.exe"
            | "firefox.exe"
            | "brave.exe"
            | "opera.exe"
            | "vivaldi.exe"
            | "browser.exe"
            | "yandex.exe"
            | "yandexbrowser.exe"
    )
}

fn browser_site(app: &str, title: &str) -> Option<&'static str> {
    if !is_browser(app) {
        return None;
    }
    let title = title.trim().to_lowercase();
    let title = [
        "google chrome",
        "microsoft edge",
        "mozilla firefox",
        "brave",
        "opera",
        "vivaldi",
        "яндекс браузер",
        "яндекс.браузер",
        "yandex browser",
        "ego browser",
        "ego",
        "chromium",
    ]
    .iter()
    .find_map(|browser| {
        title
            .strip_suffix(&format!(" - {browser}"))
            .or_else(|| title.strip_suffix(&format!(" — {browser}")))
    })
    .unwrap_or(&title);
    for (name, domain) in [
        ("github", "github.com"),
        ("youtube", "youtube.com"),
        ("stackoverflow", "stackoverflow.com"),
        ("stack overflow", "stackoverflow.com"),
        ("wikipedia", "wikipedia.org"),
        ("википедия", "wikipedia.org"),
        ("google search", "google.com"),
        ("поиск в google", "google.com"),
        ("reddit", "reddit.com"),
        ("chatgpt", "chatgpt.com"),
        ("todoist", "todoist.com"),
    ] {
        if title == name
            || [" - ", " — ", " · ", " | ", " / ", ": "]
                .iter()
                .any(|separator| {
                    title
                        .strip_suffix(name)
                        .is_some_and(|prefix| prefix.ends_with(separator))
                        || title
                            .strip_prefix(name)
                            .is_some_and(|suffix| suffix.starts_with(separator))
                })
        {
            return Some(domain);
        }
    }
    None
}

fn on_input_desktop() -> bool {
    unsafe {
        let desktop = OpenInputDesktop(0, 0, DESKTOP_READOBJECTS);
        if desktop.is_null() {
            return false;
        }
        let mut name = [0u16; 64];
        let mut required = 0;
        let ok = GetUserObjectInformationW(
            desktop,
            UOI_NAME,
            name.as_mut_ptr().cast(),
            size_of_val(&name) as u32,
            &mut required,
        );
        CloseDesktop(desktop);
        ok != 0
            && String::from_utf16_lossy(&name)
                .trim_end_matches('\0')
                .eq_ignore_ascii_case("Default")
    }
}

fn focus(sites: bool, detail: bool) -> Option<Focus> {
    unsafe {
        let idle_ms = GetTickCount().wrapping_sub(power::last_input_tick()?);
        let window = GetForegroundWindow();
        if window.is_null() {
            return None;
        }
        let mut pid = 0;
        GetWindowThreadProcessId(window, &mut pid);
        if pid == 0 || pid == std::process::id() {
            return None;
        }
        if !detail {
            return Some(Focus {
                app: "active-time.exe".into(),
                site: None,
                idle_ms,
            });
        }
        let process = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, 0, pid);
        if process.is_null() {
            return None;
        }
        let mut image = [0u16; 1024];
        let mut length = image.len() as u32;
        let ok = QueryFullProcessImageNameW(process, 0, image.as_mut_ptr(), &mut length);
        CloseHandle(process);
        if ok == 0 {
            return None;
        }
        let image = String::from_utf16_lossy(&image[..length as usize]);
        let mut app = image.rsplit('\\').next()?.to_lowercase();
        if app == "explorer.exe" {
            let mut class = [0u16; 128];
            let length = GetClassNameW(window, class.as_mut_ptr(), class.len() as i32);
            if length > 0 {
                app = explorer_process(&String::from_utf16_lossy(&class[..length as usize])).into();
            }
        }
        let site = if sites && is_browser(&app) {
            let mut title = [0u16; 1024];
            let length = GetWindowTextW(window, title.as_mut_ptr(), title.len() as i32);
            let title = String::from_utf16_lossy(&title[..length as usize]);
            browser_site(&app, &title)
        } else {
            None
        };
        Some(Focus { app, site, idle_ms })
    }
}

#[derive(Default, Deserialize, Serialize)]
pub(crate) struct Day {
    pub(crate) apps: BTreeMap<String, u64>,
    pub(crate) sites: BTreeMap<String, u64>,
}

impl Day {
    fn add(&mut self, focus: &Focus, ms: u64) {
        *self.apps.entry(focus.app.clone()).or_default() += ms;
        if let Some(site) = focus.site {
            *self.sites.entry(site.to_owned()).or_default() += ms;
        }
    }
}

struct Sample {
    at: DateTime<FixedOffset>,
    clock: Instant,
    foreground: Option<Focus>,
    desktop_active: bool,
}

#[derive(Default)]
pub struct Tracker {
    previous: Option<Sample>,
    days: BTreeMap<NaiveDate, Day>,
    dirty: bool,
    pub deleting: bool,
    pub profile: u64,
    pub sites: bool,
    pub detail: bool,
    pub idle: u32,
}

fn path(profile: u64, date: NaiveDate) -> PathBuf {
    platform::dir()
        .join(profile.to_string())
        .join("activity")
        .join(format!("{date}.json"))
}

fn load(profile: u64, date: NaiveDate) -> io::Result<Day> {
    match fs::read(path(profile, date)) {
        Ok(bytes) => Ok(serde_json::from_slice(&bytes)?),
        Err(error) if error.kind() == io::ErrorKind::NotFound => Ok(Day::default()),
        Err(error) => Err(error),
    }
}

impl Tracker {
    pub fn pause(&mut self) {
        self.previous = None;
    }

    pub fn sample(&mut self) -> io::Result<()> {
        if self.deleting {
            self.pause();
            return Ok(());
        }
        let desktop_active = on_input_desktop();
        let current = Sample {
            at: service::now(),
            clock: Instant::now(),
            foreground: desktop_active
                .then(|| focus(self.sites, self.detail))
                .flatten(),
            desktop_active,
        };
        self.record(current)
    }

    fn record(&mut self, current: Sample) -> io::Result<()> {
        let previous = self.previous.replace(current);
        let current = self.previous.as_ref().unwrap();
        let Some(previous) = previous else {
            return Ok(());
        };
        let Some(focus) = previous.foreground else {
            return Ok(());
        };
        let elapsed = current.clock.duration_since(previous.clock).as_millis() as u64;
        let wall = (current.at - previous.at).num_milliseconds();
        if !current.desktop_active
            || elapsed > MAX_SAMPLE_MS
            || !(1..=MAX_SAMPLE_MS as i64).contains(&wall)
            || wall.abs_diff(elapsed as i64) > 250
        {
            return Ok(());
        }
        let credited = elapsed.min(wall as u64).min(u64::from(
            (if self.idle == 0 {
                IDLE_MS
            } else {
                self.idle * 60000
            })
            .saturating_sub(focus.idle_ms),
        ));
        let mut start = previous.at;
        let end = start + TimeDelta::milliseconds(credited as i64);
        while start < end {
            let date = start.date_naive();
            let boundary = date
                .succ_opt()
                .unwrap()
                .and_hms_opt(0, 0, 0)
                .unwrap()
                .and_local_timezone(*start.offset())
                .unwrap();
            let until = end.min(boundary);
            let ms = (until - start).num_milliseconds() as u64;
            if ms > 0 {
                if let std::collections::btree_map::Entry::Vacant(day) = self.days.entry(date) {
                    day.insert(load(self.profile, date)?);
                }
                self.days.get_mut(&date).unwrap().add(&focus, ms);
                self.dirty = true;
            }
            start = until;
        }
        Ok(())
    }

    pub fn flush(&mut self) -> io::Result<()> {
        if self.dirty && !self.deleting {
            for (&date, day) in &self.days {
                platform::atomic(&path(self.profile, date), &serde_json::to_vec(day)?)?;
            }
            self.days
                .retain(|date, _| *date == service::now().date_naive());
            self.dirty = false;
        }
        Ok(())
    }

    pub fn report(&self, date: NaiveDate) -> io::Result<(String, String, String)> {
        let stored;
        let day = match self.days.get(&date) {
            Some(day) => day,
            None => {
                stored = load(self.profile, date)?;
                &stored
            }
        };
        let mut apps = BTreeMap::new();
        for (name, ms) in &day.apps {
            *apps.entry(app_label(name)).or_default() += ms;
        }
        let system = apps
            .remove_entry("Windows interface")
            .map_or_else(String::new, |(label, ms)| {
                rows(&BTreeMap::from([(label, ms)]))
            });
        Ok((rows(&apps), rows(&day.sites), system))
    }
}

fn rows(totals: &BTreeMap<String, u64>) -> String {
    let mut entries: Vec<_> = totals.iter().collect();
    entries.sort_by(|(a, x), (b, y)| y.cmp(x).then_with(|| a.cmp(b)));
    if entries.is_empty() {
        return "No data yet".into();
    }
    entries
        .iter()
        .map(|(name, ms)| {
            let seconds = **ms / 1000;
            if seconds >= 3600 {
                format!(
                    "{name}  ·  {} h {:02} min",
                    seconds / 3600,
                    seconds / 60 % 60
                )
            } else if seconds >= 60 {
                format!("{name}  ·  {} min {:02} s", seconds / 60, seconds % 60)
            } else if seconds > 0 {
                format!("{name}  ·  {seconds} s")
            } else {
                format!("{name}  ·  <1 s")
            }
        })
        .collect::<Vec<_>>()
        .join("\n")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn explorer_windows_and_shell_have_separate_labels() {
        assert_eq!(
            app_label(explorer_process("CabinetWClass")),
            "File Explorer"
        );
        assert_eq!(
            app_label(explorer_process("Shell_TrayWnd")),
            "Windows interface"
        );
        assert_eq!(app_label("shellexperiencehost.exe"), "Windows interface");
        assert_eq!(app_label("chatgpt.exe"), "ChatGPT");
        assert_eq!(app_label("sample.exe"), "Sample");
    }

    #[test]
    fn site_requires_browser_and_recognizable_title() {
        assert_eq!(
            browser_site(
                "chrome.exe",
                "Pull requests · ActivityWatch · GitHub - Google Chrome"
            ),
            Some("github.com")
        );
        assert_eq!(
            browser_site("firefox.exe", "Documents — Mozilla Firefox"),
            None
        );
        assert_eq!(browser_site("code.exe", "GitHub"), None);
        assert_eq!(
            browser_site("msedge.exe", "How to use youtube - Microsoft Edge"),
            None
        );
    }

    #[test]
    fn clips_idle_time_and_splits_at_local_midnight() {
        let at = DateTime::parse_from_rfc3339("2026-12-11T23:59:59.600+00:00").unwrap();
        let clock = Instant::now();
        let mut tracker = Tracker::default();
        let first = at.date_naive();
        let second = first.succ_opt().unwrap();
        tracker.days.insert(first, Day::default());
        tracker.days.insert(second, Day::default());
        tracker
            .record(Sample {
                at,
                clock,
                foreground: Some(Focus {
                    app: "chrome.exe".into(),
                    site: Some("github.com"),
                    idle_ms: IDLE_MS - 700,
                }),
                desktop_active: true,
            })
            .unwrap();
        tracker
            .record(Sample {
                at: at + TimeDelta::seconds(1),
                clock: clock + std::time::Duration::from_secs(1),
                foreground: Some(Focus {
                    app: "chrome.exe".into(),
                    site: Some("github.com"),
                    idle_ms: IDLE_MS + 300,
                }),
                desktop_active: true,
            })
            .unwrap();
        assert_eq!(tracker.days[&first].apps["chrome.exe"], 400);
        assert_eq!(tracker.days[&second].sites["github.com"], 300);
        tracker
            .record(Sample {
                at: at + TimeDelta::seconds(2),
                clock: clock + std::time::Duration::from_secs(2),
                foreground: None,
                desktop_active: true,
            })
            .unwrap();
        assert_eq!(tracker.days[&second].apps["chrome.exe"], 300);
    }

    #[test]
    fn first_sample_after_pause_does_not_credit_the_previous_window() {
        let at = DateTime::parse_from_rfc3339("2026-12-11T12:00:00+00:00").unwrap();
        let clock = Instant::now();
        let mut tracker = Tracker::default();
        let date = at.date_naive();
        tracker.days.insert(date, Day::default());
        let sample = |seconds| Sample {
            at: at + TimeDelta::seconds(seconds as i64),
            clock: clock + std::time::Duration::from_secs(seconds),
            foreground: Some(Focus {
                app: "chrome.exe".into(),
                site: None,
                idle_ms: 0,
            }),
            desktop_active: true,
        };
        tracker.record(sample(0)).unwrap();
        tracker.pause();
        tracker.record(sample(1)).unwrap();
        assert!(tracker.days[&date].apps.is_empty());
        tracker.record(sample(2)).unwrap();
        assert_eq!(tracker.days[&date].apps["chrome.exe"], 1000);
    }
}
