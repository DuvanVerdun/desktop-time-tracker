# Decisions

Newest first. To change a decision, add a new entry and mark the old one "Replaced".

| Date | Decision | Why |
|---|---|---|
| 2027-01-01 | The app, the repository and the project folder are called TimeWindow for now. The data folder and the settings of Windows keep the first name | One name everywhere people look. The name can still change, and the data must not move each time |
| 2027-01-01 | The server and the page are tested with the same example answers | They are in two languages, so no compiler sees when only one of them changes |
| 2027-01-01 | Folders and file length are checked on every commit | A rule that only lives in a document gets broken without anyone noticing |
| 2027-01-01 | The category of apps, websites, titles and search results comes from the tracker | The page had its own copy of the rules, and the two could disagree |
| 2026-12-31 | The Horizon design, chosen from four that were tried | Its sunset, logo and purpose tell the same story: looking back at the day. The reasons for each part are in [Design](design.md) |
| 2026-12-31 | "By app" is a list in order, with the day as one strip above | It answers "what came next?". Rows made it hard to see which app a block belonged to. Trade-off: no zoom |
| 2026-12-31 | The name shown is DayScreen, but folders and settings keep the old one. Replaced on 2027-01-01 | The name can still change, and the data must not move each time |
| 2026-12-30 | The start of days and weeks is saved in the browser, like the theme | Only the page uses it, and what is recorded does not depend on it |
| 2026-12-30 | Search shows totals, instead of a separate screen for reports | One place to ask "how long did I spend on this?" |
| 2026-12-30 | One box adds anything to a category | Nobody should have to learn what a rule is. Trade-off: a new app counts as a word of titles until it was recorded |
| 2026-12-30 | Pause is in Settings, with a reminder on every tab while paused | A cleaner top bar, without forgetting that nothing is recorded. The tray menu still pauses in two clicks |
| 2026-12-30 | "Overview" instead of "Daily Totals" | It also shows weeks and months, and leaves room for charts |
| 2026-12-29 | One backup per day, the last 7, in the data folder | Undoes a bad change or a damaged file with nothing to set up. Trade-off: it doesn't help if the disk fails |
| 2026-12-29 | Deleting time also deletes it from the backups | Otherwise "delete" would not be true for a week |
| 2026-12-29 | Deleting time is permanent, other edits can be undone | Someone who deletes private data expects it to be gone |
| 2026-12-29 | Categories are found when data is read, not saved with it | Changing a rule also changes past days, and the raw record stays as it was |
| 2026-12-29 | No subcategories for now | Five simple groups answer the question, and are easier to manage |
| 2026-12-29 | Websites come from our own Chrome add-on, loaded from the app's folder | Windows can't see addresses. Trade-off: the user turns on Chrome's developer mode until the add-on is in its store |
| 2026-12-29 | A website counts as its own row, next to apps | "Chrome, 6 hours" says little. The website is what the time went to |
| 2026-12-29 | The import from ActivityWatch covers 30 days, and only the time before our first entry | Enough history to be useful, and nothing is counted twice |
| 2026-12-29 | The theme is saved in the browser, not in the database | The page can use it before it draws anything, so it never flashes |
| 2026-12-29 | "Watching" replaces AFK while the active app plays a video, on at first | Watching a video is not being away. Trade-off: leaving during a video still counts |
| 2026-12-29 | Versions follow [Semantic Versioning](https://semver.org), and 1.0.0 is the first version we would give to other people | The most common standard: the number alone tells how big a change is |
| 2026-12-29 | "Start with Windows" is a switch in the tray menu, off at first | The user decides, and it needs no installer or administrator rights |
| 2026-12-28 | cpp-httplib for the server and nlohmann/json for its data | Small, popular, and only need their header files |
| 2026-12-28 | One row per app in the timeline. Replaced on 2026-12-31 | Shows where the time went at a glance, without relying on colors |
| 2026-12-28 | Our own project, not a port of [ActivityWatch](https://github.com/ActivityWatch/activitywatch) or [Dayflow](https://github.com/JerryZLiu/Dayflow) | We learn from both, but want our own design and a simpler experience |
| 2026-12-28 | C++20 for everything except the browser page | Native speed, direct access to Windows, and the owner wants to learn it |
| 2026-12-28 | Browser page first, WinUI 3 later | Design changes show instantly in a browser; native screens are slow to iterate |
| 2026-12-28 | React and strict TypeScript for the page | The owner already knows them |
| 2026-12-28 | One program instead of ActivityWatch's separate ones | Fewer things to start, connect and break |
| 2026-12-28 | SQLite, stored only on the user's PC | Private, fast, and needs no database server |
| 2026-12-28 | AI summaries use the user's own AI subscription | Better results than a local model, with no load on the PC. Trade-off: that activity and those screenshots go to the AI provider |
| 2026-12-28 | Screenshots are deleted after summarizing, within 24 hours | Privacy and disk space, with time to retry. Later redos use the saved summary and activity |
| 2026-12-28 | VS Code with Visual Studio Build Tools, not full Visual Studio | Same compiler, much lighter |
| 2026-12-28 | Public repository | The project is open for anyone to read |
