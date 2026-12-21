use crate::{activity::Day, platform, service};
use chrono::NaiveDate;
use serde::Serialize;
use std::{
    collections::BTreeMap,
    fs,
    hash::{DefaultHasher, Hash, Hasher},
    io,
};

#[derive(Serialize)]
struct Snapshot {
    date: NaiveDate,
    #[serde(flatten)]
    data: Day,
}

#[derive(Serialize)]
struct Upload<'a> {
    days: &'a [Snapshot],
}

pub fn sync(
    client: &reqwest::blocking::Client,
    key: &str,
    state: &service::State,
) -> io::Result<usize> {
    let path = platform::dir()
        .join(state.profile.to_string())
        .join("activity");
    let location = path.join(if !state.detail {
        "uploaded-total.json"
    } else if state.sites {
        "uploaded-sites.json"
    } else {
        "uploaded.json"
    });
    let mut uploaded: BTreeMap<NaiveDate, u64> = fs::read(&location)
        .ok()
        .and_then(|bytes| serde_json::from_slice(&bytes).ok())
        .unwrap_or_default();
    let mut pending = BTreeMap::new();
    let today = service::now().date_naive();
    let files = match fs::read_dir(&path) {
        Ok(files) => files,
        Err(error) if error.kind() == io::ErrorKind::NotFound => return Ok(0),
        Err(error) => return Err(error),
    };
    for file in files {
        let file = file?;
        let filename = file.file_name();
        let Some(date) = filename
            .to_str()
            .and_then(|name| name.strip_suffix(".json"))
            .and_then(|name| NaiveDate::parse_from_str(name, "%Y-%m-%d").ok())
        else {
            continue;
        };
        if date > today {
            continue;
        }
        let bytes = fs::read(file.path())?;
        let mut digest = DefaultHasher::new();
        bytes.hash(&mut digest);
        let digest = digest.finish();
        if uploaded.get(&date) == Some(&digest) {
            continue;
        }
        let mut day: Day = serde_json::from_slice(&bytes)?;
        day = for_upload(day, state.detail, state.sites);
        pending.insert(date, (Snapshot { date, data: day }, digest));
    }
    let (snapshots, digests): (Vec<_>, Vec<_>) = pending.into_values().unzip();
    for (batch, hashes) in snapshots.chunks(31).zip(digests.chunks(31)) {
        let response = client
            .post(format!("{}/api/v1/activity", state.server))
            .bearer_auth(key)
            .json(&Upload { days: batch })
            .send()
            .and_then(reqwest::blocking::Response::error_for_status)
            .map_err(io::Error::other)?;
        if response.status().as_u16() != 204 {
            return Err(io::Error::other("Unexpected upload response"));
        }
        uploaded.extend(batch.iter().map(|day| day.date).zip(hashes.iter().copied()));
        platform::atomic(&location, &serde_json::to_vec(&uploaded)?)?;
    }
    Ok(snapshots.len())
}

fn for_upload(mut day: Day, detail: bool, sites: bool) -> Day {
    let mut apps = BTreeMap::new();
    for (name, ms) in day.apps {
        let label = if name.len() <= 124
            && name.ends_with(".exe")
            && name
                .chars()
                .all(|c| c.is_alphanumeric() || " _().+@&,'-".contains(c))
        {
            name
        } else {
            "other.exe".into()
        };
        *apps.entry(label).or_default() += ms;
    }
    if !detail {
        let sum = apps.values().copied().sum::<u64>();
        apps.clear();
        apps.insert("active-time.exe".into(), sum);
    }
    day.apps = apps;
    if !sites || !detail {
        day.sites.clear();
    }

    day
}
#[cfg(test)]
mod tests {
    use super::*;
    fn sample() -> Day {
        Day {
            apps: BTreeMap::from([("code.exe".into(), 900), ("chrome.exe".into(), 1500)]),
            sites: BTreeMap::from([("example.org".into(), 400)]),
        }
    }
    #[test]
    fn total_mode_discards_programs_and_sites_before_upload() {
        let day = for_upload(sample(), false, true);
        assert_eq!(day.apps, BTreeMap::from([("active-time.exe".into(), 2400)]));
        assert!(day.sites.is_empty());
    }
    #[test]
    fn programs_and_sites_require_separate_choices() {
        let day = for_upload(sample(), true, false);
        assert_eq!(day.apps.len(), 2);
        assert!(day.sites.is_empty());
        let day = for_upload(sample(), true, true);
        assert_eq!(day.sites["example.org"], 400);
    }
}
