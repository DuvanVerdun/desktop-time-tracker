# Design: Afterglow

One of the designs being compared. Nothing here is decided. "Vestige" is only the working name.

**Idea:** the day leaves a glow on a dark clock. Everything else stays quiet.

| Part | Choice | Why |
|---|---|---|
| Navigation | One floating pill with a blurred background | Always at hand, and the content passes under it |
| Overview | A clock of 24 hours, with the total in the middle | One look tells when and on what. A week has one ring per day, and months and years have one ray per day or month |
| Exact values | Columns per hour or day under the clock | Studies find [straight charts easier to read than round ones](https://arxiv.org/pdf/1907.13534), so the clock is never alone |
| Focus | Pointing at a category darkens the others in every chart | Less to look at, without hiding data |
| Logo | Clock hands at ten past ten that form a V, inside a trace that fades | Time, the initial and the meaning of the name |
| Letters | Geist | Calm, and its numbers are easy to read |

## Colors

Gray for everything that is not data. A color always means a category, and orange is also the accent. Orange, violet, teal, pink and blue are far apart on the color wheel and also differ in lightness, so the first five can be told apart with the common kinds of color blindness. The values are in `ui/src/styles.css`.

## Learned from

- [Apple's chart guidelines](https://developer.apple.com/design/human-interface-guidelines/charting-data): the main message needs no click, details come after.
- [Rize](https://rize.io/changelog/dashboard-redesign): categories first, and shares of all the tracked time.
- [Opal](https://www.opal.so): dark, one floating bar, one thing to look at.
