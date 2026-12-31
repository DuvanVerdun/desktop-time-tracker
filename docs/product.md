# Product

## Name

The app is called **DayScreen** for now: your day on screen. It can still change, so the repository, the data folder and the settings of Windows keep the first name, "Desktop Time Tracker".

## Problem

At the end of the day it is hard to say where the time went. Timers and manual notes get forgotten, and existing trackers are cluttered or don't run on Windows.

## Who it's for

Developers, freelancers and knowledge workers who want an honest, automatic record of their day, and want to own that data.

## Principles

- **Automatic:** no timers to start.
- **Private:** the data belongs to the user, who decides what is recorded.
- **Simple:** people see where their time went almost at once, and find how to view, change, search or edit anything without thinking. After setup, nothing technical is needed.
- **Minimal:** short, clear texts, and no more buttons than needed. If something makes a screen harder to read, leave it out.
- **Native:** light and fast on Windows.

## Plan

Steps 1 to 10 are done. Anything in a later step is out of scope until we reach it.

1. **Setup:** docs, repository, build, then automatic checks.
2. **First version, "where did my time go":**
   - A tray app records the active app, its window title and time away from the keyboard (AFK).
   - A browser page shows any day as a few sessions, from top to bottom. A quick look at another app does not end a session. A second view lists every app and website in order, with the whole day as one strip above.
   - The user can pause tracking and exclude apps.
3. **Daily totals (0.3.0):** time per app for a day, week or month, themes, and the last month from ActivityWatch.
4. **Websites and title filters (0.4.0):** time per website, and words that keep a window from being saved.
5. **Categories (0.5.0):** time grouped into Work, Learning and others, by rules the user can change.
6. **Editing and search (0.6.0):** fix entries, delete time, label time away, and find anything with simple words.
7. **Export and backup (0.7.0):** CSV and JSON files, daily backups and restore.
8. **Titles, year and trend (0.9.0):** the most used window titles, a year at a time, and a comparison with the period before.
9. **Simpler settings and search totals (0.10.0 and 0.11.0):** settings in sections, simpler categories, a chosen start for days and weeks, and the total time of a search.
10. **New design (0.12.0):** a sidebar, the total time first, and drawings that show when and on what. See [Design](design.md).
11. **AI summaries, "what did I do":** written automatically from activity and screenshots, with an off switch and a redo button.
12. **More from ActivityWatch:** the remaining useful extras.
13. **Native app:** the finished browser design, rebuilt for Windows.
14. **Release:** installer, code signing, license, and support for more PCs.

**Out of scope:** custom queries, experimental charts, sync, Mac, Linux and Android.

**Ideas, not decided:** weekly review, questions about your history.
