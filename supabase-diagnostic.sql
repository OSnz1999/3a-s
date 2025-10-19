-- ============================================================================
-- DIAGNOSTIC QUERIES - Check auth and profile status
-- ============================================================================
-- Run these to see what's happening with your users
-- ============================================================================

-- Query 1: Check all users and their confirmation status
SELECT 
  id,
  email,
  email_confirmed_at,
  CASE 
    WHEN email_confirmed_at IS NULL THEN '❌ NOT CONFIRMED'
    ELSE '✅ CONFIRMED'
  END as confirmation_status,
  created_at,
  raw_user_meta_data->>'display_name' as display_name_from_metadata
FROM auth.users
ORDER BY created_at DESC;

-- Query 2: Check which users have profiles
SELECT 
  u.id,
  u.email,
  u.email_confirmed_at IS NOT NULL as email_confirmed,
  p.id IS NOT NULL as has_profile,
  p.display_name,
  p.tz
FROM auth.users u
LEFT JOIN public.profiles p ON u.id = p.id
ORDER BY u.created_at DESC;

-- Query 3: Check if triggers exist
SELECT 
  trigger_name,
  event_object_table,
  action_statement
FROM information_schema.triggers
WHERE trigger_name IN ('on_auth_user_created', 'on_auth_user_confirmed')
ORDER BY trigger_name;

-- Query 4: Count users vs profiles
SELECT 
  (SELECT COUNT(*) FROM auth.users) as total_users,
  (SELECT COUNT(*) FROM auth.users WHERE email_confirmed_at IS NOT NULL) as confirmed_users,
  (SELECT COUNT(*) FROM public.profiles) as total_profiles,
  (SELECT COUNT(*) FROM auth.users u LEFT JOIN public.profiles p ON u.id = p.id WHERE p.id IS NULL) as users_without_profiles;

-- ============================================================================
-- INTERPRETATION:
-- 
-- If email_confirmed_at is NULL:
--   → User hasn't clicked the confirmation link yet
--   → They cannot sign in until they confirm
--
-- If has_profile is false (NULL):
--   → Profile wasn't created by trigger
--   → Need to run supabase-complete-fix.sql
--
-- If users_without_profiles > 0:
--   → Some users don't have profiles
--   → Run supabase-complete-fix.sql to fix
-- ============================================================================
