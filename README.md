# Pursuit

**Live app:** https://pursuit-flax.vercel.app

A job application tracker and networking CRM. Track every job you apply to, the people you know at each company, and when to follow up.

Built with React, Vite, Tailwind CSS, and Supabase.

## Getting it running on your Mac

You only do steps 1 to 4 once.

### 1. Install Node.js

Download the LTS version from [nodejs.org](https://nodejs.org) and run the installer. To check it worked, open **Terminal** and run:

```
node -v
```

You should see a version number like `v22.x.x`.

### 2. Create your Supabase project

1. Sign up at [supabase.com](https://supabase.com) (the free plan is plenty).
2. Click **New project**, name it `pursuit`, set a database password (save it somewhere), and pick the US East region.
3. Wait a minute or two for it to finish setting up.

### 3. Create the database tables

1. In your Supabase project, open **SQL Editor** in the left sidebar.
2. Click **New query**.
3. Open `supabase/schema.sql` from this project, copy everything, paste it in, and click **Run**.
4. Open **Table Editor**. You should see `applications`, `contacts`, `application_contacts`, and `interactions`.

### 4. Connect the app to Supabase

1. In this project folder, duplicate `.env.example` and rename the copy to `.env`.
   (Files starting with a dot are hidden in Finder. Press **Cmd + Shift + .** to show them.)
2. In Supabase, go to **Project Settings > API Keys**. Copy the **publishable** key into `.env`.
3. Go to **Project Settings > Data API** and copy the **Project URL** into `.env`.

### 5. Start the app

In Terminal, go to the project folder and run:

```
npm install
npm run dev
```

Open the link it prints (usually http://localhost:5173). Create an account, confirm your email, and log in.

Next time you only need `npm run dev`.

## Email import setup (optional)

Pursuit can scan Gmail for application confirmations, interview invites, offers, and rejections. Pasting an email works without any setup. Scanning Gmail needs a free Google Cloud project:

1. Go to [console.cloud.google.com](https://console.cloud.google.com), create a project called `Pursuit`.
2. **APIs & Services > Library**: search for **Gmail API** and click **Enable**.
3. **APIs & Services > OAuth consent screen** (also called Google Auth Platform):
   - App name `Pursuit`, your email as support and developer contact.
   - Audience: **External**. Leave it in **Testing**.
   - Data access / scopes: add `https://www.googleapis.com/auth/gmail.readonly`.
   - Test users: add every Gmail address that should be able to scan (yours first). Up to 100.
4. **APIs & Services > Credentials > Create credentials > OAuth client ID**:
   - Type: **Web application**.
   - Authorized JavaScript origins: `http://localhost:5173` and your Vercel URL (for example `https://pursuit-flax.vercel.app`). No redirect URIs needed.
5. Copy the **Client ID** into `.env` as `VITE_GOOGLE_CLIENT_ID`, and add the same variable in Vercel (Settings > Environment Variables), then redeploy.

**Why only testers?** Reading Gmail is a "restricted" permission. Public apps need Google's paid security review. In Testing mode, only the accounts you list can use it, which is perfect for a portfolio project.

**Privacy:** Email is read in the browser with a short-lived token that's never saved. Supabase only stores the ids of emails you've reviewed (so they don't reappear), plus the subject line in the job's notes when you import it.

## How the code is organized

```
src/
  main.jsx               Starts React
  App.jsx                The map of URLs to pages
  index.css              Colors and fonts (design tokens)
  lib/supabase.js        Connection to the database
  context/AuthContext.jsx  Who is logged in, shared with every page
  components/            Pieces used on many pages (layout, empty states)
  pages/                 One file per screen
supabase/
  schema.sql             The database tables and security rules
```

## How data stays private

Every table uses Supabase **Row Level Security**. Each row stores the `user_id` of the person who created it, and the database itself refuses to show or change rows that belong to anyone else. Even if someone found the publishable key, they could only ever see their own data.

## Roadmap

- [x] Step 1: Project setup, login, database, app layout
- [x] Step 2: Applications kanban board (add, edit, drag between stages) and visual refresh
- [x] Step 3: Contacts CRM, touchpoint log, and linking contacts to applications
- [x] Step 4: Today view with an Up next list, weekly goal, and pipeline
- [x] Step 5: Deploy to Vercel (vercel.json sends every page to the app so refreshes work)
- [x] Step 6: Coach (follow-up timing, stage tips, resume tailoring helper, message starters, Guide page)
- [x] Step 7: Import applications from email (Gmail scan + paste, with review)
- [ ] Step 8: Add to madisonhueston.com with a case study
