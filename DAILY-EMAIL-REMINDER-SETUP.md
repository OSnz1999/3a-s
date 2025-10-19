# 📧 Daily Email Reminder Setup

Supabase **does** have email reminder functionality! You can set it up using **Supabase Edge Functions** + **Supabase Cron Jobs**.

---

## 🎯 **What We Want**

Send users a reminder email at **10 AM daily** if they haven't set their 3 A's for the day.

---

## 🚀 **Implementation Steps**

### **Step 1: Create Edge Function**

```bash
# In your terminal
cd C:\Users\OEM\CascadeProjects\3a-mvp
supabase functions new daily-reminder
```

This creates: `supabase/functions/daily-reminder/index.ts`

### **Step 2: Write the Edge Function**

Create `supabase/functions/daily-reminder/index.ts`:

```typescript
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

serve(async (req) => {
  try {
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

    // Get today's date in YYYY-MM-DD format
    const today = new Date().toISOString().split('T')[0]

    // Find users who haven't created a day record for today
    const { data: usersWithoutDay, error: userError } = await supabase
      .from('profiles')
      .select('id, display_name, email, tz')
      .not('id', 'in', `(
        SELECT user_id FROM days WHERE local_date = '${today}'
      )`)

    if (userError) throw userError

    // Send reminder emails
    for (const user of usersWithoutDay || []) {
      // Check if it's 10 AM in their timezone
      const userTime = new Date().toLocaleString('en-US', { 
        timeZone: user.tz,
        hour: 'numeric', 
        hour12: false 
      })
      const currentHour = parseInt(userTime)

      if (currentHour === 10) {
        // Send email via Supabase Auth
        const { error: emailError } = await supabase.auth.admin.sendRawEmail({
          to: user.email,
          subject: '⏰ Time to set your 3 A\'s!',
          html: `
            <h2>Hi ${user.display_name}! 👋</h2>
            <p>You haven't set your 3 actions for today yet.</p>
            <p>Take 2 minutes right now to plan your day:</p>
            <a href="${SUPABASE_URL}/today" 
               style="display: inline-block; background: #4F46E5; color: white; padding: 12px 24px; 
                      text-decoration: none; border-radius: 8px; margin: 16px 0;">
              Set My 3 A's
            </a>
            <p style="color: #666; font-size: 14px;">
              Remember: Just 3 actions. That's it. Keep it simple.
            </p>
          `
        })

        if (emailError) {
          console.error(`Failed to send email to ${user.email}:`, emailError)
        } else {
          console.log(`✅ Sent reminder to ${user.email}`)
        }
      }
    }

    return new Response(
      JSON.stringify({ 
        success: true,
        message: `Checked ${usersWithoutDay?.length || 0} users` 
      }),
      { headers: { 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }
})
```

### **Step 3: Deploy the Edge Function**

```bash
supabase functions deploy daily-reminder
```

### **Step 4: Set Up Cron Job**

In Supabase Dashboard:

1. Go to **Database** → **Cron Jobs** (pg_cron extension)
2. Click **Create New Cron Job**
3. Configure:

```sql
-- Run every hour (checks timezone for each user)
SELECT cron.schedule(
  'daily-reminder-check',
  '0 * * * *',  -- Every hour
  $$
  SELECT net.http_post(
    url:='https://your-project.supabase.co/functions/v1/daily-reminder',
    headers:='{"Content-Type": "application/json", "Authorization": "Bearer YOUR_ANON_KEY"}'::jsonb,
    body:='{}'::jsonb
  ) as request_id;
  $$
);
```

**OR** use Supabase's built-in cron:

```sql
-- In Supabase SQL Editor
CREATE EXTENSION IF NOT EXISTS pg_cron;

SELECT cron.schedule(
  'daily-reminder-10am',
  '0 10 * * *',  -- 10 AM every day (UTC)
  $$
  SELECT net.http_post(
    url:='https://uoohdhlouqluezpzypdo.supabase.co/functions/v1/daily-reminder',
    headers:='{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."}'::jsonb
  );
  $$
);
```

---

## ⚙️ **Alternative: Simpler Approach (No Edge Functions)**

If you don't want to use Edge Functions, use **SendGrid**, **Resend**, or **Mailgun**:

### **Option A: Use Resend (Recommended)**

1. Sign up at https://resend.com (free tier: 100 emails/day)
2. Get API key
3. Create a simple cron job server (Railway, Render, or Vercel Cron)

```javascript
// vercel-cron.js
export default async function handler(req, res) {
  const Resend = require('resend');
  const resend = new Resend(process.env.RESEND_API_KEY);

  // Query Supabase for users without today's actions
  // Send emails via Resend
  
  res.json({ success: true });
}
```

### **Option B: Use Supabase Scheduled Functions**

In Supabase Dashboard → **Edge Functions** → Enable **Scheduled Invocations**

Set schedule: `0 10 * * *` (10 AM daily)

---

## 📋 **Email Template Best Practices**

```html
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
              padding: 40px; text-align: center; border-radius: 12px 12px 0 0;">
    <h1 style="color: white; margin: 0;">⏰ Time to Set Your 3 A's</h1>
  </div>
  
  <div style="background: white; padding: 40px; border-radius: 0 0 12px 12px;">
    <p style="font-size: 18px; color: #333;">Hi {{ display_name }}! 👋</p>
    
    <p style="color: #666; line-height: 1.6;">
      You haven't set your 3 actions for today yet.
    </p>
    
    <p style="color: #666; line-height: 1.6;">
      Take 2 minutes right now to plan your day:
    </p>
    
    <a href="{{ app_url }}/today" 
       style="display: inline-block; background: #4F46E5; color: white; 
              padding: 16px 32px; text-decoration: none; border-radius: 8px; 
              margin: 24px 0; font-weight: bold;">
      Set My 3 A's →
    </a>
    
    <p style="color: #999; font-size: 14px; margin-top: 32px;">
      Remember: Just 3 actions. That's it. Keep it simple. ✨
    </p>
    
    <p style="color: #999; font-size: 12px; margin-top: 24px; border-top: 1px solid #eee; padding-top: 16px;">
      Don't want these reminders? 
      <a href="{{ app_url }}/settings" style="color: #4F46E5;">Update your settings</a>
    </p>
  </div>
</div>
```

---

## 🎯 **Smart Features to Add**

1. **Timezone-Aware**: Check user's timezone, send at their 10 AM
2. **Weekend Skip**: Don't send on Saturdays/Sundays (optional)
3. **Already Checked In**: Don't send if they already set actions
4. **Unsubscribe**: Let users opt out in profile settings
5. **Snooze**: Let users snooze for 1 hour

---

## 🔧 **Add Unsubscribe Option**

### **1. Add column to profiles:**

```sql
ALTER TABLE profiles
ADD COLUMN email_reminders BOOLEAN DEFAULT TRUE;
```

### **2. Update Edge Function:**

```typescript
// Only send to users with email_reminders = true
const { data: usersWithoutDay } = await supabase
  .from('profiles')
  .select('id, display_name, email, tz')
  .eq('email_reminders', true)  // ← Add this
  .not('id', 'in', `(...)`)
```

### **3. Add toggle in Profile page:**

```jsx
<div>
  <label className="flex items-center gap-2">
    <input
      type="checkbox"
      checked={emailReminders}
      onChange={(e) => updateProfile({ email_reminders: e.target.checked })}
    />
    <span>Send me daily reminders at 10 AM</span>
  </label>
</div>
```

---

## ✅ **Summary**

**Easiest Setup:**
1. Use Supabase Edge Functions
2. Set up pg_cron to call function hourly
3. Function checks each user's timezone
4. Sends email if it's 10 AM in their timezone

**Production-Ready:**
- Use Resend or SendGrid for emails
- Add unsubscribe option
- Track email opens/clicks
- A/B test subject lines

---

**Want me to implement the full Edge Function code for you?** Let me know! 🚀
