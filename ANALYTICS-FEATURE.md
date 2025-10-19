# 📊 Analytics Feature

Analytics are now integrated into existing pages - no extra navigation needed!

---

## 🎯 **Where to Find Analytics**

### **Your Personal Stats - Profile Page**

Go to **Profile** page and scroll down to see:

**Key Metrics:**
- 📈 **Total Check-ins** - How many days you've checked in
- 🎯 **Average Score** - Your average performance across all days
- 🔥 **Current Streak** - Consecutive days you've checked in (only counts if you checked in today or yesterday)
- 🏆 **Longest Streak** - Your best consecutive check-in streak ever

**Perfect Days:**
- 🎯 Special badge showing how many days you completed all 3 actions (score = 100)

**Recent Activity:**
- 📅 Last 7 checked-in days with dates, completion status, and scores
- Visual dots showing completion (like on Friends page)
- Score badges for each day

---

### **Friend Stats - Friends Page**

Click on any friend's card to see their analytics in a modal:

**How to View:**
1. Go to **Friends** page
2. Click on any friend's card
3. Modal opens with their full analytics
4. See same metrics as your own stats
5. Click **×** or click outside to close

**What You'll See:**
- Same detailed stats as Profile page
- Their check-in history
- Their streaks and averages
- Their perfect days

---

## 📊 **Statistics Explained**

### **Total Check-ins**
- Counts all days you've clicked "Check In"
- Starts at 0 for new users
- Only counts completed check-ins (not draft days)

### **Average Score**
- Calculated from all checked-in days
- Formula: `Sum of all scores / Total check-ins`
- Rounded to nearest whole number
- Ranges from 0-100

### **Current Streak** 🔥
- Consecutive days with check-ins
- **Must include today or yesterday** to count
- Resets to 0 if you miss a day
- Shows fire emoji 🔥

Example:
```
Monday: ✅ Checked in
Tuesday: ✅ Checked in  
Wednesday: ✅ Checked in (today)
Current Streak: 3 days 🔥

If you skip Thursday, streak resets to 0
```

### **Longest Streak** 🏆
- Your best ever consecutive check-in streak
- Doesn't reset if you miss days
- Tracks your all-time best performance

### **Perfect Days** 🎯
- Days where you completed ALL 3 actions
- Score = 100
- Special green badge with celebration message

---

## 🎨 **UI Features**

### **Color Coding**
- **Indigo** - Total check-ins, Average score
- **Orange** - Current streak (with 🔥 emoji)
- **Green** - Longest streak, Perfect days
- **Gray** - Empty/inactive states

### **Recent Activity Cards**
Each card shows:
- 📅 Date (e.g., "Mon, Oct 19")
- ✓ Completion count (e.g., "2/3 completed")
- ⚫ Visual dots (3 dots, filled = completed)
- 🎯 Score badge (0, 33, 66, or 100)

### **Empty States**
If no check-ins yet:
- Blue info box appears
- Friendly message encourages first check-in
- No stats shown (avoids confusing zeros)

---

## 📱 **Usage Scenarios**

### **Check Your Progress**
1. Go to Profile
2. Scroll past settings
3. See all your stats at a glance
4. Review recent activity

### **Compare with Friends**
1. Go to Friends page
2. See friend's today score on their card
3. Click card to see their full history
4. Compare streaks and averages

### **Track Streaks**
1. Check Profile daily
2. Watch Current Streak grow 🔥
3. Try to beat Longest Streak
4. Aim for Perfect Days 🎯

### **Motivate Friends**
1. See friend struggling (low scores)
2. Check their analytics
3. Encourage them based on their patterns
4. Celebrate their streaks!

---

## 🔢 **Data Sources**

Analytics are calculated from:
- `days` table - All checked-in days
- `local_date` - For date calculations
- `score` - For averages
- `completed_count` - For completion tracking
- `checked_in_at` - For sorting recent activity

**Note:** Only **checked-in days** count. Draft days are excluded.

---

## ⚡ **Performance**

- **Loads fast** - Queries only what's needed
- **Cached** - Stats calculated once per page load
- **Lightweight** - Minimal UI impact
- **Responsive** - Works on mobile and desktop

---

## 🎯 **Future Enhancements**

Possible additions:
- [ ] **Calendar view** - Heat map of check-in history
- [ ] **Charts** - Score trends over time
- [ ] **Weekly/Monthly stats** - Aggregated views
- [ ] **Goals** - Set and track personal targets
- [ ] **Badges** - Achievements for milestones
- [ ] **Export** - Download your data as CSV
- [ ] **Comparison charts** - Compare your stats with friends
- [ ] **Leaderboards** - Top performers among friends

---

## 🐛 **Troubleshooting**

### **Stats show 0 for everything**
- **Cause**: You haven't checked in any days yet
- **Fix**: Complete your first check-in!

### **Current streak is 0 but I checked in yesterday**
- **Cause**: Timezone mismatch or didn't check in today/yesterday
- **Fix**: Check your timezone in Profile settings

### **Friend analytics won't open**
- **Cause**: JavaScript error or modal blocked
- **Fix**: Check browser console, refresh page

### **Recent activity empty despite check-ins**
- **Cause**: Days are in draft state, not checked in
- **Fix**: Make sure to click "Check In" button

---

## ✅ **Summary**

Analytics are now seamlessly integrated:
- **Profile page** = Your stats
- **Friends page** = Click cards for friend stats
- No extra page or navigation needed
- Clean, intuitive UI
- Real-time calculation
- Motivational design

**Check it out now!** Go to your Profile page and scroll down. 📊

---

**Built with React + Supabase | Real-time Analytics** 🚀
