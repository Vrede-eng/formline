# Formline

A private, installable strength journal inspired by Salita's portrait-first layout, local progress and offline use. Formline is a separate app built with vanilla HTML, CSS and JavaScript.

- Four rotating full-body routines, with an optional light backpack, a repeatable two-week schedule, recovery stretches and progression guidance for a healthy adult beginner. The day view follows your saved training days and advances through A, B, C and D after you log a session.
- Ten interactive exercise illustrations, a movement cue and an equipment alternative for each exercise.
- Set logging, previous loads, workout history, height, weight and optional waist measurements.
- Browser alerts while the app is open. Export a recurring calendar file and import it as a separate workout calendar for reminders while the app is closed. Remove old recurring events before importing a changed schedule. Verify that your calendar app imported the alert. Service workers alone cannot reliably deliver scheduled local notifications with the app closed.
- Local storage and a JSON backup. Nothing is sent to a training server. Backups contain personal measurements, so keep them private.

## Run locally

With Node installed, run `node serve.cjs` in this directory and open `http://127.0.0.1:8080`. Use that address for the install and offline features. No build step or external packages are needed.

## GitHub Pages

Push the project files to a separate GitHub repository. In Settings → Pages choose **Deploy from a branch**, select **main** and **/(root)**. Open the resulting HTTPS URL before installing or testing offline use. Use your browser's install option or Add to Home Screen where available.

The Pages URL may be public. Do not commit your local backups. Measurements remain in your browser and are not part of the repository.

## Test

`node --test`

For an optional Chromium smoke test with Node 22 or newer, set `CHROME_BIN` to the full path of Chrome or Chromium and run `node smoke.cjs`. This exercises set logging, workout rotation, the exercise dialog, body measurements and offline reload.

Formline does not infer body fat from height or weight and does not set a calorie target or promise visible abs. The starter plan uses lighter loads and consistent practice before adding work. Adapt it to your equipment, recovery and comfort. [ACSM guidance](https://pubmed.ncbi.nlm.nih.gov/41843416/)

The local app has a different browser origin from the hosted site. Export a JSON backup in the hosted app and restore it locally to bring existing journal data across. The hosted data is not altered.
