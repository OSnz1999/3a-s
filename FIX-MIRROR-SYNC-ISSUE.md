# 🔧 Fix: Mirror Not Updating When Toggling Completion

## 🔍 The Problem

**Symptoms:**
- Analytics show correct score (e.g., 67%)
- Friends page shows old data (e.g., 3/3 completed)
- Even after refreshing, friends see stale data

**Root Cause:**
The `public_day_mirror` table has a **SELECT policy** but **no UPDATE policy**. When you toggle completion after check-in, the app tries to update the mirror, but RLS blocks it.

---

## ✅ The Fix

### **Step 1: Run This SQL**

Open Supabase SQL Editor and run:

```sql
-- Add UPDATE policy to public_day_mirror
CREATE POLICY "Users can update own mirror entries"
  ON public_day_mirror FOR UPDATE
  USING (auth.uid() = user_id);
```

**This allows users to update their own mirror entries.**

---

### **Step 2: Verify the Fix**

Check that the policy was created:

```sql
SELECT policyname, cmd
FROM pg_policies
WHERE tablename = 'public_day_mirror';
```

**Expected output:**
```
Authenticated users can view public days    | SELECT
Users can update own mirror entries         | UPDATE
```

---

### **Step 3: Test It**

1. **Refresh your browser** (both accounts)
2. **Toggle a task** on Today page (check or uncheck)
3. **Check browser console** - should NOT see any errors
4. **Switch to friend's account**
5. **Click "Refresh Now"** on Friends page
6. **Should see updated score!** ✅

---

## 🐛 How to Diagnose

### **Before the Fix:**

When you toggle completion, check browser console (F12):
```
Failed to update public_day_mirror: {
  code: "42501",
  message: "new row violates row-level security policy"
}
```

You'll also see an alert:
```
⚠️ Warning: Your friends may not see your updated 
score immediately. Please refresh the page.
```

### **After the Fix:**

Toggle completion:
- ✅ No errors in console
- ✅ No warning alert
- ✅ Mirror updates successfully
- ✅ Friends see updated data within 30 seconds

---

## 📊 What Updates When

### **Before Check-In (Draft State):**
```
Toggle completion → actions table only
(Mirror doesn't exist yet)
```

### **Check-In:**
```
Click "Check In" → 
  ✅ actions validated
  ✅ days updated (score, completed_count)
  ✅ mirror created (via RPC)
```

### **After Check-In:**
```
Toggle completion →
  ✅ actions updated
  ✅ days updated
  ✅ mirror updated ← THIS WAS FAILING
```

---

## 🔍 Technical Details

### **The Mirror Table:**

```sql
CREATE TABLE public_day_mirror (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL,
  score INTEGER,
  completed_count INTEGER,
  -- ... other fields
);
```

### **Old RLS Policies (WRONG):**
```sql
-- Only had SELECT policy
CREATE POLICY "view_policy" 
  ON public_day_mirror FOR SELECT
  USING (auth.role() = 'authenticated');

-- Missing UPDATE policy! ❌
```

### **New RLS Policies (CORRECT):**
```sql
-- SELECT policy (unchanged)
CREATE POLICY "view_policy" 
  ON public_day_mirror FOR SELECT
  USING (auth.role() = 'authenticated');

-- UPDATE policy (NEW) ✅
CREATE POLICY "update_policy" 
  ON public_day_mirror FOR UPDATE
  USING (auth.uid() = user_id);
```

---

## 🔄 Data Flow

### **Your Account (Today Page):**
```
You toggle task →
  1. Update actions table ✅
  2. Calculate new score
  3. Update days table ✅
  4. Update public_day_mirror ← needs UPDATE policy!
```

### **Friend's Account (Friends Page):**
```
Friends page loads →
  1. Query friendships table
  2. Get friend IDs
  3. Query public_day_mirror ← reads your mirror entry
  4. Show cards with scores
```

### **Friend's Account (Analytics Modal):**
```
Click friend card →
  1. Open modal
  2. Query days table directly ← why this is correct
  3. Show analytics
```

---

## 🎯 Why Analytics Were Correct

The **Analytics component** reads from the `days` table:
```javascript
// Analytics.jsx
const { data: days } = await supabase
  .from('days')  // ← Direct source of truth
  .select('*')
  .eq('user_id', userId);
```

The **Friends feed** reads from the `public_day_mirror`:
```javascript
// Friends.jsx  
const { data: feedData } = await supabase
  .from('public_day_mirror')  // ← Can get stale
  .select('*');
```

**Solution:** Make sure mirror stays in sync by allowing updates!

---

## ✅ Verification Checklist

After running the SQL fix:

- [ ] Run SQL to create UPDATE policy
- [ ] Verify policy exists with SELECT query
- [ ] Refresh both browser tabs
- [ ] Toggle a task on Today page
- [ ] Check console - no errors
- [ ] No alert warning appears
- [ ] Switch to friend's account
- [ ] Click "Refresh Now" on Friends page
- [ ] Friend's card shows updated score ✅
- [ ] Click friend's card to open analytics
- [ ] Analytics match the card ✅

---

## 🚨 If Still Not Working

### **Issue 1: Policy not created**

Check if policy exists:
```sql
SELECT * FROM pg_policies 
WHERE tablename = 'public_day_mirror';
```

If only 1 row, run the SQL fix again.

### **Issue 2: Old data in mirror**

Manually sync mirror with days table:
```sql
UPDATE public_day_mirror pdm
SET 
  score = d.score,
  completed_count = d.completed_count
FROM days d
WHERE pdm.user_id = d.user_id
  AND pdm.local_date = d.local_date
  AND d.local_date = CURRENT_DATE;
```

### **Issue 3: Browser cache**

Hard refresh both tabs:
- Windows: Ctrl + Shift + R
- Mac: Cmd + Shift + R

---

## 📝 Summary

**Problem:** Mirror update blocked by missing RLS UPDATE policy

**Fix:** Add UPDATE policy to `public_day_mirror` table

**Result:** Real-time sync between your actions and friends' feed ✅

---

**Run the SQL fix now and test it!** 🚀
