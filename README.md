# StudioOS

Simple bills, payments, money due and expenses for small photo studios.
Works on mobile and computer. One installation can serve many studios. Each studio sees only its own data.

## What it does

| Problem in the studio | What StudioOS gives |
|---|---|
| Advance and balance written in a notebook, money forgotten | Every bill keeps total, paid and balance. Customers can pay in parts. |
| "Is my photo ready?" calls | Work status (Work going on, Ready, Given) plus a one-tap WhatsApp "it is ready" message |
| No idea how much came in today | Home screen: today's sales, cash vs UPI, expenses, cash in drawer |
| Expenses not written anywhere | Expenses screen with simple types (Paper & Ink, Frames, Rent, Tea, Staff advance…) |
| Owner not sure what staff did | Separate login for each staff member, staff see only their shop, cannot delete anything, and a full "Who did what" list |
| Customers who still owe money | "Money Due" list, oldest first, with a WhatsApp reminder button |
| Records kept in Excel | Download bills, payments and expenses as Excel/CSV files |
| Two or more shops | Shop-wise and combined view for the owner |

Not included (possible paid add-ons later): inventory, charts, automatic WhatsApp, GST, event bookings, printer receipts.

## Screens

- **Home:** today's numbers and quick buttons
- **New Bill:** mobile number (old customers fill in by themselves), tap items from the price list, Full / Part / Nothing paid, Cash / UPI
- **Bills:** search by name, mobile or bill number; filter by status
- **Bill page:** take a payment, change status, WhatsApp bill / ready / reminder; owner can cancel or remove a wrong payment
- **Money Due:** everyone who still has to pay
- **Expenses**
- **Report** (owner): today, yesterday, week, month, last month or custom dates; staff table; day by day; Excel download
- **Who did what** (owner)
- **Settings** (owner): price list, staff logins, shops, studio details, password

## Setup (first time, about 20 minutes)

### 1. Supabase

1. Create a free project at https://supabase.com (region: **Mumbai**).
2. Open **SQL Editor → New query**, paste all of [`supabase/schema.sql`](supabase/schema.sql) and press **Run**.
3. Open **Authentication → Sign In / Providers → Email** and turn **off** "Confirm email". Also turn off **"Allow new users to sign up"** (only you create accounts).
4. Open **Project Settings → API Keys** and copy the URL, the publishable key and the secret key.

### 2. Run on your computer

```bash
cp .env.example .env.local     # then fill in the values
npm install
npm run dev                    # open http://localhost:3000/setup
```

`SETUP_SECRET` must be at least 12 characters long.

### 3. Add a studio

Open `/setup`, enter the setup password, studio name, shop names (one per line) and the owner's username and password.
A starter price list is added. The owner can change it in **Settings → Price list**.

The owner then logs in and adds staff in **Settings → Staff**.

### 4. Put it online (Vercel, free)

1. Push this folder to a GitHub repository.
2. On https://vercel.com, choose **Add New → Project**, pick the repo and add the same 5 environment variables.
3. Deploy. Give the studio the link. On the phone, open it in Chrome, then **⋮ → Add to Home screen**, so it opens like an app.

For a new studio later: open `https://your-site/setup` and create it. No new installation is needed.

## Safety notes

- All money rules (bill numbers, balance, who can cancel or delete) are checked **inside the database**, not only on the screen.
- Staff can only see and write their own shop. Only the owner can cancel bills, remove payments, delete expenses, see reports and change settings.
- Keep `SUPABASE_SECRET_KEY` and `SETUP_SECRET` private. Never put them in code or screenshots.
- Free Supabase projects pause after 7 days with no use. A studio that uses it every day will not hit this. Also download the Excel files monthly as a simple backup.

## Tech

Next.js 16 (App Router, server actions) · Supabase (Postgres, Auth, row level security) · Tailwind CSS 4.
