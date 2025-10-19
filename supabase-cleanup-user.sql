-- ============================================================================
-- COMPLETE USER CLEANUP - Delete user completely from Supabase
-- ============================================================================
-- This removes the user from both auth.users and profiles tables
-- After this, you can sign up with the same email address again
-- ============================================================================

-- INSTRUCTIONS:
-- 1. Replace 'YOUR_EMAIL@EXAMPLE.COM' with the email you've been testing with
-- 2. Run this query
-- 3. User will be completely removed
-- 4. You can sign up again with the same email

-- Step 1: Check if user exists
SELECT 
  id,
  email,
  email_confirmed_at,
  created_at
FROM auth.users
WHERE email = 'joshua.hewetson@genia.co.nz';

-- Step 2: Delete the user (this will cascade delete the profile too)
-- Uncomment the DELETE line below after confirming the user exists above

-- DELETE FROM auth.users 
-- WHERE email = 'joshua.hewetson@genia.co.nz';

-- Step 3: Verify deletion
SELECT 
  'Users remaining with this email: ' || COUNT(*)::text as status
FROM auth.users
WHERE email = 'joshua.hewetson@genia.co.nz';

-- ============================================================================
-- ALTERNATIVE: Delete ALL test users at once
-- ============================================================================
-- Use this if you want to clear out all your test accounts

-- View all users first
SELECT id, email, email_confirmed_at, created_at
FROM auth.users
ORDER BY created_at DESC;

-- Then delete all users (CAREFUL - this deletes ALL users!)
-- Uncomment only if you want to start completely fresh:

-- DELETE FROM auth.users;

-- ============================================================================
-- AFTER CLEANUP:
-- 1. Wait 1-2 minutes (Supabase rate limit cooldown)
-- 2. Try signing up again with the same email
-- 3. You should receive the confirmation email this time
-- ============================================================================
