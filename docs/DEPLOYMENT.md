# SmartAttend Deployment Guide

SmartAttend (**Every Student. Every Period. Every Day.**) is a real-time educational attendance management platform powered by React, TypeScript, Vite, Tailwind CSS, PWA Service Workers, and Firebase (Authentication + Cloud Firestore + Security Rules).

---

## 1. Prerequisites
- **Node.js** 20+ or **Bun** 1.2+
- Firebase project configured in `firebase-applet-config.json` (with Google Sign-In enabled; optionally enable Email/Password provider in Firebase Console -> Authentication -> Sign-in method)
- Deployed Firestore security rules (`firestore.rules`)

---

## 2. Local Development (Windows, macOS, Linux)

```bash
npm install   # or: bun install
npm run dev   # starts on http://localhost:3000
```

Run verification suites:
```bash
npm run lint
npm run build
npx vitest run
npx eslint firestore.rules
```

---

## 3. Docker Deployment (Any Linux VPS / Windows Server / Cloud Run)

```bash
docker compose up -d --build
```
The production SPA serves on port `3000` (mapped to container port `8080` with SPA fallback routing configured in Nginx).

---

## 4. Linux VPS Deployment (Ubuntu / Debian + Nginx)

1. Build static production assets:
   ```bash
   npm ci && npm run build
   ```
2. Copy `dist/` to `/var/www/smartattend`:
   ```bash
   sudo mkdir -p /var/www/smartattend
   sudo cp -r dist/* /var/www/smartattend/
   ```
3. Configure Nginx site (`/etc/nginx/sites-available/smartattend`):
   ```nginx
   server {
       listen 80;
       server_name attend.yourinstitution.edu;
       root /var/www/smartattend;
       index index.html;

       location / {
           try_files $uri $uri/ /index.html;
       }

       location ~* \.(js|css|png|jpg|svg|woff2)$ {
           expires 30d;
           add_header Cache-Control "public, immutable";
       }
   }
   ```
4. Enable HTTPS with Certbot (`sudo certbot --nginx -d attend.yourinstitution.edu`). HTTPS is required for PWA Service Worker registration.

---

## 5. cPanel / Shared Hosting Deployment

1. Run `npm run build` locally.
2. Upload the contents of `dist/` to `public_html/`.
3. Create `.htaccess` inside `public_html/` for React Router SPA fallback:
   ```apache
   Options -MultiViews
   RewriteEngine On
   RewriteCond %{REQUEST_FILENAME} !-f
   RewriteRule ^ index.html [QSA,L]
   ```

---

## 6. Vercel Deployment

`vercel.json` is pre-configured with Vite build settings, SPA fallback rewrites for all 117 routes, and PWA service-worker headers.

1. Push/export this project to GitHub (or download it locally).
2. Either import the repository at [vercel.com/new](https://vercel.com/new) (Framework Preset: **Vite**, Build Command: `npm run build`, Output Directory: `dist`), or deploy from your terminal:
   ```bash
   npx vercel --prod
   ```
3. **Important for Google Sign-In:** Add your deployed domain (e.g., `smart-attend-ruddy.vercel.app`) in **Firebase Console → Authentication → Settings → Authorized domains** (`gen-lang-client-0503241119`), otherwise Google Sign-In throws `auth/unauthorized-domain`.
4. **Common Administrator Password:** Enable **Email/Password** under **Firebase Console → Authentication → Sign-in method**, then sign in once as Administrator with Google and set the common password in **Admin Profile → Set / Update Common Administrator Password** (`/change-password`). Administrators can then sign in at `/login/admin` with username `admin` and that password.

---

## 7. Post-Deployment Checklist
1. Sign in via `/login/admin` using the institutional administrator account.
2. Open **Admin -> Settings** (`/admin/settings`) to set your Institution Name, Timezone (`Asia/Kolkata`), Minimum Attendance %, Periods/Day, and optionally click **Load Demonstration Dataset** to test immediately.
3. Configure **Academic Management** (Departments, Classes, Sections, Subjects, Academic Years, Semesters) and **Period Configuration** (`/admin/periods`).
4. Bulk import students at `/admin/students/import` (Excel, CSV, Word `.docx`, PDF, or Paste).
5. Map faculty & students to their UIDs in **Admin -> User Management** (`/admin/users`).
