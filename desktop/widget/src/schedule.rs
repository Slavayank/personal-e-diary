//! Pure scheduling policy. Caller supplies diary wall-clock time and durable history.
use chrono::{DateTime, FixedOffset, Timelike};
use serde::{Deserialize, Serialize};

#[derive(Default, Serialize, Deserialize)]
pub struct History {
    pub handled: Vec<String>,
}

impl History {
    /// Latest eligible slot only; no catch-up beyond ten minutes.
    pub fn due(&self, now: DateTime<FixedOffset>, enabled: bool) -> Option<String> {
        if !enabled {
            return None;
        }
        let minute = now.hour() * 60 + now.minute();
        [23 * 60 + 50, 23 * 60].into_iter().find_map(|slot| {
            let key = format!("{}:{slot}", now.date_naive());
            (minute >= slot
                && minute * 60 + now.second() <= (slot + 10) * 60
                && !self.handled.contains(&key))
            .then_some(key)
        })
    }

    pub fn record(&mut self, key: String) {
        if !self.handled.contains(&key) {
            self.handled.push(key);
        }
        if self.handled.len() > 32 {
            self.handled.drain(..self.handled.len() - 32);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    fn time(value: &str) -> DateTime<FixedOffset> {
        DateTime::parse_from_rfc3339(value).unwrap()
    }
    #[test]
    fn boundaries_resume_and_restart() {
        let mut history = History::default();
        assert!(
            history
                .due(time("2026-11-27T22:59:59+00:00"), true)
                .is_none()
        );
        let key = history
            .due(time("2026-11-27T23:10:00+00:00"), true)
            .unwrap();
        history.record(key);
        let restored: History =
            serde_json::from_str(&serde_json::to_string(&history).unwrap()).unwrap();
        assert!(
            restored
                .due(time("2026-11-27T23:00:00+00:00"), true)
                .is_none()
        );
        assert!(
            restored
                .due(time("2026-11-27T23:11:00+00:00"), true)
                .is_none()
        );
        assert!(
            restored
                .due(time("2026-11-27T23:55:00+00:00"), true)
                .is_some()
        );
        assert!(
            restored
                .due(time("2026-11-28T23:00:00+00:00"), true)
                .is_some()
        );
        assert!(
            restored
                .due(time("2026-11-28T23:00:00+00:00"), false)
                .is_none()
        );
    }
}
