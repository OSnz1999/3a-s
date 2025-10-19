/**
 * Notification utility for browser push notifications
 */

// Check if browser supports notifications
export const isNotificationSupported = () => {
  return 'Notification' in window;
};

// Request notification permission
export const requestNotificationPermission = async () => {
  if (!isNotificationSupported()) {
    console.log('Notifications not supported');
    return false;
  }

  try {
    const permission = await Notification.requestPermission();
    return permission === 'granted';
  } catch (error) {
    console.error('Error requesting notification permission:', error);
    return false;
  }
};

// Check current permission status
export const getNotificationPermission = () => {
  if (!isNotificationSupported()) return 'denied';
  return Notification.permission;
};

// Send a notification
export const sendNotification = (title, options = {}) => {
  if (!isNotificationSupported() || Notification.permission !== 'granted') {
    return null;
  }

  try {
    return new Notification(title, {
      icon: '/vite.svg',
      badge: '/vite.svg',
      ...options,
    });
  } catch (error) {
    console.error('Error sending notification:', error);
    return null;
  }
};

// Schedule a notification for a specific time
export const scheduleNotification = (title, time, options = {}) => {
  const now = new Date();
  const scheduledTime = new Date(time);
  const delay = scheduledTime - now;

  if (delay <= 0) {
    return null; // Time has passed
  }

  return setTimeout(() => {
    sendNotification(title, options);
  }, delay);
};

// Calculate next 10 AM in user's timezone
export const getNext10AM = (timezone) => {
  const now = new Date();
  const next10AM = new Date(
    now.toLocaleString('en-US', { timeZone: timezone })
  );
  
  next10AM.setHours(10, 0, 0, 0);

  // If 10 AM has passed today, schedule for tomorrow
  if (next10AM <= now) {
    next10AM.setDate(next10AM.getDate() + 1);
  }

  return next10AM;
};

// Schedule daily 10 AM reminder
export const scheduleDailyReminder = (timezone, onReminder) => {
  const schedule = () => {
    const next10AM = getNext10AM(timezone);
    const delay = next10AM - new Date();

    console.log(`Next reminder scheduled for: ${next10AM.toLocaleString()}`);

    return setTimeout(() => {
      // Send notification
      sendNotification('⏰ Time to set your 3 A\'s!', {
        body: 'Take 2 minutes to plan your day with 3 actions.',
        tag: 'daily-reminder',
        requireInteraction: true,
        actions: [
          { action: 'open', title: 'Set My 3 A\'s' },
          { action: 'snooze', title: 'Remind me in 1 hour' },
        ],
      });

      // Call callback
      if (onReminder) onReminder();

      // Schedule next day
      schedule();
    }, delay);
  };

  return schedule();
};

// Store notification preference in localStorage
export const setNotificationPreference = (enabled) => {
  localStorage.setItem('notifications_enabled', enabled ? 'true' : 'false');
};

export const getNotificationPreference = () => {
  return localStorage.getItem('notifications_enabled') === 'true';
};

// Check if user has set actions for today
export const shouldSendReminder = async (supabase, userId) => {
  const today = new Date().toISOString().split('T')[0];

  try {
    const { data, error } = await supabase
      .from('days')
      .select('id')
      .eq('user_id', userId)
      .eq('local_date', today)
      .single();

    // Send reminder if no day record exists
    return !data;
  } catch (error) {
    console.error('Error checking reminder status:', error);
    return false;
  }
};
