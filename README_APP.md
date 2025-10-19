# 3A — Daily Actions Tracker

A beautiful web application for tracking daily actions, checking in progress, and sharing achievements with friends.

## Features

- ✅ **Daily Actions**: Set and track three actions each day
- 📊 **Progress Scoring**: Automatic score calculation (0, 33, 66, 100)
- 🔒 **Check-In System**: Lock your daily progress with a check-in
- 👥 **Friends Feed**: See friends' checked-in progress for today
- 🌍 **Timezone Support**: Accurate local date tracking
- 🎨 **Modern UI**: Clean, responsive design with Tailwind CSS

## Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS
- **Routing**: React Router v6
- **Backend**: Supabase (PostgreSQL, Auth, RLS)
- **State Management**: React Context API

## Quick Start

### 1. Prerequisites

- Node.js 18+ and npm
- A Supabase account and project

### 2. Installation

```bash
# Install dependencies
npm install

# Copy environment file
cp .env.example .env
```

### 3. Supabase Setup

Follow the complete setup guide in [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) to:
- Create all database tables
- Set up Row Level Security policies
- Add the check-in RPC function

Then add your Supabase credentials to `.env`:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

### 4. Run the App

```bash
npm run dev
```

Visit `http://localhost:5173` in your browser.

## Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── Layout.jsx      # Main layout with navigation
│   ├── ScoreBadge.jsx  # Score display component
│   └── CompletionDots.jsx # Progress dots
├── contexts/           # React contexts
│   └── AuthContext.jsx # Authentication state
├── lib/                # Third-party integrations
│   └── supabase.js     # Supabase client
├── pages/              # Route pages
│   ├── Auth.jsx        # Sign in/up page
│   ├── Today.jsx       # Daily actions page
│   ├── Friends.jsx     # Friends feed
│   └── Profile.jsx     # User profile & settings
├── utils/              # Utility functions
│   └── dateUtils.js    # Date and score calculations
├── App.jsx             # Main app with routing
└── main.jsx            # App entry point
```

## User Flows

### First-Time User

1. **Sign Up**: Create account with email, password, display name, and timezone
2. **Today Page**: Automatically creates a draft day with three empty actions
3. **Add Actions**: Enter titles for your three daily actions
4. **Toggle Completion**: Check off completed actions
5. **Check In**: Lock your day and publish to friends (requires all actions to have titles)

### Daily Use

1. **Open App**: Automatically navigates to `/today`
2. **View/Edit Actions**: Modify actions while in draft state
3. **Check Completion**: Toggle checkboxes as you complete actions
4. **Check In**: Lock your progress (once checked in, cannot be modified)
5. **View Friends**: See friends' progress on `/friends` page

### Social Features

1. **Add Friends**: Search by display name in `/profile`
2. **Accept Requests**: View and accept incoming friend requests
3. **Friends Feed**: See today's checked-in progress from all friends

## Pages

### `/today` — Today's Actions

- Three action inputs with completion checkboxes
- Live score calculation badge
- Progress dots (3 of 3 completed)
- Check In button (locks the day)
- Disabled editing after check-in

### `/friends` — Friends Feed

- List of friends who checked in today
- Shows avatar, name, score, completion dots
- Ordered by check-in time (most recent first)
- Empty state when no friends have checked in

### `/profile` — Profile & Settings

- Display name and timezone settings
- Friend request inbox
- User search and friend requests
- Current friends list

## Scoring System

The score is calculated automatically based on completed actions:

- **0 completed** = 0 points
- **1 completed** = 33 points
- **2 completed** = 66 points
- **3 completed** = 100 points

Formula: `score = round(completed_count / 3 * 100)`

## Security

- **Row Level Security (RLS)**: All database access is protected
- **Authentication**: Supabase Auth with email/password
- **Draft Protection**: Only draft days can be edited
- **Friend Visibility**: Only accepted friends see your checked-in days
- **RPC Functions**: Check-in logic runs server-side with validation

## Database Schema

### Tables

- `profiles` — User profiles with display name and timezone
- `days` — Daily action records (draft or checked-in)
- `actions` — Individual actions (3 per day)
- `friendships` — Friend relationships with status
- `public_day_mirror` — Checked-in days visible to friends

See [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) for complete schema and RLS policies.

## Development

### Available Scripts

```bash
# Start dev server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Lint code
npm run lint
```

### Key Dependencies

- `@supabase/supabase-js` — Supabase client
- `react-router-dom` — Client-side routing
- `tailwindcss` — Utility-first CSS framework

## Deployment

1. Build the app:
   ```bash
   npm run build
   ```

2. Deploy the `dist` folder to:
   - Vercel
   - Netlify
   - Cloudflare Pages
   - Any static hosting service

3. Set environment variables on your hosting platform:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`

## Contributing

This is an MVP project. Future enhancements could include:

- Historical day view and calendar
- Action notes/details
- Streak tracking
- Push notifications
- Dark mode
- Action templates
- Social features (comments, reactions)

## License

MIT
