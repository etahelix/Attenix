ATTENIX · Sri Ramakrishna Engineering College (SREC)
Built by Eta Helix · Surya Narayanan K S & Co-Developer Nithin Annamalai R (https://github.com/Surya-Narayanan-K-S)

Single All-in-One Deployment Zip:
- ../attenix-all-in-one.zip
  Contains the full GoDaddy / cPanel static website (extract into public_html),
  downloads/attenix-srec-android.apk, downloads/ios/, and supabase/*.sql.

Included in downloads/:
1. attenix-srec-android.apk
   Ready-to-install Android APK (uses Eta Helix app logo, Welcome/Login portal,
   and Chrome Custom Tabs + deep link OAuth).

2. ios/
   Capacitor Xcode project for iOS.
   Note: Apple requires macOS + Xcode to compile/archive an .ipa file.
   GitHub Actions (.github/workflows/release-mobile.yml) automatically builds
   the iOS .ipa on macos-latest and publishes it to:
   https://github.com/Surya-Narayanan-K-S/Smart-attend/releases
