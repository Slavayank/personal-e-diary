![e-diary — a personal diary with a game world](docs/images/readme-hero.png)

# e-diary

**Set up a personal digital diary on your own server in one evening.** If your hosting is already set up, you’ll save hours of work building a login system, a database, a calendar and charts. Spend that time making the diary yours. Choose the sections you need, set your own rules for earning points and connect the data sources you already use.

[Download ZIP](https://github.com/Slavayank/personal-e-diary/archive/refs/heads/main.zip) · [Try the demo](https://fameclub.ru/demo) · [AI agent prompt](PROMPT.md) · [Installation guide](docs/INSTALL.md) · [Русский](README.ru.md)

The screenshots and demo show a customized Fameclub installation. Your copy starts with an empty diary. Starter includes five songs for English practice and manual health data imports. Keep personal data out of the shared demo.

## How to spend your first evening

1. **Open the project.** Extract the archive into a new folder and open it in your AI coding agent.
2. **Tell the agent about yourself.** The agent will start by asking about your routine, goals, data sources and access to your hosting account. [See the questions](QUESTIONS.md).
3. **Launch your diary.** The agent will help you test the project locally, deploy it to your host and set up reminders. You’ll create the owner account yourself on your own site.

Send this message to your agent in the chat.

> Read PROMPT.md, QUESTIONS.md and README.md. First, ask me which language I’d like the interface to use. Then help me choose sections, connect my data sources and personalize the diary to fit my goals and lifestyle. Test it locally and deploy it to the host we agree on. Offer to install and configure the widget or set up daily reminders to start and end my day. Don’t ask me for passwords or keys in the chat.

If you’d like to set it up yourself, follow the [installation guide in English](docs/INSTALL.md). You’ll need PHP 8.3, Composer and SQLite. The React interface comes prebuilt. Russian and English are available out of the box. Adding another language, connecting a custom service or setting up hosting from scratch may take more time.

## What would make today a good day?

Over breakfast, pick your top priority for the day. Check your calendar, move a less important task to a free day and set aside 45 minutes for what matters to you. In the evening, open the same date and compare your plans with what you accomplished.

![Calendar with tasks and day, week and month views](docs/images/calendar.png)

**A diary you’ll enjoy rereading.** Record your mood and energy level, write down what went well and leave yourself a first step for tomorrow. A sunrise greets you in the morning, and a sunset with fireworks rounds off the evening.

![Morning plans and evening reflections side by side in the diary history](docs/images/journal.png)

## How much time did you spend on focused work, and how much did you simply spend at your computer?

Set the timer for **45, 60 or 180 minutes**. Choose a task or start a session without one, play rain sounds in the background, pause and pick up where you left off.

The [Windows widget](desktop/widget/README.md) tracks active time at your computer separately. It pauses tracking when you step away and shows your open tasks, sleep and step count. You decide whether to launch it at startup, receive evening reminders, send summaries, track app usage and enable approximate website detection. The package includes installers for Windows 10/11 x64 and the Rust source code.

![Focus timer and connections in Fameclub](docs/images/focus-connections.png)

[![Made with Slint](docs/images/made-with-slint.svg)](https://slint.dev/)

## A world that grows with you

Log a walk and the wizard gains strength. Write a diary entry and the lake comes to life. Complete tasks, learn new words, record financial transactions and watch your world change.

Set how many points you earn for completing tasks, writing diary entries and reaching your step goal. Choose a reward you really want. If you’d rather just keep a diary, you can turn the game off.

![Five objects in Fameclub’s World Lab at 100/100 and 1/100 strength](docs/images/world.png)

*Each object gains or loses points based on your activity. Adjust the rules to suit you.*

## What else can you track in your diary?

**Health and physical activity.** See how your sleep changed over the week, log your steps and meals, and add workouts from YouTube. If you don’t feel like deciding what to cook by the end of the day, browse the collection of 60 recipes. Each day, you get four options each for breakfast, lunch and dinner.

![Video workout, step count and detailed sleep statistics in Fameclub](docs/images/health.png)

**Personal finances.** Record income, expenses, transfers and debts. The monthly calendar shows when money came in and what you spent it on.

**Blogging and creative work.** Save an idea for a post while it’s fresh and move it across the Kanban board from concept to publication.

**Learning English.** Build your vocabulary, do simple exercises and learn English through your favorite songs.

![Expanded English learning section and song catalog in Fameclub](docs/images/english.png)

## Connect your data sources

Track your achievements automatically. Your database stays on your server.

| Source | Already included in Starter | What you can add with your agent’s help |
| --- | --- | --- |
| Tasks | Import open tasks with due dates from Todoist at the click of a button | Scheduled updates, task editing or a different planner |
| Finances | Import a month of data from Tmon in your chosen currency | Another financial service with an API or a custom statement format |
| Fitness tracker or phone | Import step counts and sleep data from JSON | Automatic data transfer from a compatible app |
| AI | Ask Mistral questions from the home page | A different provider or an assistant that takes your schedule into account |

Hosting and AI services may cost extra.

**Two trackers you can start using for free** are [Todoist](https://www.todoist.com/pricing) for tasks and [Tmon](https://tmon.app/) for personal finances. Both provide APIs for connecting your diary and offer additional paid features. For details on how to connect, see the [Todoist API](https://developer.todoist.com/api/v1/) and [Tmon API](https://tmon.app/docs/1.0/api) documentation.

---

[MIT license](LICENSE) · [Third-party notices](NOTICE.md) · [Security](SECURITY.md)
