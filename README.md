# RoomSync 🏠

> **Pay Equally. Settle Fairly.**

A production-ready PWA for hostel students, PG residents, and flat-sharers to split expenses, manage tasks, and settle debts.

---

## 🚀 Quick Start

### 1. Clone & Install

```bash
cd roomsync
npm install
```

### 2. Set Up Supabase

1. Go to [supabase.com](https://supabase.com) and create a new project
2. In **SQL Editor**, run `supabase/migrations/001_initial_schema.sql` to set up the DB
3. In **Authentication > Providers**, enable **Google** (add your Client ID + Secret from Google Cloud Console)
4. In **Authentication > URL Configuration**, set:
   - Site URL: `https://your-app.vercel.app`
   - Redirect URLs: `https://your-app.vercel.app/auth/callback`

### 3. Configure Environment Variables

Update `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
NEXT_PUBLIC_APP_URL=https://your-app.vercel.app
```

### 4. Run Locally

```bash
npm run dev
```

Visit `http://localhost:3000`

---

## ☁️ Deploy to Vercel

```bash
npm install -g vercel
vercel
```

Add your environment variables in the Vercel dashboard under **Settings > Environment Variables**.

---

## 📋 Features

| Feature | Description |
|---|---|
| 🔐 Google Auth | One-click sign in via Supabase Auth |
| 🏠 Room Management | Create rooms, share 6-char codes, approve joins |
| 💸 Equal Split | Auto-split among all members |
| 📊 Usage Split | Consumption-based (egg-by-egg tracking) |
| ✓ Custom Split | Select specific members |
| 🤝 Settlement Engine | Minimize transactions algorithm |
| ✅ Task Management | Create, assign, track room chores |
| 🔔 Notifications | Real-time join requests, expense & task alerts |
| 📱 PWA | Installable, mobile-first, offline splash |

---

## 🗄️ Project Structure

```
src/
├── app/
│   ├── (pages)/        # Next.js App Router pages
│   ├── api/            # API routes
│   └── auth/           # Auth callback
├── components/
│   ├── expenses/       # Expense components
│   ├── tasks/          # Task components
│   ├── layout/         # BottomNav, TopBar, FAB
│   └── ui/             # Reusable UI components
├── contexts/           # AuthContext, RoomContext
├── hooks/              # Data fetching hooks
├── lib/
│   ├── supabase/       # Client, server, middleware
│   └── utils/          # Business logic engines
└── types/              # TypeScript interfaces
```

---

## 🛠️ Tech Stack

- **Framework**: Next.js 16 (Turbopack)
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4
- **Animations**: Framer Motion
- **Auth**: Supabase Auth (Google OAuth)
- **Database**: Supabase (PostgreSQL + RLS)
- **Deployment**: Vercel

---

## 📱 PWA Installation

On mobile, tap the browser menu → **Add to Home Screen** to install RoomSync as a native-like app.
