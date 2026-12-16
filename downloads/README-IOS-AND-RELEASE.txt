ATTENIX · Sri Ramakrishna Engineering College (SREC)
Built by Eta Helix · Surya Narayanan K S (https://github.com/Surya-Narayanan-K-S)

Included in downloads/:
1. attenix-srec-android.apk
   Ready-to-install Android APK (uses Eta Helix app logo & Welcome/Login portal).

2. attenix-godaddy-dist.zip (also copied as ../dist.zip)
   Production static bundle for GoDaddy cPanel public_html (includes .htaccess & web.config).

3. attenix-ios-project.zip
   Capacitor Xcode project for iOS.
   Note: Apple requires macOS + Xcode to compile/archive an .ipa file.
   Push a tag (e.g. git tag v1.0.0 && git push origin v1.0.0) or trigger the
   GitHub Actions workflow (.github/workflows/release-mobile.yml) to automatically
   build attenix-srec-android.apk, attenix-srec-ios-unsigned.ipa, and
   attenix-godaddy-dist.zip as a GitHub Release on:
   https://github.com/Surya-Narayanan-K-S/Smart-attend/releases
