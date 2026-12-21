use crate::{activity_sync, platform, schedule::History};
use chrono::{DateTime, FixedOffset, Timelike, Utc};
use serde::{Deserialize, Serialize};
use std::{
    io::{self, Read},
    sync::mpsc::{Receiver, Sender},
    time::{Duration, Instant},
};

use std::sync::atomic::{AtomicI32, Ordering};
static OFFSET: AtomicI32 = AtomicI32::new(i32::MAX);
pub fn now() -> DateTime<FixedOffset> {
    let offset = FixedOffset::east_opt(OFFSET.load(Ordering::Relaxed))
        .unwrap_or_else(|| *chrono::Local::now().offset());
    Utc::now().with_timezone(&offset)
}
fn apply_time(s: &Summary) {
    if let Some(time) = s
        .server_now
        .as_deref()
        .and_then(|t| DateTime::parse_from_rfc3339(t).ok())
    {
        OFFSET.store(time.offset().local_minus_utc(), Ordering::Relaxed);
    }
}
pub fn origin(raw: &str) -> io::Result<String> {
    let bad = || io::Error::other("Enter an HTTPS address without a path, password or parameters.");
    let raw = raw.trim();
    if raw.contains(['@', '\\', '?', '#'])
        || raw.chars().any(|c| c.is_whitespace() || c.is_control())
        || !raw
            .split_once("://")
            .is_some_and(|(_, rest)| !rest.trim_end_matches('/').contains('/'))
    {
        return Err(bad());
    }
    let url = reqwest::Url::parse(raw).map_err(|_| bad())?;
    let host = url.host_str().ok_or_else(bad)?;
    if !(url.scheme() == "https"
        || (url.scheme() == "http" && matches!(host, "localhost" | "127.0.0.1" | "[::1]")))
        || url.path() != "/"
        || !url.username().is_empty()
        || url.password().is_some()
    {
        return Err(bad());
    }
    Ok(url.origin().ascii_serialization())
}
#[derive(Serialize, Deserialize, Default)]
#[serde(default)]
pub struct State {
    pub server: String,
    pub profile: u64,
    pub token: String,
    pub activity_key: String,
    pub tracking: bool,
    pub detail: bool,
    pub idle: u32,
    pub sites: bool,
    pub upload: bool,
    pub reminders: bool,
    pub autostart: bool,
    pub auth_blocked: bool,
    pub history: History,
}
impl State {
    pub fn load() -> Self {
        let mut value: Self = std::fs::read(platform::dir().join("profile.dpapi"))
            .ok()
            .and_then(|b| platform::protect(&b, true).ok())
            .and_then(|bytes| serde_json::from_slice(&bytes).ok())
            .unwrap_or_default();
        if origin(&value.server).ok().as_ref() != Some(&value.server) {
            value = Self::default();
        }
        value
    }
    fn save(&self) -> io::Result<()> {
        platform::atomic(
            &platform::dir().join("profile.dpapi"),
            &platform::protect(&serde_json::to_vec(self)?, false)?,
        )
    }
    fn prepare(&self, mut next: Self) -> io::Result<Self> {
        next.server = origin(&next.server)?;
        let same = self.server == next.server;
        let key = |input: &mut String, prev: &String| -> io::Result<()> {
            if input.is_empty() && same {
                *input = prev.clone();
            }
            if !input.is_empty()
                && (input.len() != 64 || !input.bytes().all(|c| c.is_ascii_alphanumeric()))
            {
                return Err(io::Error::other(
                    "Use a key with 64 letters (A-Z, a-z) or digits.",
                ));
            }
            Ok(())
        };
        key(&mut next.token, &self.token)?;
        key(&mut next.activity_key, &self.activity_key)?;
        if next.token.is_empty() {
            return Err(io::Error::other("Enter a new summary key for this server."));
        }
        if !(1..=120).contains(&next.idle) {
            return Err(io::Error::other("Set the idle limit to 1–120 minutes."));
        }
        next.sites &= next.tracking && next.detail;
        next.upload &= next.tracking;
        if next.upload && (next.activity_key.is_empty() || next.activity_key == next.token) {
            return Err(io::Error::other("Sync requires a separate write key."));
        }
        if same {
            next.profile = self.profile;
            next.history.handled = self.history.handled.clone();
        } else {
            next.profile = std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap_or_default()
                .as_micros() as u64;
        }
        Ok(next)
    }
}
#[derive(Default, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Sleep {
    pub duration_minutes: Option<u32>,
    pub index: Option<u32>,
    pub source_score: Option<u32>,
    pub freshness: Option<String>,
    pub provisional: Option<bool>,
}
#[derive(Default, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Summary {
    pub date: Option<String>,
    pub timezone: Option<String>,
    pub server_now: Option<String>,
    pub greeting: String,
    pub sleep: Sleep,
    pub steps: Option<u32>,
    pub title: Option<String>,
    pub tasks_left: Option<u32>,
    pub day_closed: Option<bool>,
}
#[derive(Clone, Serialize, Deserialize)]
pub struct Cache {
    pub received: DateTime<Utc>,
    pub summary: Summary,
}
impl Cache {
    pub fn load(profile: u64) -> Option<Self> {
        std::fs::read(platform::dir().join(profile.to_string()).join("cache.json"))
            .ok()
            .and_then(|b| serde_json::from_slice(&b).ok())
    }
    fn save(&self, profile: u64) -> io::Result<()> {
        platform::atomic(
            &platform::dir().join(profile.to_string()).join("cache.json"),
            &serde_json::to_vec(self)?,
        )
    }
}
pub fn text(cache: Option<&Cache>) -> String {
    let Some(cache) = cache else {
        return "No data yet. Connect a widget key in Settings.".into();
    };
    let s = &cache.summary;
    let date = now().date_naive().to_string();
    let current = s.date.as_deref() == Some(&date);
    let sleep = &s.sleep;
    let mut lines = Vec::new();
    if !current {
        lines.push(format!(
            "Data for {}",
            s.date.as_deref().unwrap_or("unknown date")
        ));
    }
    if let Some(minutes) = sleep.duration_minutes {
        let assessment = if sleep.provisional == Some(true) {
            " · preliminary".into()
        } else if sleep.freshness.as_deref() != Some("fresh") {
            " · sleep data stale or unknown".into()
        } else if let Some(index) = sleep.index {
            format!(" · sleep index {index}/100")
        } else if let Some(score) = sleep.source_score {
            format!(" · source score {score}/100")
        } else {
            " · no score".into()
        };
        lines.push(format!(
            "Sleep: {} h {} min{}",
            minutes / 60,
            minutes % 60,
            assessment
        ));
    } else {
        lines.push("Sleep: no data".into());
    }
    lines.push(match s.steps {
        Some(steps) => format!("Steps: {steps}"),
        None => "Steps: no data".into(),
    });
    if let Some(count) = s.tasks_left {
        lines.push(format!("Open tasks: {count}"));
    }
    if current && s.day_closed == Some(true) {
        lines.push("Day closed".into());
    }
    lines.join("\n")
}
pub fn heading(cache: Option<&Cache>) -> String {
    let user = cache.map(|c| c.summary.greeting.trim()).unwrap_or("");
    let greeting = match now().hour() {
        0..=5 => "Good night",
        6..=11 => "Good morning",
        12..=17 => "Good afternoon",
        _ => "Good evening",
    };
    if user.is_empty() {
        greeting.into()
    } else {
        format!("{greeting}, {}!", user.chars().take(30).collect::<String>())
    }
}
pub enum Command {
    Save(State),
    Refresh,
    Delete,
    Stop,
}
pub struct Update {
    pub cache: Option<Cache>,
    pub status: String,
    pub evening: bool,
    pub saved: bool,
    pub profile: u64,
    pub tracking: bool,
    pub sites: bool,
}
#[derive(Debug, PartialEq)]
pub enum FetchError {
    Unauthorized,
    Forbidden,
    Network,
    Invalid,
    Throttled(u64),
}
fn fetch_at(
    client: &reqwest::blocking::Client,
    token: &str,
    url: &str,
) -> Result<Summary, FetchError> {
    let response = client
        .get(url)
        .bearer_auth(token)
        .send()
        .map_err(|_| FetchError::Network)?;
    match response.status().as_u16() {
        401 => return Err(FetchError::Unauthorized),
        403 => return Err(FetchError::Forbidden),
        429 => {
            return Err(FetchError::Throttled(
                response
                    .headers()
                    .get("retry-after")
                    .and_then(|h| h.to_str().ok())
                    .and_then(|s| s.parse::<u64>().ok())
                    .unwrap_or(900)
                    .clamp(5, 86400),
            ));
        }
        _ => {}
    }
    if !response.status().is_success() {
        return Err(FetchError::Network);
    }
    let mut bytes = Vec::new();
    response
        .take(131073)
        .read_to_end(&mut bytes)
        .map_err(|_| FetchError::Network)?;
    if bytes.len() > 131072 {
        return Err(FetchError::Invalid);
    }
    serde_json::from_slice(&bytes).map_err(|_| FetchError::Invalid)
}
pub fn closed_current(s: &Summary, clock: DateTime<FixedOffset>) -> Option<bool> {
    if s.timezone.as_deref().unwrap_or("").is_empty()
        || s.date.as_deref() != Some(&clock.date_naive().to_string())
    {
        return None;
    }
    let server = DateTime::parse_from_rfc3339(s.server_now.as_deref()?).ok()?;
    if (server - clock).num_seconds().abs() > 120 {
        return None;
    }
    s.day_closed
}

pub fn worker(rx: Receiver<Command>, tx: Sender<Update>) {
    let Ok(client) = reqwest::blocking::Client::builder()
        .timeout(Duration::from_secs(10))
        .connect_timeout(Duration::from_secs(5))
        .redirect(reqwest::redirect::Policy::none())
        .build()
    else {
        return;
    };
    let mut state = State::load();
    let mut cache = Cache::load(state.profile);
    if let Some(c) = &cache {
        apply_time(&c.summary);
    }
    let mut upload_issue = false;
    let mut verified = false;
    let mut next = Instant::now();
    let mut tracker_due = Instant::now();
    let mut failures = 0u32;
    loop {
        let mut saved = false;
        match rx.recv_timeout(Duration::from_secs(5)) {
            Ok(Command::Stop) | Err(std::sync::mpsc::RecvTimeoutError::Disconnected) => break,
            Ok(Command::Delete) => {
                let result = platform::autostart(false).and_then(|_| {
                    let path = platform::dir();
                    if path.exists() {
                        std::fs::remove_dir_all(path)
                    } else {
                        Ok(())
                    }
                });
                let _ = tx.send(Update {
                    cache: None,
                    status: if result.is_ok() {
                        "deleted".into()
                    } else {
                        "Could not delete data".into()
                    },
                    evening: false,
                    saved: false,
                    profile: state.profile,
                    tracking: state.tracking,
                    sites: state.sites,
                });
                if result.is_ok() {
                    break;
                }
            }
            Ok(Command::Save(input)) => {
                let result = state.prepare(input).and_then(|candidate| {
                    platform::autostart(candidate.autostart)?;
                    if let Err(err) = candidate.save() {
                        let _ = platform::autostart(state.autostart);
                        return Err(err);
                    }
                    if candidate.server != state.server {
                        cache = None;
                        OFFSET.store(i32::MAX, Ordering::Relaxed);
                    }
                    state = candidate;
                    upload_issue = false;
                    verified = false;
                    tracker_due = Instant::now();
                    Ok(())
                });
                if let Err(error) = result {
                    let _ = tx.send(Update {
                        cache: cache.clone(),
                        status: error.to_string(),
                        evening: false,
                        saved: false,
                        profile: state.profile,
                        tracking: state.tracking,
                        sites: state.sites,
                    });
                    continue;
                }
                next = Instant::now();
                failures = 0;
                saved = true;
            }
            Ok(Command::Refresh) => {
                tracker_due = Instant::now();
                if failures == 0 {
                    next = Instant::now();
                }
            }
            Err(_) => {}
        }
        if state.upload
            && verified
            && !state.auth_blocked
            && cache.is_some()
            && Instant::now() >= tracker_due
        {
            let sent = activity_sync::sync(&client, &state.activity_key, &state);
            upload_issue = sent.is_err();
            tracker_due = Instant::now() + Duration::from_secs(if upload_issue { 300 } else { 60 });
            if !matches!(sent, Ok(0)) {
                let _ = tx.send(Update {
                    cache: cache.clone(),
                    status: if upload_issue {
                        "Check the write key and server connection.".into()
                    } else {
                        format!("Tracker synced · {}", now().format("%H:%M"))
                    },
                    evening: false,
                    saved: false,
                    profile: state.profile,
                    tracking: state.tracking,
                    sites: state.sites,
                });
            }
        }
        let clock = now();
        let slot = state.history.due(clock, state.reminders);
        if Instant::now() < next && slot.is_none() && !saved {
            continue;
        }
        let mut status = String::new();
        let result = if state.token.is_empty() {
            status = "Connect a key in Settings".into();
            None
        } else if state.auth_blocked {
            status = "Key rejected. Replace it in Settings".into();
            None
        } else {
            Some(fetch_at(
                &client,
                &state.token,
                &format!("{}/api/v1/widget/summary", state.server),
            ))
        };
        let mut fresh_closed = None;
        match result {
            Some(Ok(summary)) => {
                apply_time(&summary);
                verified = true;
                fresh_closed = closed_current(&summary, now());
                cache = Some(Cache {
                    received: Utc::now(),
                    summary,
                });
                if cache.as_ref().unwrap().save(state.profile).is_err() {
                    status = "Could not save cache".into();
                }
                failures = 0;
                next = Instant::now() + Duration::from_secs(900);
            }
            Some(Err(FetchError::Unauthorized | FetchError::Forbidden)) => {
                state.auth_blocked = true;
                let _ = state.save();
                status = "Key rejected. Replace it in Settings".into();
                next = Instant::now() + Duration::from_secs(900);
            }
            Some(Err(FetchError::Throttled(seconds))) => {
                failures = failures.saturating_add(1);
                next = Instant::now() + Duration::from_secs(seconds);
                status = "Server rate limit reached. Retrying later".into();
            }
            Some(Err(_)) => {
                failures = failures.saturating_add(1);
                next = Instant::now()
                    + Duration::from_secs((30u64.saturating_mul(1u64 << failures.min(5))).min(900));
                status = "Diary offline. Showing cached data".into();
            }
            None => {
                next = Instant::now() + Duration::from_secs(900);
            }
        }
        let mut evening = false;
        if let Some(key) = slot {
            // Re-check the grace window after a possibly slow request.
            if state.history.due(now(), state.reminders).as_ref() == Some(&key) {
                state.history.record(key);
                if state.save().is_ok() {
                    evening = fresh_closed != Some(true);
                    if evening {
                        status = if fresh_closed == Some(false) {
                            "Day still open. Review your day →".into()
                        } else {
                            "Could not check day status".into()
                        };
                    }
                } else {
                    status = "Could not save schedule".into();
                }
            }
        }
        if status.is_empty() {
            status = if upload_issue {
                "Check the tracker write key".into()
            } else {
                format!("Summary updated · {}", now().format("%H:%M"))
            };
        }
        if tx
            .send(Update {
                cache: cache.clone(),
                status,
                evening,
                saved,
                profile: state.profile,
                tracking: state.tracking,
                sites: state.sites,
            })
            .is_err()
        {
            break;
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn validates_server_and_isolates_profiles() {
        assert_eq!(
            origin("https://Example.org/").unwrap(),
            "https://example.org"
        );
        assert!(origin("http://127.0.0.1:8000").is_ok());
        for url in [
            "http://example.org",
            "https://user:pass@example.org",
            "file:///tmp",
            "https://example.org/path",
            "https://example.org?q=x",
            "https://example.org#x",
            "",
        ] {
            assert!(origin(url).is_err());
        }
        let old = State {
            server: "https://example.org".into(),
            token: "a".repeat(64),
            activity_key: "b".repeat(64),
            profile: 42,
            ..State::default()
        };
        let input = || State {
            server: "https://other.example".into(),
            idle: 3,
            ..State::default()
        };
        assert!(old.prepare(input()).is_err());
        let new = old
            .prepare(State {
                token: "c".repeat(64),
                ..input()
            })
            .unwrap();
        assert!(new.activity_key.is_empty());
        assert_ne!(new.profile, old.profile);
        assert!(
            old.prepare(State {
                upload: true,
                tracking: true,
                token: "c".repeat(64),
                ..input()
            })
            .is_err()
        );
    }
    #[test]
    fn http_failures_and_valid_response() {
        use std::{
            io::{Read, Write},
            net::TcpListener,
        };
        for (status, body, expected) in [
            (401, "{}", Some(FetchError::Unauthorized)),
            (403, "{}", Some(FetchError::Forbidden)),
            (503, "{}", Some(FetchError::Network)),
            (200, "not json", Some(FetchError::Invalid)),
            (200, r#"{"greeting":"Hello","sleep":{}}"#, None),
        ] {
            let listener = TcpListener::bind("127.0.0.1:0").unwrap();
            let address = listener.local_addr().unwrap();
            let server = std::thread::spawn(move || {
                let (mut stream, _) = listener.accept().unwrap();
                let mut request = [0u8; 4096];
                let _ = stream.read(&mut request);
                write!(stream, "HTTP/1.1 {status} Test\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",body.len()).unwrap();
            });
            let client = reqwest::blocking::Client::builder()
                .timeout(Duration::from_secs(2))
                .redirect(reqwest::redirect::Policy::none())
                .build()
                .unwrap();
            let result = fetch_at(&client, "fake-fixture-token", &format!("http://{address}"));
            assert_eq!(result.err(), expected);
            server.join().unwrap();
        }
    }
    #[test]
    fn current_status_is_never_inferred_from_cache_or_legacy_api() {
        let clock = DateTime::parse_from_rfc3339("2026-11-27T23:00:00+00:00").unwrap();
        let mut s = Summary::default();
        assert_eq!(closed_current(&s, clock), None);
        s.date = Some("2026-11-27".into());
        s.timezone = Some("UTC".into());
        s.server_now = Some(clock.to_rfc3339());
        s.day_closed = Some(true);
        assert_eq!(closed_current(&s, clock), Some(true));
        assert_eq!(closed_current(&s, clock + chrono::Duration::days(1)), None);
        s.day_closed = Some(false);
        assert_eq!(closed_current(&s, clock), Some(false));
    }
}
