# Design: Horizon

One of the designs being compared. Nothing here is decided. "ScreenDay" is only a name being tried.

**Idea:** the frame of a desktop app with a sunset behind the glass. It joins what worked in the Journal and Afterglow designs.

| Part | Choice | Why |
|---|---|---|
| Frame | A column on the left and one big sheet of glass with round corners | It looks like a window and not like a website, and it can become WinUI navigation |
| Background | One soft gradient behind everything, in light and in dark | The app has its own face, and the panels have something to be glass over |
| First look | The total time of the period, big and alone. Small facts are cards below the first drawing | It answers the first question in a second, and nothing competes with it |
| Same cards for every period | Active time, facts, activities, most used and the pattern always stand in the same place. Only the drawing inside changes | You learn the page once, and switching from day to year compares the same things |
| Active time | The wide card of the Journal design: a wave for days and weeks, a small calendar for a month and one line per month for a year | Shows when, on what and how focused, in one shape. It replaced colored hills, which were pretty but hard to read |
| Circle | Names and times next to each slice | No list to match colors with |
| Pattern | One row per category, with small squares | Shows habits, such as when talking starts |
| Pointing | Pointing at a category fades the others in every picture | The pictures answer each other |
| Most used | Apps, websites and titles are separate lists | A browser counts as one app, and its websites have their own list |
| Timeline | Cards from top to bottom, and the chosen one explained next to them | Reads like a calendar |
| By app | Three looks to compare: a list in order with the day as a strip on top, one row with every app, and one row per app | The list answers "what came next". One row shows the rhythm of the day. Rows show how often each app was used. Short visits share a line, because one line each would hide the rest |
| Corners | Small ones on buttons, bigger ones on panels | Pills are for websites and phones |
| Logo | The Horizon sun in the four colors of the background | The icon is a small piece of the app |
| Letters | Instrument Serif for dates and big numbers, Figtree for the rest | Warm where you look first, clear where you compare |

It follows the theme of Windows. The button next to the logo changes it.

## Colors

The background is a sunset in light and dusk in dark, but it never carries data. A color on a panel always means a category, and orange is also the accent. Orange, violet, teal, pink and blue are far apart on the color wheel and also differ in lightness, so the first five can be told apart with the common kinds of color blindness. The values are in `ui/src/styles.css`.

## Learned from

- [Wispr Flow](https://wisprflow.ai): the frame with a sheet inside, and a quiet column with few places to go.
- [Dayflow](https://github.com/JerryZLiu/Dayflow): soft gradients behind glass, a circle with names, and a day made of cards.
- [Apple's chart guidelines](https://developer.apple.com/design/human-interface-guidelines/charting-data): the main message needs no click, details come after.
