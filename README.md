<div align="center">

<img src="src/assets/images/eta-helix-logo.png" alt="Eta Helix Logo" width="110" />
&nbsp;&nbsp;&nbsp;&nbsp;
<img src="src/assets/images/srec-logo.png" alt="Sri Ramakrishna Engineering College (SREC) Logo" width="110" />
&nbsp;&nbsp;&nbsp;&nbsp;
<img src="src/assets/images/snr-trust-logo.png" alt="SNR Sons Charitable Trust Logo" width="110" />

# A T T E N I X

### Every Student. Every Period. Every Day.

**A product by [Eta Helix](https://github.com/Surya-Narayanan-K-S) · Built by Surya Narayanan K S for Sri Ramakrishna Engineering College (SREC), Coimbatore**

[![JavaScript](https://img.shields.io/badge/Codebase-Pure%20JavaScript%20(.js)-F7DF1E?style=for-the-badge&logo=javascript&logoColor=000000)](src/main.js)
[![Platform](https://img.shields.io/badge/Platform-Web%20%7C%20Android%20APK%20%7C%20iOS-0F294A?style=for-the-badge)](downloads/)
[![Database](https://img.shields.io/badge/Supabase-PostgreSQL%20%2B%2015k%20Traffic-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](supabase/)

</div>

---

## Institutional Campus & Branding

<div align="center">
  <img src="src/assets/images/srec-campus.png" alt="Sri Ramakrishna Engineering College Campus" width="100%" />
</div>

---

## Overview

**ATTENIX** is an institutional period-wise and consolidated attendance platform built in pure JavaScript (`.js`) for **Sri Ramakrishna Engineering College (SREC)**, unifying:

- **Teacher Portal**: Auto-syncs daily teaching schedules with the current IST date & day of week, marks `P / A / OD / Sus` in thick-border Excel-style registers, and exports PDF, Excel, and CSV reports.
- **Student Portal**: Official `@srec.ac.in` Google sign-in, period-wise & subject-wise attendance, **timetable-timing lecture hours tracking**, 75% recovery calculator, and Leave / On-Duty requests.
- **Administrator Console**: Faculty credentials, weekly timetable management, substitutions, roll-number consolidated matrices, and audit logs.
- **15,000-User Traffic Resilience**: Composite PostgreSQL indexes, client-side exponential backoff with jitter (`withTrafficRetry`), and Ngrok tunnel support (`npm run tunnel`).

---

## Downloads & Deployment Bundles

| Package | Location | Purpose |
|---|---|---|
| **GoDaddy Static Web Zip** | [`dist.zip`](dist.zip) / [`downloads/attenix-godaddy-dist.zip`](downloads/attenix-godaddy-dist.zip) | Upload & extract to GoDaddy `public_html` (includes `.htaccess`, `web.config`, PWA assets). |
| **cPanel All-in-One Zip** | [`cpanel-all-in-one.zip`](cpanel-all-in-one.zip) / [`downloads/attenix-cpanel-all-in-one.zip`](downloads/attenix-cpanel-all-in-one.zip) | Complete cPanel bundle with the web app, `downloads/` (APK + iOS project), and `supabase/` SQL scripts. |
| **Android APK** | [`downloads/attenix-srec-android.apk`](downloads/attenix-srec-android.apk) | Ready-to-install Android app using the Eta Helix logo, Welcome page, and Login portal. |
| **iOS Xcode Project** | [`downloads/attenix-ios-project.zip`](downloads/attenix-ios-project.zip) | Capacitor Xcode project; GitHub Actions (`macos-latest`) compiles and releases the `.ipa` on tag push. |

---

## Supabase SQL Scripts (`supabase/`)

Run in the Supabase Dashboard → SQL Editor:

1. [`supabase/schema.sql`](supabase/schema.sql) — Full institutional schema, RLS policies, SREC II EEE A & B timetables, students, and faculty logins.
2. [`supabase/update_balamurugan_timetable.sql`](supabase/update_balamurugan_timetable.sql) — Dr. K. Balamurugan individual timetable & dynamic `subjects_type_check` fix.
3. [`supabase/traffic_management_15k.sql`](supabase/traffic_management_15k.sql) — High-concurrency indexes, burst timeouts, and `traffic_control_config` for 15,000+ simultaneous users.
4. [`supabase/lecture_hours_attendance_tracking.sql`](supabase/lecture_hours_attendance_tracking.sql) — Timetable-timing lecture hours & total attendance tracking from `effective_from_date` onward.

---

## Local Development, Ngrok & Phone Deployment

```bash
# Install dependencies & run tests
npm install
npx vitest run

# Start local dev server & expose via Ngrok
npm run dev
npm run tunnel

# Build web bundle & sync native mobile apps
npm run build
npx cap copy android
npx cap copy ios

# Install Android APK onto a USB-connected phone (with USB Debugging enabled)
adb install -r downloads/attenix-srec-android.apk
```

---

## Developed By

<div align="center">
  <img src="src/assets/images/eta-helix-logo.png" alt="Eta Helix" width="72" />
  <br />
  <strong>Eta Helix</strong> · Engineered by <strong>Surya Narayanan K S</strong>
  <br />
  <a href="https://github.com/Surya-Narayanan-K-S">https://github.com/Surya-Narayanan-K-S</a>
</div>
