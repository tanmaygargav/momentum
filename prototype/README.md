# Momentum — clickable UX prototype

A standalone, responsive prototype using illustrative activity and challenge data. No Strava connection, backend, authentication, or production privacy is implemented.

Open `index.html` directly, or serve this folder with `python3 -m http.server 4173 --bind 127.0.0.1`.

## Explore

- Journey, Progress and Challenges navigation
- Day / Week / Month / All time filters and sport selection
- Workout detail dialogs with comparisons, heart-rate zones and splits
- Challenge tabs and details (all challenge data is illustrative)
- Admin demo: visibility settings, visitor preview, weekly goals
- Appearance: five colour presets, custom hex/picker, live preview, save/cancel and browser persistence
- Filter-linked sport-time donut and weekly duration bars; illustrative zone stacks on Progress
- Simulated import preview and confirmation; real sample CSV download

Demo settings persist in browser local storage. Privacy toggles are UX simulations, not security controls. Never put real private records into this prototype.

No package installation or build is required. Google Fonts is optional; system fonts are used if unavailable. The prototype does not deploy or publish anything automatically.
