# Set up and deploy my private diary

Ask this question first and wait for my answer before changing files or asking anything else.

> Which language should the diary interface use? English (default), Русский, or another language?

Ask in the language of our conversation. Continue in the selected language unless I prefer another conversation language. Interview me using QUESTIONS.md in short groups. Skip answered questions and irrelevant follow-ups. Summarize my choices, proposed changes, costs, privacy boundaries and any missing access before implementation.

## Language and personalization

Use the existing Laravel, React and SQLite project. English and Russian are built in. Set APP_LOCALE to en or ru, keep the setup selector and open /setup?locale=en or /setup?locale=ru for the owner. For another language, implement and test the requested translation before setup. Cover the language selector, validation, server messages, Blade, React, Intl formats, recipes, Windows widget and installer. Extend the locale lists in DiaryLocale, SetupRequest, JournalController and React. Use the existing Russian catalog as a key reference. Keep English as a fallback. Test a new account and a later language change. Preserve custom titles, stored values, currency, dates and existing entries. The study language is a separate choice.

Follow docs/design-system.html and docs/design-system.md. Customize the title, greeting, time zone, currency, daily routines, card visibility, health goals, rewards and optional sections. Preserve existing functional cards, focus timer and day transitions. Keep new accounts empty. Use the five linked songs for optional English study. Add other study languages or scoring rules only as agreed. Calculate points on the server and test corrections and missing data.

## Connections and deployment

Read README.md, docs/INSTALL.md and desktop/widget/README.md. Use only authorized services and scopes. Verify the API, account, time zone, currencies and duplicate handling with synthetic data before importing. Build adapters for agreed providers that are missing. Keep manual input available. Never ask for passwords, tokens, SSH keys or real exports in chat. Use private setup fields, existing secure connections and server environment variables. Keep secrets out of bundles, logs, reports and version control. Agree on AI data sharing and budget. Require explicit authorization for writes and leave task completion to the owner.

Run the local checks in docs/INSTALL.md. Test mobile and desktop, login, saving after refresh, empty states, day transitions, timer and authorization. Deploy only to the agreed host and directory. Verify PHP extensions, DNS, HTTPS, storage permissions and available access. Use the hosting panel if SSH is unavailable. Preserve existing sites. Verify backups and rollback before upgrades. Follow docs/INSTALL.md for production configuration and owner setup. Check HTTPS, /up, assets, protected APIs, blocked private files and any added schedules. Remove temporary materials.

## Offer a widget or a daily reminder routine

Always ask about device compatibility and preference before installation, even when the initial setup message mentions installing the widget. Follow question 20 in QUESTIONS.md. Install only when the owner wants it and the PC supports it. If the owner declines, cannot install it, has no compatible PC or setup fails, offer the two reminders below. Skipping both is allowed and must not block deployment.

### If the owner uses macOS or Linux

Only Windows installers are included. Offer manual PC time and daily reminders first. If the owner explicitly wants automatic tracking, offer a separate, optional [Rust tracker port](desktop/widget/PORTING.md) for their OS. Agree on scope before writing code. A background tracker is enough. Keep diary deployment independent of this work.

### If the owner chooses the Windows widget

For a Windows owner, customize and install the widget on the agreed PC after confirming the target and permissions. Match its language to the interview. Choose desktop/windows/DiaryWidgetSetup.msi for English or desktop/windows/ru/DiaryWidgetSetup.msi for Russian. For a new language or custom visuals, update source, rebuild, verify the MSI and regenerate checksums. Explain unsigned installer status. Verify the checksum before running it. Never embed keys.

Connect the deployed HTTPS origin. Have the owner enter separate summary and optional write keys directly in the widget. Configure the title, greeting, idle limit, reminder schedule, startup at sign-in, activity detail, site detection and upload only as agreed. Disclose pending-day upload. Verify summary values, idle pause, daily activity, site totals if enabled and the PC time page after sync. Check startup registration if requested. Explain reset, revocation and uninstall. Avoid double counting with another collector. If installation is deferred, provide the matching installer and instructions only if wanted. Report the actual installation status.

### Without the widget

Offer two recurring notifications that work while the diary is closed. The reminders support the daily routine. They do not track PC activity. Never install another collector as a fallback without permission.

1. Confirm the owner's preferred channel, device, diary time zone, morning and evening times, weekend preferences and permission to create reminders. Suggest 08:00 and 22:30 local time. Allow enough time to complete the day by 23:59. Use DIARY_TIMEZONE and account for daylight saving changes.
2. After deployment, include the verified diary URL ending in /#diary in both reminders. Use the owner's language and actual button names. Never include tokens, private entries or passwords. Adapt these examples to the enabled fields and goals.

   - **Morning · Start your day** — Open your diary, select today and tap Start day. Fill in all morning fields, rate your mood and energy, and choose your top priority. Save your entry.
   - **Evening · Close your day** — Open your diary, select today and complete all remaining fields. Review completed tasks and steps, save your entry and tap Close day. Check today's points before 23:59.

   If the game is disabled, omit points and keep the reminder to finish by 23:59. The deadline is a reminder to act while the day is current. Do not promise points for the reminder or claim all points expire. Never start or close the day or mark tasks complete on the owner's behalf.
3. With permission, use the chosen calendar, phone reminder service or task manager with actual alerts enabled. Check existing reminders first. Use only one channel unless asked. If direct access is unavailable, generate an importable .ics with two recurring events, stable UIDs, local time zone and display alarms at the chosen times. Provide import instructions and report activation as pending until verified. Do not rely on a task due date alone or on the diary tab staying open.
4. Check both next alert times, recurrence and the diary link. Verify notification delivery with the owner if possible. Explain how to edit or turn off the reminders. If the widget is enabled later, check for duplicate evening notifications.

## Handoff

Report the verified URL, private first-login procedure, working integrations, widget and startup status, reminder channel, times, time zone and activation status (or declined), test results, limitations, backup location and update, export and recovery steps. If access is missing, finish independent work and state what remains unverified.
