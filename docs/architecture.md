# Architecture

One background program records activity, saves it and serves it to the page. Closing the page does not stop tracking.

```text
Windows -> tracker -> core -> db (SQLite file)
                               |
           browser page <- server
```

## Parts

| Folder | Job | May use |
|---|---|---|
| `src/core` | Rules: joining samples, AFK, watching, pause, exclusions, filters, websites, categories, totals, search | Nothing else |
| `src/activitywatch` | Reads the history of the ActivityWatch on this PC | `core` |
| `src/db` | Saves and reads entries, and makes backups | `core` |
| `src/server` | Gives the page its data (JSON over HTTP) | `core`, `db`, `activitywatch` |
| `src/tracker` | The program: reads Windows, shows the tray icon, starts the rest | All of `src` |
| `ui` | The page | The server's API only |
| `extension` | The Chrome add-on: tells which page is in front | The server's API only |

`scripts/structure.ps1` checks this table on every commit. To change it, change both.

### How they stay apart

- **Windows:** only `src/tracker` reads activity from Windows, so `core` can be tested with invented data.
- **Storage:** `core` saves through an interface, `EntryStore`, and `db` implements it. The storage can be swapped without touching the rules.
- **Time:** the rules in `core` receive the current time and never ask for it, so tests can choose it.
- **Rules:** `core` decides, and the page shows. For example, the page never works out the category of a window by itself.
- **Errors:** a request that can't be answered throws a `RequestError`. One place in `server.cpp` turns every error into an answer with a reason.
- **Answers:** `tests/server/answers` has one example of each main answer. The server is tested to give exactly those, and the page to understand them, so they can't drift apart.

### Inside the page

| Folder of `ui/src` | Job | May use |
|---|---|---|
| `model` | Calculations without React: time, sessions, totals | `api.ts` |
| `shared` | Small components and hooks that several places use | `model` |
| `overview`, `timeline`, `settings`, `search`, `page` | One part of the page each, with its styles and tests | `api.ts`, `model`, `shared`, never each other |
| `sample` | Stands in for the tracker, with invented data. It is not part of the built app | `api.ts`, `model` |
| `testing` | The invented tracker for tests | Only tests use it |

## Recording

1. Every second, `tracker` takes a sample: app, title, time since last input, whether the app is playing a video, and whether the screen is locked.
2. In Chrome, `core` adds the page that the add-on reported. Then it drops the sample if tracking is paused, the app is excluded, the window is private or a title filter matches. Dropped samples are never saved.
3. If the sample matches the current entry, the entry gets longer. Otherwise a new entry starts.
4. A gap in samples (sleep, pause, hidden window) always ends the entry, so missing time is never counted.

AFK starts after 3 minutes without input or video, counted from the last of them, or as soon as the screen locks.

## Watching

A video in the active app counts as "Watching" after 3 minutes without input. Once the user is AFK, only input ends it, so a video that starts by itself does not count.

An app is playing a video when both are true:

- Something keeps the screen on. Videos do this, but music alone does not.
- The app is playing sound.

Known limits: it can't tell if the user left during the video, it misses videos without sound, and music in the active app counts if another app keeps the screen on. The page has a switch to turn it off, saved in the database. What was already saved stays.

## Websites

The add-on reports the title and address of the page in front when it changes, and every 30 seconds. Both the add-on and `core` remove everything after `?` or `#`. After 100 seconds of silence it counts as gone, and Chrome is one app again.

Chrome never shows private windows to the add-on. If Chrome is in front but the add-on sees no window in front, the window is private and is not recorded.

Known limits: without the add-on, private windows look like any other Chrome window and are recorded. If only some Chrome profiles have it, windows of the others count as private.

## Categories

Each window entry has one category. It is the one the user chose for that entry or, without a choice, the one found by rules when it is read:

1. A title rule matches a part of the title.
2. If none matches, a website rule matches a site and everything under it. The longest one wins.
3. If none matches, an app rule matches the app by its program name or the name shown on the page.
4. If none matches, the category is "Other".

The user only writes a text, and `core` finds out the kind of rule. It is an app if it was recorded before, is in a category or ends in `.exe`. It is a website if it looks like an address. Anything else is a part of a title.

The same rule can't be in two categories: adding it to one takes it from the other. The first categories are in the upgrade steps of `src/db/schema.cpp`.

## Editing

- **Category:** the choice is saved for each entry in the block, apart from the entry. The server answers with the previous choices, and sending those back undoes the change.
- **Label:** a text for a time away. It is saved with its own start and end, and shown on every time away it overlaps.
- **Delete:** removes everything recorded in a time range, in all apps. Entries partly inside are cut. The current entry is ended first, and the file is overwritten so the data can't be recovered from it. The same is done in every backup.

## Search

A window is found if its app name, title and address together contain all the words, in any order and ignoring case. Labels are searched too. Results are grouped by title, and the 50 most recent are shown. Above them is the time of everything found: today, this week, this month and in total.

## Pause, excluded apps and title filters

All take effect with the next sample. A title filter is a word: a window is dropped if its title or address contains it, ignoring case. The user can pause from the tray or the page, and pausing ends when the program restarts. Excluded apps and filters are changed on the page and saved in the database. Apps are matched by program name, ignoring case. What was already saved stays.

## Totals

Time away doesn't count, and watching does. Days start at midnight and weeks on Monday, unless the user chooses another hour or Sunday. Months and years follow the same hour. The page lists the most used apps, websites and window titles apart. A browser counts as one app, with all its websites. Apps that are not listed are added up as "Other", and nothing under a minute is listed.

The trend compares the active time with the period before. While a period is not over, it is compared with the same part of the one before, such as yesterday until this time. If tracking started after that period did, nothing is compared.

## Import from ActivityWatch

A button in Settings asks the ActivityWatch on this PC, through its local server, for apps, titles and time away. It takes the last 30 days, up to our first entry, so importing again adds nothing. Excluded apps and filtered titles are left out. The import is saved completely or not at all.

## Export

Settings saves every block, the same ones the timeline shows, as a file. CSV has local times and the column separator that Excel expects in the language of Windows. Text that Excel would run as a formula gets a `'` in front. JSON has UTC times.

## Backups

The program checks every minute if today's copy exists, and makes it if not. Copies are complete databases in the `backups` folder, next to the data. The last 7 days are kept. If a copy fails, Settings says why.

Restoring replaces everything, settings included. What was there is saved first as one extra copy, so a restore can be undone. A copy from an older version is upgraded first.

## Start with Windows

The tray menu adds or removes the program in the current user's `Run` list in the Windows registry. Windows saves the full path, so turn it on again after moving the program. Turning it off in Task Manager also works, and the menu shows it.

## Data

- One SQLite file, `DesktopTimeTracker\tracker.db`, in the user's local app data folder. To test without touching it, start the program with another folder and port: `tracker.exe <folder> <port>`.
- Window, AFK and watching entries are saved separately and combined when read, so the raw record changes only when the user deletes time.
- Times are saved in UTC and shown in local time.
- The current entry is saved every few seconds, so a crash loses little.
- The database has a version number, and each change to its structure is a tested upgrade step.

## Server

| Request | Job |
|---|---|
| `GET /api/timeline?from=&to=` | Blocks between two times, with AFK and watching time already applied |
| `GET /api/totals?from=&to=` | Active time per category, app and website between two times, and the most used titles. Each has the category of most of its time |
| `GET /api/active-time?from=&to=` | Only the sum, for the trend |
| `POST /api/import-activitywatch` | Import from ActivityWatch |
| `GET /api/status` | What is recorded now, and whether the add-on works |
| `PUT /api/paused` | Pause or resume |
| `PUT /api/count-videos` | Turn "Watching" on or off |
| `PUT` or `DELETE /api/excluded-apps/<app>` | Exclude an app, or track it again |
| `PUT /api/title-filters` | Replace the filtered words |
| `GET` or `POST /api/categories` | Read the categories, or make one |
| `PUT` or `DELETE /api/categories/<id>` | Rename or delete a category |
| `POST /api/categories/<id>/rules` | Add a rule |
| `DELETE /api/category-rules/<id>` | Delete a rule |
| `PUT /api/entry-categories` | Choose the category of entries |
| `PUT /api/away-label?from=&to=` | Label a time away |
| `DELETE /api/entries?from=&to=` | Delete everything in a time range |
| `GET /api/search?words=&since=` | Search, with the time found since each `since` |
| `GET /api/export/csv` or `/json` | Everything as a file |
| `GET /api/backups` | The names of the backups, and why the last one failed |
| `POST /api/backups/<name>/restore` | Restore a backup |
| `PUT /api/page` | The page in front, sent by the add-on |

Everything else is a file of the page. The address is `http://localhost:5717`.

Any website open in the browser can try to reach a local server. Ours accepts connections only from this PC (`127.0.0.1`) and rejects requests whose `Host` or `Origin` is not its own. The add-on may use only `/api/page`. Its identity comes from the `key` in its manifest.

## Page

- The address remembers the open tab, and the open section of Settings.
- It asks for the shown data again every 10 seconds.
- Time spent watching is striped.
- Very short visits share one line in "By app". A very short session is drawn long enough to fit its name, and the next one starts after it.
- A color always means a category. Names are always shown, because apps of one category share its color.

## Windows traps

- Store apps appear as `ApplicationFrameHost.exe`. The real app is a child window.
- Apps run as administrator refuse full access. Ask only for `PROCESS_QUERY_LIMITED_INFORMATION`.
- The last input time is a 32-bit counter that restarts about every 49.7 days.
