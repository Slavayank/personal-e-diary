# Setup interview

Start with question 1 alone. Wait for the answer. Then ask two to four related questions per turn in the chosen language. Offer defaults and allow skipping optional features.

## Owner and daily routine
1. Which language should the diary interface use? English (default), Русский, or another language?
2. What should the diary be called?
3. What name should the home page and widget use to greet you?
4. Which time zone and date and time formats do you use?
5. When do you usually start, rest and end your day?
6. Which cards and indicators belong on your home page?
7. What should the focus timer, sounds and reminders do?

## Calendar and journal
8. Do you want local tasks, Todoist or another planner with an API?
9. Which projects, labels, calendars and recurring tasks matter?
10. What should sync, how often and in which direction?
11. What should the morning and evening entries ask you?
12. Which habits, mood and energy measures should be tracked?

## Health
13. What wearable, phone OS and health apps do you use?
14. What API, export or automation can deliver steps, sleep and workouts?
15. Which goals, sleep boundaries and workout types matter?
16. Should meal ideas account for allergies, dietary choices or other exclusions?

## Money
17. Which currency should be used before the first transaction?
18. Will you enter transactions manually or connect Tmon or another API?
19. Which accounts, categories, transfers, debts and budgets matter?

## PC time and daily reminders
20. Which computer and OS version do you use? On Windows, would you like to install the included widget? On macOS or Linux, would you prefer manual time entries or help building a small automatic tracker from the [Rust source](desktop/widget/PORTING.md)? Only Windows has a ready-to-install widget.

    For a custom tracker, confirm the target OS and ask questions 22 and 24. Start with total time only. Also offer the reminders below.

    If the owner declines, lacks a compatible PC or cannot install the widget, skip questions 21–24. Ask the following instead, even if the owner skipped PC tracking.

    - Would you like two daily reminders to open your diary, start the day in the morning and finish it in the evening? You can decline both.
    - If yes, which calendar, phone reminder app or task manager should notify you? Which device should receive the alerts?
    - What morning and evening times work in your diary time zone? Suggest 08:00 and 22:30 if the owner has no preference. Leave enough time to finish by 23:59. Should weekends follow the same schedule?

    Continue with question 25. If the installation fails later, return to this offer unless the owner already answered. When the widget is available, continue below.

21. Should its language, appearance, indicators and reminders match the diary?
22. Should it start at sign-in? How many idle minutes should pause tracking?
23. Do you want total time, app names or approximate sites inferred from browser titles?
24. May the widget upload daily aggregates including pending days? What history should be retained locally and online?

## Learning and personalization
25. Would you like a learning section? Which language are you studying?
26. Would you use songs, vocabulary practice or other learning activities?
27. Which extra sections do you want, such as blog planning or workouts?
28. Would you like points, rewards and an animated world?
29. Which activities earn or lose points, how many and with what daily limits?
30. How should missed days, delayed imports, corrections and rewards work?

## AI and publication
31. Do you need an AI assistant? Which provider and model?
32. Which information and actions may it access? What spending limit applies?
33. Do you have hosting with PHP and SQLite, a domain, DNS and HTTPS?
34. Is SSH, SFTP or a hosting panel available through a secure connection?
35. Is this a new installation or a migration? Which data should be imported or excluded?
36. Where should backups live, how often should they run and how long should they be kept?
37. Which target site, access permissions, possible costs and launch checks do you approve?
