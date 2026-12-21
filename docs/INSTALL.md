# Installing e-diary

[Project overview](../README.md) · [AI setup prompt](../PROMPT.md) · [Interview](../QUESTIONS.md)

## Local installation

Use PHP 8.3 with pdo_sqlite, mbstring, openssl, fileinfo and XML, plus Composer 2. Open a terminal beside artisan. Include hidden files when extracting.

~~~sh
composer install
php install.php
php artisan diary:setup-token
php artisan serve --host=127.0.0.1 --port=8000
~~~

The installer initializes .env, the SQLite file and application key and runs migrations. Set DIARY_TIMEZONE to your IANA time zone before use. Defaults are UTC and APP_LOCALE=en. Open http://127.0.0.1:8000/setup and enter the one-time key from your private terminal, your name, email and a password of at least 12 characters. Reissuing a key replaces the previous one. Setup closes after registration. Use /login afterward. There is no email password reset. Keep credentials out of chat.

## Daily use

- Use Home and Calendar to manage local tasks by day, week or month. Focus sessions of 45, 60 or 180 minutes can run independently or against a task. State stays in the browser. Re-enable sound after a reload. Focus time is separate from PC time.
- Start, rest and close the current day once each to play the sunrise, confetti and sunset animations. Journal records morning and evening entries, energy, mood and tomorrow’s first step. Save before switching dates.
- Health includes steps, sleep, meals, workouts and 60 recipes. The sleep index needs three previous complete nights. Select a day and preview a JSON import before saving. Existing values take priority.

~~~json
{"date":"2025-01-02","steps":7500,"bed":"23:30","wake":"07:00"}
~~~

- Choose currency before recording transactions or debts. Transfers are separate. The finance calendar summarizes each day.
- PC time separates manual sessions from automatic activity. Blog topics move between publishing stages. Workouts can use your own video links. Optional English study includes vocabulary, quizzes and five linked songs.
- Settings controls the title, greeting, goals, game and points for tasks, entries and steps. Changing rules recalculates scores. The animated world has five tracks starting at 50 with five added per matching event over seven days up to 100. Configure rewards yourself.
- Store JSON exports privately. For full recovery keep a matching database and .env backup.

## Optional services

Leave provider keys blank to disable them. Keep them in the private server .env and refresh the configuration cache after changes. Manual imports replace the source mirror. Disconnecting keeps existing data.

| Variable | Behavior |
|---|---|
| TODOIST_TOKEN | Imports open dated tasks. Complete them in Todoist and refresh. |
| TMON_TOKEN | Reads monthly accounts and transactions. Excludes transfers and stops on currency mismatch. |
| MISTRAL_API_KEY | Sends the question entered on Home. Set a spending limit with the provider. |

## Daily reminders without a widget

If you prefer to skip the widget or cannot install it, ask your setup agent for two recurring alerts on your phone or calendar. Choose times in your diary time zone. For example, at 08:00 open the diary and start the day, then at 22:30 finish the remaining fields, save, close the day and check your points before 23:59 if the game is enabled.

Use your site address followed by `/#diary` for both reminders. If your agent provides a calendar file, import it once, allow notifications and check both upcoming alerts. You can change or remove the recurring reminders in the app you chose. Reminders are optional and do not collect PC activity.

## Windows

Follow [widget setup](../desktop/widget/README.md). Use one automatic collector. The optional totals-only alternative runs in a visible PowerShell 7 terminal without startup. Match Windows time zone to DIARY_TIMEZONE and enter a separate write key at the private prompt.

~~~powershell
./desktop/Activity.ps1 -Site https://example.org -TimeZone UTC -IdleMinutes 5
~~~

Custom collectors POST cumulative daily milliseconds to /api/v1/activity with a bearer write key. Site totals are part of application totals. Smaller totals cannot replace larger ones.

~~~json
{"days":[{"date":"2025-01-02","apps":{"active-time.exe":60000},"sites":{}}]}
~~~

## Local checks and production

Use Node 22.12+ for frontend changes. Rebuild public/build after edits. Run tests only on a local copy with the in-memory test database.

~~~sh
php vendor/bin/phpunit
npm ci
npm run test
npm run typecheck
npm run build
~~~

1. Choose a private directory and point the document root only at public. Enable Apache rewrite rules or route missing paths to index.php on Nginx. Keep archives, secrets, backups and SQLite outside the web root.
2. Run composer install --no-dev --prefer-dist or prepare vendor privately in a compatible environment. Allow writes to storage, bootstrap/cache and database.
3. For a fresh installation copy .env.example to .env privately. Set APP_ENV=production, APP_DEBUG=false, APP_URL with HTTPS, SESSION_SECURE_COOKIE=true, APP_LOCALE and DIARY_TIMEZONE. Restrict .env to the owner. Run php install.php and php artisan diary:setup-token privately. The owner completes /setup.
4. Verify HTTPS, /up, login, guest rejection at /api/v1/state and blocked access to .env and the database. The base application needs no cron.
5. Before upgrades use the SQLite Backup API and verify PRAGMA integrity_check on the copy. Retain matching code and configuration. Preserve .env, database/database.sqlite and storage. Run php artisan migrate --force. To roll back, stop writes, restore the matching set, clear caches and verify login. Never reset or test a production database.
