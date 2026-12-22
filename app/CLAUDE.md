# NadiSense Companion App

## What this is
NadiSense (team Ring of Care, Vishwakarma Awards 2026-27, Frontier Diagnostics theme) is a smart
ring that turns Nadi Pariksha (traditional pulse diagnosis) into continuous health screening.
This repo is the companion app: it receives the ring's live packets over Bluetooth Low Energy,
gates them for trustworthiness, and shows heart rate, SpO₂, skin temperature and an
irregular-rhythm screen.

**Stage 3** (due 4 Dec 2026): working v1 prototype ring, demo video (≤ 2 min 30 s) and accuracy
testing. The app must work with the real ring and, for demos without hardware, with a simulator
that sends the exact same packets.

## Tech stack (do not change)
- React 18 + Vite + TypeScript (strict), Tailwind CSS v4, Zustand
- Web Bluetooth (Chrome on Android, Windows, macOS; not iOS). Needs HTTPS (Vercel) or localhost.
- Dexie (IndexedDB) for on-device sessions and validation data. Works offline.
- Firebase Auth + Firestore (optional cloud backup and doctor links), config in `.env.local`
- Vitest for unit tests. Recharts (accuracy and History charts), jsPDF (accuracy PDF) and
  vite-plugin-pwa (installable, offline). Chart screens, jsPDF and Firebase load on demand:
  guests never download Firebase (`auth/authImpl.ts`, `cloud/firestoreApi.ts` behind `cloud/api.ts`).
- Own tiny i18n in `src/i18n/`: English source in `en.ts`, plus Hindi, Tamil, Telugu, Kannada,
  Malayalam, Bengali, Marathi. Every UI string goes through `t()`. Tests enforce that every
  language has every key with the same `{placeholders}`. Translations need native-speaker review.
- Hosted on Vercel (`nadisense-app-phi.vercel.app`, project `nadisense-app` in the Vercel team "Yeswant"). Source also lives in `app/` of
  github.com/yeswantsakthi-hub/NadiSense.

## Ring v1 and the data path
Hardware: Seeed XIAO nRF52840 Sense + MAX30101/MAX32664 (HR, SpO₂, confidence and finger status
on-chip) + TMP117 + on-board IMU + 120 mAh LiPo.

The **BLE contract** is in `src/ring/contract.ts`, and the firmware-facing description is in
`FIRMWARE.md`. Both must change together. Summary:
- Device `NadiSense`, service `…a001`, live data `…a002` (notify), command `…a003`
  (write: `01` start, `02` stop, `03` + uint32 LE Unix seconds).
- Live packet, 16 bytes LE: `uint32 timestamp_ms | u8 hr | u8 spo2 | u8 confidence |
  u8 finger_status (3 = on) | i16 temp×100 | u16 rr_ms | u8 motion | u8 battery | u16 beat_seq`.
  One packet per detected beat, plus a keep-alive at least once a second (rr = 0, same beat_seq).

```
src/ring/
  contract.ts      UUIDs, commands, packet layout, thresholds
  packets.ts       parse/encode the live packet, commands (tested)
  RingSource.ts    interface + PacketSource base: every source hands raw bytes to ONE parser
  BluetoothRing.ts Web Bluetooth: chooser, time sync, start, auto-reconnect with back-off (tested with a fake ring)
  SimulatedRing.ts demo source: beats from data/mockModel.ts encoded as real packets
                   (scenarios: normal, irregular, finger-off, movement, tour = all states in ~2 min
                   for the demo video) (tested)
  diagnostics.ts   link/contract checks for firmware bring-up (Settings → Ring diagnostics) (tested)
  readings.ts      the reading gate (tested)
src/components/SessionMonitor.tsx  packets → live store, beat log, event log, session summary
src/store/         sensorStore (source choice + link status), liveStore, db.ts (Dexie)
src/dsp/           pure functions, tested: rhythm.ts, baseline.ts, trends.ts (History charts)
src/validation/    validation-mode statistics and CSV; accuracy.ts (Bland–Altman), pdfReport.ts (tested)
src/cloud/         optional Firestore backup + doctor links
```

## Product rules (Stage 3)
- **Reading gate:** show HR/SpO₂ only when `finger_status == 3`, `confidence >= 80` and no
  motion. Otherwise show "Place ring" / "Hold still…". Never show a number that failed the gate.
- **Rhythm:** RMSSD and pNN50 from real RR intervals over a 2-minute window, using only
  consecutive beats (`beat_seq` + 1) that are still and plausible (300–2000 ms). Flag when
  pNN50 ≥ 40 % and RMSSD/meanRR ≥ 0.12. Wording: "Possible irregular rhythm — check with a doctor".
  Never say "you have".
- **Temperature:** shown as drift from the person's own baseline (mean of their first 3 sessions
  with ≥ 2 readings). Ring and simulated sessions are kept apart.
- **Coming in v2** (the v1 ring can't measure these): ECG check, blood-pressure trend/cuff
  calibration, Nadi pulse-shape metrics, sleep and apnea risk. Screens stay, marked "Coming in v2",
  and never show numbers.
- **Disclaimer** in Settings, on the rhythm card and on v2 screens: "NadiSense is a screening
  prototype, not a medical device."
- **Offline first:** sign-in is optional ("Use without account", remembered). Sessions and
  validation data live on the phone (Dexie). The cloud backup of session summaries needs explicit
  consent, enforced by Firestore rules too. There are no raw uploads in v1.
- **Validation mode:** timed session (default 2 min) with a volunteer code (never a name),
  reference readings (oximeter HR/SpO₂, thermometer), per-session ring-mean vs reference difference,
  CSV export (samples and accuracy table) through the share sheet.

## Design direction ("palm leaf")
- Idea: knowledge of the nadi was written on palm leaves in ink, and a vaidya reads the pulse with
  three fingers. So: ink on leaf-gold, the live pulse written on a leaf strip, and three fingertips
  dyed in alta. Light only. The user chose this direction ("Indian heritage").
- **The three fingers are the reading checks** (`components/Fingers.tsx`): finger on, good signal,
  still. A finger rests on the leaf when its check passes and lifts when it fails, always with a
  text label. They must never suggest vata/pitta/kapha or pulse-shape results: v1 can't measure those.
- `components/Leaf.tsx`: `LeafStrip` (live trace, welcome picture) and `LeafBundle` (History: one leaf
  a day, tied with a cord). Leaves are for pulse and history only; everything else sits on the page
  as plain lists with dividers. No cards, glows, icon tiles.
- Tokens in `src/index.css`: page `#ecdcb2`, leaf `#d9be83`, controls `#f8eecf`, ink `#23160c`, muted
  `#54402a` / `#644e34`. Filled red (`brand-fill` `#96101f`) means only the main action or a rhythm
  flag. Green `#17563a` = passed/connected, brown `#7b3f00` = hold still. No orange, no black theme.
- Type: Anek family for all scripts; Rozha One only for figures (`.num`) and the wordmark.
  Monospace only for the raw packet in Ring health.
- Shared classes: `.page-title`, `.section-title`, `.label`, `.num`, `.btn` (`-primary`, `-quiet`,
  `-small`), `.link`, `.bleed`, `.leaf`. Avoid middle-dot strings, em-dash labels, all-caps, arrows.

## Screen flow
- Welcome (`/connect`) is the first screen for everyone: connect the ring or try the demo. No
  account step; "Sign in" is a link there and in Settings → Account.
- Four tabs: Pulse, History, Validate, Settings. Pulse shows the reading; `/details` has the rhythm
  analysis and event log. Accuracy sits under Validate, the clinician report under History.
- Settings is a short list opening `/ring`, `/diagnostics`, `/language`, `/account`, `/nadi` (v2).
  `PARENT` in `App.tsx` gives sub-pages their back link and lit tab.
- Every number on Pulse goes through `shownVitals`.

## Working rules for Claude Code
- Keep `dsp/`, `ring/packets.ts`, `ring/readings.ts` and `validation/model.ts` free of React and
  side effects, and give every function a Vitest test.
- After each task: run `npm run build` and `npm test`, run the app, fix all errors, then give a
  3-line summary and how to test it.
- Do not add libraries beyond the stack above without asking.
- Commit after each task with a clear message.
