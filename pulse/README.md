# ⚡ Pulse — Setup Guide

> Anonymous professional dating. No photos. No pretense. Just words.

## Project Structure

```
pulse/
├── index.html        ← Landing page
├── onboarding.html   ← Sign up + profile creation (4 steps)
├── discover.html     ← Browse & connect with profiles
├── matches.html      ← Your mutual connections
├── chat.html         ← Anonymous realtime chat
├── profile.html      ← Edit your profile
├── css/pulse.css     ← Full design system
├── js/
│   ├── config.js          ← ⚠️  Put your Supabase keys here
│   ├── supabase-client.js ← Data layer
│   ├── onboarding.js      ← Onboarding wizard
│   ├── discover.js        ← Swipe/compatibility logic
│   ├── matches.js         ← Matches list
│   ├── chat.js            ← Realtime chat
│   └── profile.js         ← Profile editor
└── sql/schema.sql    ← Run this in Supabase SQL Editor
```

---

## 🚀 Quick Setup (5 minutes)

### Step 1 — Create a Supabase Project
1. Go to [supabase.com](https://supabase.com) → New Project
2. Choose a region close to your users (e.g. `ap-south-1` for India)
3. Wait ~2 minutes for the project to spin up

### Step 2 — Run the Database Schema
1. In Supabase Dashboard → **SQL Editor**
2. Open `sql/schema.sql` from this project
3. Paste it in and click **Run**

### Step 3 — Enable Realtime
1. Supabase Dashboard → **Database → Replication**
2. Find the `messages` table → toggle **Realtime ON**

### Step 4 — Configure Your Keys
Open `js/config.js` and replace:
```js
const SUPABASE_URL      = 'https://YOUR_PROJECT_ID.supabase.co';
const SUPABASE_ANON_KEY = 'YOUR_ANON_KEY_HERE';
```
Find these values in: **Dashboard → Settings → API**

### Step 5 — Configure Auth Redirect
1. Supabase Dashboard → **Authentication → URL Configuration**
2. Set **Site URL** to the location where you'll open the app.
   - For local file: `file:///C:/Users/YourName/.../pulse/`
   - For hosted: `https://yourdomain.com/pulse/`
3. Add to **Redirect URLs**: `[SiteURL]onboarding.html`

### Step 6 — Open the App
Open `index.html` in your browser (or serve it with VS Code Live Server).

---

## User Journey

```
index.html         ← Hero, "Find Your Match" CTA
    ↓
onboarding.html    ← Enter email → Magic link email
    ↓ (click link in email)
onboarding.html    ← Step 1: Codename, Industry, Role, Experience
                   ← Step 2: Interests (up to 8)
                   ← Step 3: About me + Looking for
                   ← Step 4: Preferred industries
    ↓
discover.html      ← Browse profiles, Pass ✕ or Connect ⚡
    ↓ (mutual match)
matches.html       ← See all your Pulses
    ↓
chat.html          ← Anonymous realtime conversation
```

---

## Privacy Design Decisions

| Feature | Decision |
|---------|---------|
| Photos | ❌ No upload, no storage bucket configured |
| Real name | ❌ Never stored or shown — codenames only |
| Phone/email in chat | ❌ No contact field exists in the UI |
| Contact sharing | ✅ Users CAN write their number in a message — Pulse won't stop them, but also won't enable it |
| Authentication email | ✅ Used only for magic link login, never surfaced in app |

---

## Matching Algorithm

**Compatibility Score (0–100%)**
- **+10 pts** per shared interest (max 50)
- **+15 pts** if same industry
- **+10 pts** if experience level within 1 band
- **+15 pts** if match is in your target industries

Profiles are sorted by score before being shown in Discover.

---

## Tech Stack

- **Frontend**: Vanilla HTML + CSS + JS (no framework, no build step)
- **Backend**: [Supabase](https://supabase.com)
  - Auth: Magic Link (email OTP)
  - Database: Postgres with RLS
  - Realtime: WebSocket subscriptions on `messages` table
- **Design**: Custom CSS design system (navy/violet/rose palette)
