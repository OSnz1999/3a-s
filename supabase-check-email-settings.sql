-- ============================================================================
-- CHECK EMAIL AND AUTH SETTINGS
-- ============================================================================
-- This helps diagnose email confirmation issues
-- ============================================================================

-- Query 1: Check all users and their email confirmation status
SELECT 
  email,
  email_confirmed_at,
  CASE 
    WHEN email_confirmed_at IS NULL THEN '❌ AWAITING CONFIRMATION'
    ELSE '✅ CONFIRMED'
  END as status,
  confirmation_sent_at,
  created_at,
  EXTRACT(EPOCH FROM (NOW() - created_at))/60 as minutes_since_signup
FROM auth.users
ORDER BY created_at DESC;

-- Query 2: Check for duplicate email attempts
SELECT 
  email,
  COUNT(*) as signup_attempts,
  MIN(created_at) as first_attempt,
  MAX(created_at) as last_attempt
FROM auth.users
GROUP BY email
HAVING COUNT(*) > 1;

-- Query 3: Recent authentication events
-- Note: This table might not exist depending on your Supabase setup
-- If you get an error, this is normal - just means audit logging isn't enabled

SELECT 
  created_at,
  ip_address,
  user_id,
  payload->>'action' as action,
  payload->>'error' as error
FROM auth.audit_log_entries
WHERE created_at > NOW() - INTERVAL '1 hour'
ORDER BY created_at DESC
LIMIT 20;

-- Query 4: Check if there are any users stuck in limbo
SELECT 
  id,
  email,
  email_confirmed_at,
  confirmation_sent_at,
  created_at,
  CASE
    WHEN email_confirmed_at IS NULL AND confirmation_sent_at IS NULL 
      THEN '⚠️ NO EMAIL SENT'
    WHEN email_confirmed_at IS NULL AND confirmation_sent_at IS NOT NULL 
      THEN '📧 EMAIL SENT, NOT CONFIRMED'
    ELSE '✅ CONFIRMED'
  END as email_status
FROM auth.users
ORDER BY created_at DESC;

-- ============================================================================
-- INTERPRETATION:
-- 
-- If signup_attempts > 1:
--   → You've tried signing up multiple times with same email
--   → Delete the user and try again after waiting 2 minutes
--
-- If confirmation_sent_at IS NULL:
--   → Email was never sent
--   → Could be rate limited or email settings issue
--
-- If minutes_since_signup > 60:
--   → User has been waiting over an hour
--   → Delete and try again
-- ============================================================================
