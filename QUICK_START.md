# 🚀 Quick Start Guide

Get your 3A app running in 5 minutes!

## Step 1: Set Up Supabase

1. Go to [supabase.com](https://supabase.com) and create a free account
2. Create a new project
3. Go to **SQL Editor** in the Supabase dashboard
4. Copy and paste **ALL** the SQL from `SUPABASE_SETUP.md` into the SQL editor
5. Run the SQL (click the "Run" button)

## Step 2: Configure Environment

1. In your Supabase project, go to **Settings** → **API**
2. Copy your **Project URL** and **anon/public key**
3. Create a `.env` file in the project root:

```env
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJxxxxx...
```

## Step 3: Install & Run

```bash
# Make sure you're in the project directory
cd C:\Users\OEM\CascadeProjects\3a-mvp

# Dependencies should already be installed, but if not:
npm install

# Start the development server
npm run dev
```

The app will open at `http://localhost:5173`

## Step 4: Create Your First Account

1. Click "Sign Up"
2. Enter:
   - Display Name (e.g., "John Doe")
   - Email
   - Password (min 6 characters)
   - Timezone (auto-detected, but you can change it)
3. Click "Sign Up"

## Step 5: Add Your First Actions

1. You'll land on `/today` page
2. Enter three actions for today (e.g., "Exercise", "Read for 30min", "Call mom")
3. Check off completed actions
4. Click **Check In** when ready to lock your day

## Step 6: Add Friends (Optional)

1. Go to **Profile** page
2. Search for friends by display name
3. Send friend requests
4. Friends need to accept your request
5. Once accepted, go to **Friends** page to see their checked-in days

## Troubleshooting

### Build fails with Tailwind error
Run:
```bash
npm install -D @tailwindcss/postcss
```

### "Invalid API key" error
- Check your `.env` file has the correct Supabase URL and anon key
- Restart the dev server after changing `.env`

### Can't sign up
- Make sure you ran ALL the SQL in `SUPABASE_SETUP.md`
- Check Supabase logs for errors (go to **Logs** in dashboard)

### Actions not saving
- Check browser console for errors
- Verify RLS policies are set up correctly in Supabase

## What's Next?

- Read `README_APP.md` for full documentation
- Check `SUPABASE_SETUP.md` for database schema details
- Customize the UI in `src/components/` and `src/pages/`
- Deploy to Vercel, Netlify, or your favorite hosting platform

## Need Help?

The complete schema, RLS policies, and architecture are documented in:
- `README_APP.md` — Application overview
- `SUPABASE_SETUP.md` — Database setup and schema

Happy tracking! 🎯
