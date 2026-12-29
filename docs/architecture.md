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
| `src/core` | Rules: joining samples, AFK, watching, pause, exclusions, totals | Nothing else |
| `src/activitywatch` | Reads the history of the ActivityWatch on this PC | `core` |
| `src/db` | Saves and reads entries | `core` |
| `src/server` | Gives the page its data (JSON over HTTP) | `core`, `db`, `activitywatch` |
| `src/tracker` | The program: reads Windows, shows the tray icon, starts the rest | All of `src` |
| `ui` | The timeline page | The server's API only |

Only `src/tracker` calls Windows to read activity, so `core` can be tested with invented data.

## Recording

1. Every second, `tracker` takes a sample: app, title, time since last input, whether the app is playing a video, and whether the screen is locked.
2. `core` drops the sample if tracking is paused or the app is excluded. Dropped samples are never saved.
3. If the sample matches the current entry, the entry gets longer. Otherwise a new entry starts.
4. A gap in samples (sleep, pause, excluded app) always ends the entry, so missing time is never counted.

AFK starts after 3 minutes without input or video, counted from the last of them, or as soon as the screen locks.

## Watching

A video in the active app counts as "Watching" after 3 minutes without input. Once the user is AFK, only input ends it, so a video that starts by itself does not count.

An app is playing a video when both are true:

- Something keeps the screen on. Videos do this, but music alone does not.
- The app is playing sound.

Known limits: it can't tell if the user left during the video, it misses videos without sound, and music in the active app counts if another app keeps the screen on. The page has a switch to turn it off, saved in the database. What was already saved stays.

## Pause and excluded apps

Both take effect with the next sample. The user can pause from the tray or the page, and pausing ends when the program restarts. Excluded apps are changed on the page, saved in the database, and matched by program name, ignoring case. Excluding an app keeps what was already saved.

## Totals

Time away doesn't count, and watching does. Days start at midnight and weeks on Monday. The page shows the 10 most used apps and adds up the rest as "Other".

## Import from ActivityWatch

A button in Settings asks the ActivityWatch on this PC, through its local server, for apps, titles and time away. It takes the last 30 days, up to our first entry, so importing again adds nothing. Excluded apps are left out. The import is saved completely or not at all.

## Start with Windows

The tray menu adds or removes the program in the current user's `Run` list in the Windows registry. Windows saves the full path, so turn it on again after moving the program. Turning it off in Task Manager also works, and the menu shows it.

## Data

- One SQLite file, `DesktopTimeTracker\tracker.db`, in the user's local app data folder. To test without touching it, start the program with another folder and port: `tracker.exe <folder> <port>`.
- Window, AFK and watching entries are saved separately and combined when read, so the raw record is never rewritten.
- Times are saved in UTC and shown in local time.
- The current entry is saved every few seconds, so a crash loses little.
- The database has a version number, and each change to its structure is a tested upgrade step.

## Server

| Request | Job |
|---|---|
| `GET /api/timeline?from=&to=` | Blocks between two times, with AFK and watching time already applied |
| `GET /api/totals?from=&to=` | Active time per app between two times |
| `POST /api/import-activitywatch` | Import from ActivityWatch |
| `GET /api/status` | Whether tracking is paused, whether videos count, and the excluded apps |
| `PUT /api/paused` | Pause or resume |
| `PUT /api/count-videos` | Turn "Watching" on or off |
| `PUT` or `DELETE /api/excluded-apps/<app>` | Exclude an app, or track it again |

Everything else is a file of the page. The address is `http://localhost:5717`.

Any website open in the browser can try to reach a local server. Ours accepts connections only from this PC (`127.0.0.1`) and rejects requests whose `Host` or `Origin` is not its own.

## Page

- The address remembers the open tab.
- It asks for the shown data again every 10 seconds.
- Time spent watching is striped.
- Blocks too small to see are joined into one mark. Zooming in separates them.
- Each app always has the same color. Names are always shown, because apps can share a color.

## Windows traps

- Store apps appear as `ApplicationFrameHost.exe`. The real app is a child window.
- Apps run as administrator refuse full access. Ask only for `PROCESS_QUERY_LIMITED_INFORMATION`.
- The last input time is a 32-bit counter that restarts about every 49.7 days.
