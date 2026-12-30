# Design: Afterglow

One of the designs being compared. Nothing here is decided. "Vestige" is only the working name.

**Idea:** the light that a day leaves behind. Glass panels on a sunset, and each panel answers one question.

| Part | Choice | Why |
|---|---|---|
| Navigation | One floating pill with a blurred background | Always at hand, and the content passes under it |
| First look | Two pictures: hills for when, a circle for what | The first version had one ring with every switch in it, which was too much at once |
| Sessions | A quick look at another app does not end a session | A day becomes about ten things instead of a hundred |
| Hills | A day has one hill per session, and longer ones are higher. Longer periods have one layer per category | The longest focus or the busiest day stands out before reading |
| Circle | Names and times next to each slice | No list to match colors with |
| Pattern | One row per category or day, with small squares | The details, for who scrolls down |
| Timeline | Cards from top to bottom, and the chosen one explained next to them | Reads like a calendar |
| Logo | A sun that goes down, and the light it leaves | The meaning of the name |
| Letters | Instrument Serif for dates and big numbers, Figtree for the rest | Warm where you look first, clear where you compare |

It starts dark. The button next to the search switches to light.

## Colors

The background is a sunset in light and dusk in dark, but it never carries data. A color on a panel always means a category, and orange is also the accent. Orange, violet, teal, pink and blue are far apart on the color wheel and also differ in lightness, so the first five can be told apart with the common kinds of color blindness. The values are in `ui/src/styles.css`.

## Learned from

- [Dayflow](https://github.com/JerryZLiu/Dayflow): soft gradients behind glass, hills for focus, a circle with names, and a day made of cards.
- [Apple's chart guidelines](https://developer.apple.com/design/human-interface-guidelines/charting-data): the main message needs no click, details come after.
- [Opal](https://www.opal.so): one floating bar, one thing to look at.
