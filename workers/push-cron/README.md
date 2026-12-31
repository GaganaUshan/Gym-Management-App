# BODYFLOW Background Push Cron (Free Cloudflare Worker)

This tiny Cloudflare Worker runs every **15 minutes** on Cloudflare's free tier (\$0/month, no credit card required) and sends real **Web Push notifications** (Hourly Hydration, Eating Window Open/Pre-Close/Close, Breakfast/Lunch/Dinner, and Sleep Wind-Down) directly to Android & iOS PWAs — even when the phone is locked or the app is closed.

---

## 5-Minute One-Time Setup

### Step 1 — Generate VAPID Keys
Run once in your terminal:
```bash
npx web-push generate-vapid-keys
```
Keep the **Public Key** and **Private Key** handy.

### Step 2 — Add the Public Key to BODYFLOW Frontend
Add this line to `.env.local` in the project root:
```env
NEXT_PUBLIC_VAPID_PUBLIC_KEY=<your-vapid-public-key>
```
Then rebuild & deploy BODYFLOW to Firebase Hosting:
```bash
npm run build
firebase deploy --only hosting
```

### Step 3 — Get a Firebase Service Account JSON
1. Open [Firebase Console](https://console.firebase.google.com/) → **Project Settings** → **Service accounts**.
2. Click **Generate new private key** (downloads a JSON file — **never commit this file to Git**).
3. Note `project_id`, `client_email`, and `private_key`.

### Step 4 — Deploy the Cloudflare Worker (Free Tier)
```bash
cd workers/push-cron
npm install
npx wrangler login
```
Set your encrypted secrets (paste each value when prompted):
```bash
npx wrangler secret put FIREBASE_PROJECT_ID
npx wrangler secret put FIREBASE_CLIENT_EMAIL
npx wrangler secret put FIREBASE_PRIVATE_KEY
npx wrangler secret put VAPID_PUBLIC_KEY
npx wrangler secret put VAPID_PRIVATE_KEY
npx wrangler secret put VAPID_SUBJECT
```
*(For `VAPID_SUBJECT`, enter `mailto:your-email@example.com`.)*

Now deploy:
```bash
npx wrangler deploy
```

### Step 5 — Enable Background Push on Your Phone
1. Open your installed BODYFLOW PWA → **Profile & Settings**.
2. Tap **Enable Background Push** (you'll see `Background Push Active`).
3. Turn on **Hourly Hydration**, **Eating Window**, **Meal Times**, or **Sleep Wind-Down**, and tap **Save**.
4. Lock your phone — Cloudflare will now automatically wake up your phone on schedule every hour & at meal/sleep times!
