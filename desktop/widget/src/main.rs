#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
mod activity;
mod activity_sync;

mod platform;
mod power;
mod schedule;
mod service;
mod ui;
use slint::ComponentHandle;
use slint::winit_030::{WinitWindowAccessor, winit::platform::windows::WindowAttributesExtWindows};
use std::{cell::RefCell, rc::Rc, sync::mpsc, time::Duration};
use tray_icon::{
    TrayIconBuilder,
    menu::{Menu, MenuEvent, MenuItem},
};
use ui::{About, Settings, Widget};

fn show(ui: &Widget, explicit: bool) {
    ui.set_motion(platform::animations());
    ui.set_reveal(0.0);
    let _ = ui.show();
    platform::position(ui.window(), explicit);
    ui.set_reveal(1.0);
}
fn settings_show(settings: &Settings) {
    let _ = settings.show();
    settings.window().with_winit_window(|w| w.focus_window());
}
fn main() -> Result<(), Box<dyn std::error::Error>> {
    if std::env::args().any(|a| a == "--remove-startup") {
        return Ok(platform::autostart(false)?);
    }
    if std::env::args().any(|a| a == "--diagnose") {
        return diagnose();
    }
    let Some(_instance) = platform::Instance::acquire() else {
        return Ok(());
    };
    slint::BackendSelector::new()
        .backend_name("winit".into())
        .renderer_name("software".into())
        .with_winit_window_attributes_hook(|a| a.with_active(false).with_skip_taskbar(true))
        .select()?;
    let ui = Widget::new()?;
    let settings = Settings::new()?;
    let about = About::new()?;
    let report = ui::ActivityReport::new()?;
    report.invoke_light_theme();
    let tracker = Rc::new(RefCell::new(activity::Tracker::default()));
    about.invoke_light_theme();
    ui.invoke_light_theme();
    settings.invoke_light_theme();
    let state = service::State::load();
    if state.server.is_empty() {
        if let Ok(value) = service::origin(include_str!("../server.txt")) {
            settings.set_server(value.into());
        }
    } else {
        settings.set_server(state.server.clone().into());
    }
    let tracking = Rc::new(std::cell::Cell::new(state.tracking));
    tracker.borrow_mut().profile = state.profile;
    tracker.borrow_mut().sites = state.sites;
    tracker.borrow_mut().detail = state.detail;
    tracker.borrow_mut().idle = state.idle;
    settings.set_detail(state.detail);
    settings.set_idle(if state.idle == 0 {
        "3".into()
    } else {
        state.idle.to_string().into()
    });
    settings.set_tracking(state.tracking);
    settings.set_sites(state.sites);
    settings.set_upload(state.upload);
    settings.set_reminders(state.reminders);
    settings.set_autostart(state.autostart);
    let cached = Rc::new(RefCell::new(service::Cache::load(state.profile)));
    ui.set_heading(service::heading(cached.borrow().as_ref()).into());
    ui.set_body(service::text(cached.borrow().as_ref()).into());
    ui.set_status(
        if state.auth_blocked {
            "Key rejected. Replace it in Settings"
        } else {
            "Refreshing…"
        }
        .into(),
    );
    let (tx, rx) = mpsc::channel();
    let (updates, results) = mpsc::channel();
    let worker = std::thread::spawn(move || service::worker(rx, updates));
    ui.on_open_site(platform::open_site);
    ui.on_open_tracker(platform::open_tracker);
    let link = settings.as_weak();
    settings.on_open_site(move || {
        let view = link.unwrap();
        if service::origin(&view.get_server()).is_err() {
            view.set_status("Enter the HTTPS website address".into());
        } else {
            platform::open_page(&view.get_server(), "#settings")
        }
    });
    let weak = ui.as_weak();
    ui.on_dismiss(move || {
        let _ = weak.unwrap().hide();
    });
    let weak = ui.as_weak();
    ui.window().on_close_requested(move || {
        let _ = weak.unwrap().hide();
        slint::CloseRequestResponse::KeepWindowShown
    });
    let weak = settings.as_weak();
    settings.window().on_close_requested(move || {
        let _ = weak.unwrap().hide();
        slint::CloseRequestResponse::KeepWindowShown
    });
    let sender = tx.clone();
    let weak = settings.as_weak();
    settings.on_save(move || {
        let view = weak.unwrap();
        let _ = sender.send(service::Command::Save(service::State {
            token: view.get_token().trim().to_owned(),
            activity_key: view.get_activity_key().trim().to_owned(),
            server: view.get_server().trim().to_owned(),
            reminders: view.get_reminders(),
            autostart: view.get_autostart(),
            tracking: view.get_tracking(),
            detail: view.get_detail(),
            idle: view.get_idle().trim().parse().unwrap_or(0),
            sites: view.get_sites(),
            upload: view.get_upload(),
            ..Default::default()
        }));
        weak.unwrap().set_token("".into());
        weak.unwrap().set_activity_key("".into());
        weak.unwrap().set_status("Saving…".into());
    });
    let sender = tx.clone();
    let activity_to_delete = tracker.clone();
    settings.on_remove(move || {
        activity_to_delete.borrow_mut().deleting = true;
        let _ = sender.send(service::Command::Delete);
    });
    let menu = Menu::new();
    let show_item = MenuItem::new("Show widget", true, None);
    let open_item = MenuItem::new("Open diary", true, None);
    let settings_item = MenuItem::new("Settings", true, None);
    let exit_item = MenuItem::new("Exit", true, None);
    let about_item = MenuItem::new("About", true, None);
    let activity_item = MenuItem::new("Daily activity", true, None);
    menu.append_items(&[
        &show_item,
        &activity_item,
        &open_item,
        &settings_item,
        &about_item,
        &exit_item,
    ])?;
    let icon = image::load_from_memory(include_bytes!("../assets/logo.png"))?
        .resize(32, 32, image::imageops::FilterType::Lanczos3)
        .to_rgba8();
    let _tray = TrayIconBuilder::new()
        .with_tooltip("Diary Widget")
        .with_menu(Box::new(menu))
        .with_icon(tray_icon::Icon::from_rgba(icon.into_raw(), 32, 32)?)
        .build()?;
    let timer = slint::Timer::default();
    let weak = ui.as_weak();
    let weak_settings = settings.as_weak();
    let weak_about = about.as_weak();
    let weak_report = report.as_weak();
    let report_open = Rc::new(std::cell::Cell::new(false));
    let report_visibility = report_open.clone();
    let close_report = report.as_weak();
    report.window().on_close_requested(move || {
        report_visibility.set(false);
        let _ = close_report.unwrap().hide();
        slint::CloseRequestResponse::KeepWindowShown
    });
    let activity_timer = slint::Timer::default();
    let monitor = power::PowerMonitor::new();
    if let Err(error) = &monitor {
        eprintln!("Windows power notifications are unavailable: {error}");
    }
    let monitor = monitor.ok();
    let activity_tracker = tracker.clone();
    let activity_report = report.as_weak();
    let report_visibility = report_open.clone();
    let collecting = tracking.clone();
    let mut last_flush = std::time::Instant::now();
    let mut last_sample = std::time::Instant::now();
    activity_timer.start(
        slint::TimerMode::Repeated,
        Duration::from_millis(250),
        move || {
            if !collecting.get() {
                return;
            }
            let saver_running = power::screensaver_running();
            let (allowed, interrupted) = monitor.as_ref().map_or_else(
                || (!saver_running, false),
                |monitor| monitor.poll(saver_running),
            );
            let mut tracker = activity_tracker.borrow_mut();
            if !allowed || interrupted {
                tracker.pause();
            }
            if last_sample.elapsed() < Duration::from_secs(1) {
                return;
            }
            last_sample = std::time::Instant::now();
            let mut result = if allowed { tracker.sample() } else { Ok(()) };
            if last_flush.elapsed() >= Duration::from_secs(10) {
                result = result.and(tracker.flush());
                last_flush = std::time::Instant::now();
            }
            if report_visibility.get() {
                update_report(&activity_report.unwrap(), &tracker);
                if result.is_err() {
                    activity_report
                        .unwrap()
                        .set_status("Could not save activity data".into());
                }
            }
        },
    );
    let menu_tracker = tracker.clone();
    let clock = Rc::new(RefCell::new(std::time::Instant::now()));
    let sender = tx.clone();
    timer.start(
        slint::TimerMode::Repeated,
        Duration::from_millis(250),
        move || {
            let ui = weak.unwrap();
            let settings = weak_settings.unwrap();
            platform::position(ui.window(), false);
            while let Ok(event) = MenuEvent::receiver().try_recv() {
                if event.id == *show_item.id() {
                    show(&ui, true);
                    let _ = sender.send(service::Command::Refresh);
                } else if event.id == *open_item.id() {
                    platform::open_site();
                } else if event.id == *settings_item.id() {
                    settings_show(&settings);
                } else if event.id == *activity_item.id() {
                    let report = weak_report.unwrap();
                    update_report(&report, &menu_tracker.borrow());
                    report_open.set(true);
                    let _ = report.show();
                    report.window().with_winit_window(|w| w.focus_window());
                } else if event.id == *about_item.id() {
                    let about = weak_about.unwrap();
                    let _ = about.show();
                    about.window().with_winit_window(|w| w.focus_window());
                } else if event.id == *exit_item.id() {
                    let _ = slint::quit_event_loop();
                }
            }
            while let Ok(update) = results.try_recv() {
                if update.status == "deleted" {
                    let _ = slint::quit_event_loop();
                    continue;
                }
                if update.status == "Could not delete data" {
                    menu_tracker.borrow_mut().deleting = false;
                }
                if update.saved {
                    let mut tracker = menu_tracker.borrow_mut();
                    tracker.pause();
                    let _ = tracker.flush();
                    if tracker.profile != update.profile {
                        *tracker = activity::Tracker::default();
                        tracker.profile = update.profile;
                    }
                    let state = service::State::load();
                    tracker.detail = state.detail;
                    tracker.idle = state.idle;
                    tracker.sites = update.sites;
                    tracking.set(update.tracking);
                    settings.set_sites(update.sites);
                    settings.set_upload(state.upload);
                    update_report(&weak_report.unwrap(), &tracker);
                }
                *cached.borrow_mut() = update.cache;
                ui.set_brand(
                    cached
                        .borrow()
                        .as_ref()
                        .and_then(|c| c.summary.title.clone())
                        .unwrap_or_else(|| "Diary".into())
                        .into(),
                );
                ui.set_heading(service::heading(cached.borrow().as_ref()).into());
                ui.set_body(service::text(cached.borrow().as_ref()).into());
                ui.set_status(update.status.clone().into());
                settings.set_status(if update.saved {
                    format!("Saved. {}", update.status).into()
                } else {
                    update.status.into()
                });
                if update.evening {
                    ui.set_heading("Day review".into());
                    show(&ui, false);
                }
            }
            if clock.borrow().elapsed() >= Duration::from_secs(30) {
                ui.set_body(service::text(cached.borrow().as_ref()).into());
                platform::position(ui.window(), false);
                *clock.borrow_mut() = std::time::Instant::now();
            }
        },
    );
    show(&ui, false);
    if state.server.is_empty() || std::env::args().any(|a| a == "--settings") {
        settings_show(&settings);
        if state.server.is_empty() {
            ui.set_status("First run: enter your server address and summary key".into());
        }
    }
    slint::run_event_loop_until_quit()?;
    activity_timer.stop();
    let activity_saved = tracker.borrow_mut().flush();
    let _ = tx.send(service::Command::Stop);
    timer.stop();
    let _ = worker.join();
    activity_saved?;
    Ok(())
}
fn update_report(report: &ui::ActivityReport, tracker: &activity::Tracker) {
    let date = service::now().date_naive();
    report.set_day(
        format!(
            "{} · UTC{}",
            date.format("%d.%m.%Y"),
            service::now().offset()
        )
        .into(),
    );
    match tracker.report(date) {
        Ok((apps, sites, system)) => {
            report.set_apps(apps.into());
            report.set_sites(sites.into());
            report.set_system(system.into());
            report.set_status(
                if tracker.sites {
                    "Site detection is approximate. Site time is included in browser time."
                } else {
                    "Site detection is off. Change the idle limit in Settings."
                }
                .into(),
            );
        }
        Err(_) => {
            report.set_apps("".into());
            report.set_sites("".into());
            report.set_system("".into());
            report.set_status("Could not read activity data".into());
        }
    }
}
fn diagnose() -> Result<(), Box<dyn std::error::Error>> {
    let protected = platform::protect(b"diagnostic-data-no-real-token", false)?;
    assert_eq!(
        platform::protect(&protected, true)?,
        b"diagnostic-data-no-real-token"
    );
    let mut history = schedule::History::default();
    let clock = chrono::DateTime::parse_from_rfc3339("2026-11-27T23:05:00+00:00")?;
    let slot = history.due(clock, true).ok_or("slot missing")?;
    history.record(slot);
    assert!(history.due(clock, true).is_none());
    std::fs::write(
        std::env::current_exe()?.with_file_name("diagnostics.txt"),
        "PASS: DPAPI roundtrip; schedule grace; deduplication. No real token accessed.\n",
    )?;
    Ok(())
}
