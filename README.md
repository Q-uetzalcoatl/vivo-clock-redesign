# Vivo Clock Redesign
Phone-first React + Vite prototype with Alarm, Clock, Timer, Stopwatch, Settings and a local command assistant.

## Deploy
Vercel settings: Framework Vite, Build Command `npm run build`, Output Directory `dist`, Install Command `npm install`.

## Features
- Create/edit/delete/enable alarms with weekday repeat
- Visible ringing screen, snooze and dismiss while page remains open
- World clocks using IANA time zones, add/remove cities
- Multiple timers with start, pause, resume, reset and completion state
- Stopwatch with lap recording
- Settings for 12/24-hour format, seconds, theme, silence duration, volume preference and timer sound
- LocalStorage persistence
- Local command assistant for supported commands across app sections

## Limitations
This is a web prototype, not an Android system Clock replacement. Browsers cannot guarantee alarms, audio, or timers when the browser is closed or Android suspends the page. Alarm and timer completion work while the app is open. Audio may require prior user interaction. The volume preference does not control Android system volume. The assistant uses local command matching, not a hosted AI model.
