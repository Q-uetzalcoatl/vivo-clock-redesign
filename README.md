# Vivo Clock Concept Redesign

A mobile-first web prototype for a redesigned Vivo Clock experience.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL shown by Vite.

## Build for deployment

```bash
npm run build
```

Vercel settings:
- Framework preset: Vite
- Build command: `npm run build`
- Output directory: `dist`

## Current prototype features
- Alarm list with routine groups and on/off toggles
- Add, edit, and delete alarms
- Repeat-day selection and a one-day exception field
- Multi-select alarm deletion
- Smart Schedule preview with explicit confirmation
- Offline simulation and manual fallback
- Multiple concurrent timers
- Reliability guidance screen
- Dark and light appearance
- Local browser storage

## Important limitations
This is a browser prototype, not a native Android application. It cannot schedule Android OS alarms, inspect Vivo system settings, change system alarm volume, or guarantee background notifications. The Smart Schedule feature uses a small local pattern parser, not a hosted AI model. Timers may be throttled when the browser is in the background or closed.

## Academic note
Treat this as a prototype implementation. Review the code, test the flows, adapt the design to your Figma specification, and follow your school's policy on AI-assisted work.
