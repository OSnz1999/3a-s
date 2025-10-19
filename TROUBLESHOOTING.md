# Troubleshooting Guide

## Issue: Sign-in button does nothing

### Common Causes & Fixes

#### 1. Email Confirmation Enabled (Most Common)

**Problem:** Supabase requires email confirmation by default. When you sign up, you need to click a confirmation link in your email before you can sign in.

**Solution A - Disable Email Confirmation (for development):**

1. Go to Supabase Dashboard: https://supabase.com/dashboard/project/uoohdhlouqluezpzypdo
2. Click **Authentication** in the left sidebar
3. Click **Settings**
4. Scroll to **Email Auth** section
5. **Toggle OFF** "Enable email confirmations"
6. Click **Save**

**Solution B - Check your email:**
- Look for a confirmation email from Supabase
- Click the confirmation link
- Then try signing in again

---

#### 2. Profile Not Created

**Problem:** User signs up but profile isn't created, causing sign-in to hang.

**Solution:**

Run the fixes SQL:

1. Open `supabase-fixes.sql` in the project folder
2. Copy all contents
3. Go to Supabase Dashboard > **SQL Editor**
4. Paste and click **Run**

This will:
- Add trigger to auto-create profiles
- Allow fallback profile creation
- Fix RLS policies

---

#### 3. No User Account Exists

**Problem:** You're trying to sign in with an account that doesn't exist.

**Solution:**
- Click "Don't have an account? Sign up" on the auth page
- Create a new account first
- Then sign in

---

#### 4. Wrong Credentials

**Problem:** Email or password is incorrect.

**Solution:**
- Double-check your email and password
- Passwords are case-sensitive
- Check for typos

---

## Step-by-Step Fix Process

### 1. Run the Fix SQL

```sql
-- Copy and run this in Supabase SQL Editor
-- File: supabase-fixes.sql
```

### 2. Disable Email Confirmation

Go to: Supabase Dashboard > Authentication > Settings > Email Auth
Toggle OFF: "Enable email confirmations"

### 3. Clear Browser Data

```
1. Open DevTools (F12)
2. Go to Application tab
3. Click "Clear site data"
4. Refresh the page
```

### 4. Test Sign Up Flow

1. Go to auth page
2. Click "Sign up"
3. Enter:
   - Display Name: "Test User"
   - Email: "test@example.com"
   - Password: "password123"
   - Timezone: (auto-selected)
4. Click "Sign Up"
5. Check browser console for logs
6. Should see "Sign up successful!" in console
7. Should redirect to /today page

### 5. Test Sign In Flow

1. Sign out (if logged in)
2. Go to auth page
3. Enter same email/password used for sign up
4. Click "Sign In"
5. Check console for "Sign in successful!"
6. Should redirect to /today page

---

## Debugging Tools

### Check Browser Console

Open DevTools (F12) > Console tab

You should see logs like:
```
Attempting sign in...
Sign in successful!
```

If you see errors, they'll appear here.

### Check Network Tab

1. Open DevTools (F12) > Network tab
2. Try signing in
3. Look for requests to `supabase.co`
4. Check status codes:
   - ✅ 200 = Success
   - ❌ 401 = Unauthorized (wrong credentials)
   - ❌ 422 = Validation error
   - ❌ 500 = Server error

### Check Supabase Logs

1. Go to Supabase Dashboard
2. Click **Logs** in left sidebar
3. Check for errors during sign up/sign in

---

## Common Error Messages

### "Invalid login credentials"
- Wrong email or password
- User doesn't exist (need to sign up first)
- Email not confirmed (check your email or disable confirmation)

### "Email not confirmed"
- Check your email for confirmation link
- Or disable email confirmation in Supabase settings

### "User already registered"
- Account exists with this email
- Try signing in instead of signing up
- Or use a different email

### 401 Unauthorized on /profiles
- Profile doesn't exist
- RLS policy blocking access
- **Solution:** Run `supabase-fixes.sql`

---

## Reset Everything

If nothing works, here's how to start fresh:

### 1. Delete All Users

In Supabase Dashboard:
1. Go to **Authentication** > **Users**
2. Select all users
3. Delete them

### 2. Clear Browser Data

1. Open DevTools (F12)
2. Application > Clear site data
3. Refresh page

### 3. Run All SQL

Run these files in order in SQL Editor:
1. `supabase-schema.sql` (main schema)
2. `supabase-fixes.sql` (fixes)

### 4. Disable Email Confirmation

Authentication > Settings > Email Auth > Toggle OFF

### 5. Restart Dev Server

```bash
# Stop server (Ctrl+C)
npm run dev
```

### 6. Test Fresh Sign Up

Use a brand new email address you haven't tried before.

---

## Still Not Working?

### Check Your .env File

Should look like this:

```env
VITE_SUPABASE_URL=https://uoohdhlouqluezpzypdo.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**NOT** like this (wrong):
```env
VITE_SUPABASE_URL=https://supabase.com/dashboard/project/...
```

### Verify Database Schema

Run this in SQL Editor to check if tables exist:

```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public';
```

You should see:
- profiles
- days
- actions
- friendships
- public_day_mirror

### Check RLS Policies

```sql
SELECT tablename, policyname 
FROM pg_policies 
WHERE schemaname = 'public';
```

Should show policies for all tables.

---

## Contact & Support

If you're still stuck:
1. Check all console errors
2. Check Supabase logs
3. Verify database schema is correct
4. Make sure email confirmation is OFF
5. Try with a completely new email address
