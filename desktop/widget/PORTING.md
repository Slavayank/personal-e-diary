# Optional Rust time tracker for macOS or Linux

Build this only at the owner's request, in their own copy. Confirm the OS version, desktop session, idle threshold, startup and upload preferences. Start with a per-user background process that counts active time only. No widget UI is required.

1. Create a separate Rust binary beside `desktop/widget`. Adapt the daily totals and sampling logic from [activity.rs](src/activity.rs) and the offline queue from [activity_sync.rs](src/activity_sync.rs). Isolate Windows imports and replace the OS-specific parts of `platform.rs` and `power.rs`. Leave the Windows build intact.
2. **macOS** — use [Core Graphics idle time](https://developer.apple.com/documentation/coregraphics/cgeventsource/secondssincelasteventtype%28_%3Aeventtype%3A%29), session and sleep notifications, Keychain and optional login startup via LaunchAgent.
3. **Linux** — check the session type. Use XScreenSaverQueryInfo on X11 or [ext-idle-notify-v1](https://wayland.app/protocols/ext-idle-notify-v1) where supported on Wayland. Check lock and sleep events, use Secret Service for credentials and offer XDG autostart. If reliable activity signals are unavailable, explain the limitation and offer manual tracking.
4. Count only verified active intervals. Pause on idle, lock, display off and sleep. Split days in DIARY_TIMEZONE. Provide pause, quit and uninstall controls. Never capture keystrokes, window titles or URLs.
5. With consent, send complete daily totals in milliseconds to `POST /api/v1/activity` over HTTPS with the activity-write bearer key. Use the existing aggregate label `active-time.exe` on both platforms. Retry pending days in batches of up to 31 until HTTP 204. Use one uploading computer per owner because the server does not sum devices.

```json
{"days":[{"date":"2026-01-02","apps":{"active-time.exe":60000},"sites":{}}]}
```

Build and test on the target OS. Verify idle, lock, resume, midnight, offline retries and the total in **PC time**. Report untested features and leave startup disabled unless approved.
