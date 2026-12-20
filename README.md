# Mount Olivet Methodist Academy — Online Voting System
## Pass Key Edition (installable PWA)

Students are **not** registered in the system. The admin generates **numeric pass keys**,
prints them as slips, and hands one to each student. A student opens the site (or the
installed app), types the number on the slip, votes — and that pass key is dead forever.

Built with **Next.js 14 · TypeScript · Tailwind · Neon Postgres · Vercel (serverless) · Vercel Blob**.
Deploy it as its own, separate project and its own, separate database.

---

## 1. How it works

| Who | What they do |
|---|---|
| **Admin** | Logs in → **Pass Keys** → generates e.g. 200 keys (optionally labelled "Form 1A") → **Print Slips** → cuts and hands them out. |
| **Student** | Opens the site/app → **Vote with Pass Key** → types the number → picks candidates → reviews → submits. |
| **System** | Marks the key used in the same atomic database statement that saves the ballot. A key can never vote twice. |

### Why this is safe

- **One key = one ballot, guaranteed.** Claiming the key and saving the ballot happen in a *single*
  SQL statement. If the same key is submitted several times at once, exactly one request wins
  (tested with 8 simultaneous submissions).
- **Ballots are anonymous.** The `votes` table has no pass key, no timestamp and a random UUID id.
  Nobody — including the admin — can tell which key cast which vote.
- **Brute-force protection.** Failed voter logins are counted per IP (25 per 10 minutes) and admin
  logins (8 per 15 minutes); beyond that the IP is blocked for the rest of the window. Keys are
  generated with a cryptographically secure random generator, never start with 0, and are
  6, 8 (recommended) or 10 digits.
- **Admin sessions** and **voter sessions** use separate signed, `httpOnly` JWT cookies. Voter
  sessions last 2 hours.
- Passwords are bcrypt-hashed. All SQL uses bound parameters.

---

## 2. Deploy (new, separate system) — follow in this order

### 2.1 Neon (database)
1. Create a **new** Neon project (don't reuse an old election's database).
2. On the project page click **Connect** and copy the connection string. It must start with
   `postgresql://` and end with `?sslmode=require`.

You do **not** need to run any SQL by hand — the setup link in step 2.4 creates the tables for you.
(`database/schema.sql` is included only as a reference; running it manually is optional and harmless.)

### 2.2 GitHub
1. Unzip this package. Open the folder: `package.json`, `app`, `src` and `database` must be
   **directly inside** (not inside another folder).
2. Create a new GitHub repository and upload the folder's **contents** so `package.json` is at the
   **top level** of the repo. Never upload `node_modules` or `.next`.
3. This project has 98 files, just under GitHub's 100-files-per-upload limit, so dragging the folder's
   contents into the web uploader works. If the uploader ever complains, upload in two batches, use
   **GitHub Desktop**, or run inside the folder:
   ```
   git init
   git add .
   git commit -m "MOMA voting system"
   git branch -M main
   git remote add origin https://github.com/YOUR-USER/YOUR-REPO.git
   git push -u origin main
   ```
4. Check the repo: `middleware.ts` and `package.json` at the top, plus folders named
   `(protected)` (with the brackets) under `app/admin` and `app/student`.

### 2.3 Vercel
1. **Add New → Project**, import the repo, but **do not press Deploy yet**.
2. Open **Environment Variables** and add all four **before** the first deploy:

   | Name | Value |
   |---|---|
   | `DATABASE_URL` | the Neon connection string from 2.1 |
   | `ADMIN_JWT_SECRET` | any long random text (40+ characters) |
   | `STUDENT_JWT_SECRET` | a *different* long random text |
   | `SETUP_SECRET` | something simple — **letters and numbers only**, e.g. `Moma2026Setup` |

3. Press **Deploy** and wait until it says *Ready*.
4. **Storage → Create → Blob → choose *Public*.** Connect it to this project for **all environments**
   (Production, Preview, Development), leave the variable prefix as the default, then go to
   **Deployments → ⋯ → Redeploy**. (New variables only reach a *new* deployment.)
   The Blob store is only for candidate photos.

### 2.4 First-time setup (do not skip)
Open this once in your browser, with your own `SETUP_SECRET`:

`https://YOUR-SITE.vercel.app/api/setup?key=Moma2026Setup`

It creates the database tables and the admin account, and replies with
**admin / admin123**. Log in at `/admin/login` and change the password under **Settings**.

### 2.5 Fixing "Invalid username or password"
| Situation | Fix |
|---|---|
| You never opened the setup link | Open it (step 2.4). |
| You forgot the admin password, or changed it | Open the setup link with `&reset=1` on the end → admin/admin123 again (also clears any login lock-out). |
| Setup link says *Unauthorized* | The `key=` doesn't match `SETUP_SECRET`. Fix the variable, then **Redeploy**. |
| Setup link shows *Could not set up the database* | `DATABASE_URL` is wrong. Paste the full Neon string again, then **Redeploy**. |
| Locked after repeated wrong passwords | Wait 15 minutes, or use the `&reset=1` link. |

### 2.6 Run the election
1. **Positions** → add each post. **Candidates** → add candidates (photo + manifesto).
   A position with exactly **one** candidate automatically becomes a **YES / NO** vote: the candidate
   is **elected only with MORE THAN 50% YES votes** (exactly 50% or less = not elected).
2. **Pass Keys** → choose how many, digits, and an optional batch label → **Generate**.
3. **Print Slips** (or **Export CSV**) and distribute. Use batch labels (class, house, polling desk)
   to track who received which slips.
4. Watch **Live Results**; print the **Final Report** when done. In the print window choose
   **Save as PDF**, paper **A4**, and untick **Headers and footers** for a clean page
   (that date/web-address line is added by the browser, not by this app).

Admin tips: the **Pass Keys** table filters by status/batch and searches by number. Unused keys can be
deleted (single, whole batch, or all); **used keys can never be deleted individually**.
**Settings → Reset Election Data** clears all votes and makes every key usable again.

---

## 3. Turn it into a phone app with PWABuilder

The site is already a complete PWA: web app manifest (`/manifest.webmanifest`), service worker
(`/sw.js`), 192/512 and **maskable** icons, offline page, theme colour and app shortcuts.

1. Deploy first and confirm `https://YOUR-DOMAIN/manifest.webmanifest` opens in a browser.
2. Go to **https://www.pwabuilder.com**, paste your site URL, press **Start**. The manifest and
   service-worker checks should be green.
3. **Package for stores** → pick a platform:
   - **Android** (APK/AAB): enter a Package ID such as `com.mountolivet.vote`; download the zip.
     It contains the signed app, a **`signing.keystore`** (⚠ keep it safe — you need it for every
     future update) and **`assetlinks.json`**.
   - **Windows / iOS**: also offered (iOS needs a Mac with Xcode and an Apple developer account).
4. **Remove the browser address bar in the Android app:** create the folder
   `public/.well-known/` in this project, put the `assetlinks.json` from PWABuilder inside it,
   commit and redeploy. Confirm `https://YOUR-DOMAIN/.well-known/assetlinks.json` opens.
5. To give the APK to students directly, share the file and have them allow "install unknown apps".
   For the Play Store you need a Google developer account.

The app is simply your website in a wrapper, so **every update you push to GitHub goes live in the
app instantly** — no need to rebuild the APK. (Rebuild only if you change the app name, icons
or domain.)

> Installing straight from the browser also works: Android Chrome → menu → *Install app*; there is
> an **Install App** button on the home page when the browser allows it. On iPhone use
> Safari → Share → *Add to Home Screen*.

What the service worker does (and doesn't): it caches only static files (logo, icons, build assets)
and shows a friendly page when offline. It **never** caches pages or API calls, so ballots, results
and logins are always live.

---

## 4. Local development

```bash
npm install
cp .env.example .env.local   # fill in real values
npm run dev                  # http://localhost:3000
```
The service worker only registers in production builds. Photo upload needs a real
`BLOB_READ_WRITE_TOKEN` (`vercel env pull .env.local` after attaching Blob).

---

## 5. Project map

```
app/
  page.tsx                         Home
  results/                         Public live results
  offline/                         Offline fallback page (PWA)
  manifest.ts                      Web app manifest
  student/login/                   Pass key entry
  student/(protected)/vote, result Ballot + thank-you (needs a valid pass key session)
  admin/login/
  admin/(protected)/               dashboard, passkeys (+ print), candidates, positions,
                                   results, final-results, settings
  api/admin/*   api/student/*      REST endpoints (serverless functions)
  api/setup/                       One-time admin creation
src/lib/                           db, auth, passkeys, rateLimit, results, config
src/components/                    UI components (lucide-react icons)
database/schema.sql                Neon schema (run once)
public/sw.js                       Service worker
public/icon-*.png                  PWA icons (192, 512, maskable)
middleware.ts                      Protects /admin/* and /student/*
```

School name, tagline, pass key lengths, batch size limit and rate-limit numbers are all in
`src/lib/config.ts`.

---

## 6. The spoken "Thank you" message

After voting, the app plays a short chime and then **speaks**, using the phone's built-in
text-to-speech: *"Thank you for participating in the Mount Olivet Methodist Academy elections.
Your vote has been securely recorded."* The wording lives in `src/lib/config.ts`
(`SCHOOL_NAME`) and `app/student/(protected)/result/page.tsx`. If a browser blocks autoplay, tapping
the screen once plays it.
