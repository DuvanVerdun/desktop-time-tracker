# Changelog

What changed for the user in each version, newest first. The rules are in [Development](docs/development.md#versions).

## 0.12.6 (2027-01-01)

- Fixed: long titles in "Most used" no longer push the percentages out of the card.
- Fixed: the lines in "Activities" no longer cross, even with many small categories.

## 0.12.5 (2027-01-01)

- Changed: the app is called TimeWindow for now. Your data stays where it was.

## 0.12.4 (2027-01-01)

- Fixed: the program and the tray show the new logo. They still had the old clock.

## 0.12.3 (2027-01-01)

- Fixed: the color of an app, website or title in "Overview" and in search always matches the category its time was counted in.
- Fixed: deleting time reaches every backup, even if one of them is damaged. The app then says which problem it found.
- Fixed: changes made at the same moment no longer get in each other's way.
- Fixed: tracking continues if you cancel turning off or restarting the PC.
- Fixed: the app says so if the browser can't be opened, and keeps tracking if "Start with Windows" can't be read.
- Fixed: the page shows why a request was refused, instead of always asking you to restart the app.
- Fixed: the same title filter written twice, such as "Bank" and "bank", is kept once.
- Fixed: a few special letters use the same font as the rest.
- Fixed: Settings no longer says that a backup failed when it only lost the connection.

## 0.12.2 (2026-12-31)

- Changed: pointing at "Active time" shows the category, the time, the hours and the apps in separate columns, with the most used apps first.
- Fixed: a very short session in "Timeline" no longer covers the next one.

## 0.12.1 (2026-12-31)

- Fixed: a session in "Timeline" is no longer named after an app or website you used for less than a minute.

## 0.12.0 (2026-12-31)

- Added: a new look, in light and dark, with a sidebar and a new logo.
- Added: "Overview" starts with your total time, and shows when you were active, the time of each category and how it was spread over the day, week, month or year.
- Added: a month as a small calendar, a wave or weeks.
- Added: websites have their own list in "Most used", next to apps and titles. A browser counts as one app.
- Added: "Timeline" shows the day as a few sessions, with details next to them.
- Changed: "By app" lists every app and website in order, with the whole day as one strip above. Very short visits share one line.
- Changed: the app is called DayScreen for now. Your data stays where it was.
- Removed: zoom in "Timeline".

## 0.11.0 (2026-12-30)

- Added: choose when your day starts, for people who stay up late, and if weeks start on Monday or Sunday.
- Added: search shows the total time of what it finds: today, this week, this month and all time.

## 0.10.0 (2026-12-30)

- Changed: Settings has a sidebar: General, Categories, Tracking, Privacy and Data.
- Changed: categories are a simple list in Settings. Click one to see its apps and sites, and add more with one box.

## 0.9.0 (2026-12-30)

- Added: the 10 most used window titles, in "Overview".
- Added: "Year", next to "Day", "Week" and "Month".
- Added: how much more or less active time there was than in the period before.

## 0.8.0 (2026-12-30)

- Added: a "Paused" reminder with a "Resume" button on every tab, while tracking is paused.
- Changed: "Daily Totals" is now "Overview".
- Changed: pausing moved to Settings.
- Changed: dates look like "Wednesday, December 30" and "Dec 28 – Jan 3". Past years show the year.
- Changed: the "Today" button says "This week" or "This month" when that is what it opens.

## 0.7.1 (2026-12-30)

- Fixed: choosing the light or dark theme works when Windows uses the other one.
- Fixed: the page no longer moves sideways when changing tabs.
- Changed: "Daily Totals" doesn't list apps and websites under a minute. Their time is part of "Other".

## 0.7.0 (2026-12-29)

- Added: save everything as a CSV file for Excel, or as JSON, in Settings.
- Added: a backup on this PC every day. The last 7 are kept.
- Added: restore a backup. It asks first, and saves a copy of what you have now.
- Changed: deleting time also deletes it from the backups.

## 0.6.0 (2026-12-29)

- Added: click a block to change its category, with undo.
- Added: label time away, such as "lunch", with undo.
- Added: delete everything recorded in a time range. It asks first, and can't be undone.
- Added: search by app, title, address or label. Click a result to see it in the timeline.

## 0.5.0 (2026-12-29)

- Added: categories. "Daily Totals" shows the time in Work, Learning, Communication, Entertainment, Utilities and "Other".
- Added: a "Categories" tab to change them and the apps, websites and titles that belong to each. Changes also apply to past days.

## 0.4.0 (2026-12-29)

- Added: time per website in Chrome, with an add-on. Settings shows how to install it.
- Added: private Chrome windows are never recorded while the add-on works.
- Added: title filters. A window with one of your words in its title or address is not saved.

## 0.3.0 (2026-12-29)

- Added: "Daily Totals", the time spent in each app for a day, week or month.
- Added: tabs for "Daily Totals", "Timeline" and "Settings".
- Added: light and dark themes. The page follows Windows unless you choose one.
- Added: import of the last 30 days from ActivityWatch, in Settings.
- Changed: apps have the names people know, such as "VS Code" instead of "Code".

## 0.2.0 (2026-12-29)

- Added: "Watching", used instead of "Away" while the app in front plays a video with sound. A switch on the page turns it off.
- Added: "Start with Windows" in the tray menu.
- Added: the version number, shown when pointing at the tray icon.

## 0.1.0 (2026-12-28)

The first version that works.

- Added: automatic tracking of the active app, its window title and time away from the keyboard.
- Added: a browser page that shows any day as a timeline, with zoom and details.
- Added: pausing, and apps that are never recorded.
