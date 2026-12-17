# Formline

A local-first strength journal for bodyweight training. Everything stays in the
browser: no account, no server, no analytics. A chair, a wall and the floor are
the only equipment.

## What it does

- Three full-body sessions (A, B, C) that cycle automatically from your history,
  so you never choose a workout in the moment.
- A guided card player: one exercise per screen, swipe or tap to advance, with a
  rest countdown between sets.
- Fourteen exercises drawn as animated stick figures, plus six stretch cards with
  a 30-second hold timer at the end of every session.
- Strength and body-measurement trends on a plain canvas chart.
- Optional reminders: in-app alerts, or an exported calendar file.

## Running it

    npm start      # http://127.0.0.1:8080
    npm test       # geometry and scheduling tests

It is a static site, so `index.html` also opens directly and GitHub Pages serves
it as-is. `sw.js` caches the shell for offline use.

## Design notes

- Five movements and two sets per session, roughly 22 minutes, three times a
  week. That is the beginner dose with the best evidence behind it.
- Every movement is bodyweight only. `training.test.js` fails the build if an
  exercise mentions dumbbells, bands, a backpack or a pulldown.
- Figures are drawn from a seven-point landmark model with equal-length two-bone
  IK at the elbows and knees, so a limb cannot stretch or collapse mid-rep. The
  tests assert frame bounds, planted feet and constant joint lengths.
- Holds (plank, side plank) are static by design; everything else animates.

This plan assumes a healthy adult. Stop for pain and get individual advice for
injuries or medical restrictions.
