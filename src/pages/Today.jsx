import { useEffect, useState, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { getLocalDate, calculateScore } from '../utils/dateUtils';
import { ScoreBadge } from '../components/ScoreBadge';
import { CompletionDots } from '../components/CompletionDots';
import { CelebrationAnimation } from '../components/CelebrationAnimation';
import { NotificationPermissionBanner } from '../components/NotificationPermissionBanner';
import {
  scheduleDailyReminder,
  getNotificationPermission,
  getNotificationPreference,
  shouldSendReminder,
} from '../utils/notifications';

export function Today() {
  const { user, profile } = useAuth();
  const [day, setDay] = useState(null);
  const [actions, setActions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [checkingIn, setCheckingIn] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const previousCompletedCount = useRef(0);
  const notificationTimerRef = useRef(null);

  useEffect(() => {
    if (user && profile) {
      fetchOrCreateDay();
    }
  }, [user, profile]);

  // Schedule daily notifications
  useEffect(() => {
    if (!user || !profile) return;

    const permission = getNotificationPermission();
    const preference = getNotificationPreference();

    if (permission === 'granted' && preference) {
      // Schedule daily 10 AM reminder
      notificationTimerRef.current = scheduleDailyReminder(
        profile.tz,
        async () => {
          // Check if user needs reminder
          const needsReminder = await shouldSendReminder(supabase, user.id);
          console.log('Reminder check:', needsReminder);
        }
      );
    }

    return () => {
      if (notificationTimerRef.current) {
        clearTimeout(notificationTimerRef.current);
      }
    };
  }, [user, profile]);

  // Detect completion and show celebration
  useEffect(() => {
    const completedCount = actions.filter((a) => a.completed).length;

    // Show celebration when user completes all 3 (transitioning from 2 to 3)
    if (
      completedCount === 3 &&
      previousCompletedCount.current === 2 &&
      actions.length === 3
    ) {
      setShowCelebration(true);
    }

    previousCompletedCount.current = completedCount;
  }, [actions]);

  const fetchOrCreateDay = async () => {
    try {
      const localDate = getLocalDate(profile.tz);

      // Try to fetch existing day
      let { data: dayData, error: dayError } = await supabase
        .from('days')
        .select('*')
        .eq('user_id', user.id)
        .eq('local_date', localDate)
        .single();

      // If no day exists, create one
      if (dayError && dayError.code === 'PGRST116') {
        const { data: newDay, error: createError } = await supabase
          .from('days')
          .insert([
            {
              user_id: user.id,
              local_date: localDate,
              state: 'draft',
              completed_count: 0,
              score: 0,
            },
          ])
          .select()
          .single();

        if (createError) throw createError;
        dayData = newDay;

        // Create three empty actions
        const { error: actionsError } = await supabase
          .from('actions')
          .insert([
            { day_id: newDay.id, idx: 1, title: '', completed: false },
            { day_id: newDay.id, idx: 2, title: '', completed: false },
            { day_id: newDay.id, idx: 3, title: '', completed: false },
          ]);

        if (actionsError) throw actionsError;
      } else if (dayError) {
        throw dayError;
      }

      setDay(dayData);
      await fetchActions(dayData.id);
    } catch (error) {
      console.error('Error fetching/creating day:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchActions = async (dayId) => {
    const { data, error } = await supabase
      .from('actions')
      .select('*')
      .eq('day_id', dayId)
      .order('idx');

    if (error) {
      console.error('Error fetching actions:', error);
      return;
    }

    setActions(data);
  };

  const updateActionTitle = async (actionId, title) => {
    if (day.state === 'checked_in') return;

    const { error } = await supabase
      .from('actions')
      .update({ title })
      .eq('id', actionId);

    if (error) {
      console.error('Error updating action:', error);
      return;
    }

    setActions((prev) =>
      prev.map((a) => (a.id === actionId ? { ...a, title } : a))
    );
  };

  const toggleActionCompleted = async (actionId, completed) => {
    // Allow toggling completion even after check-in
    const { error } = await supabase
      .from('actions')
      .update({ completed })
      .eq('id', actionId);

    if (error) {
      console.error('Error toggling action:', error);
      return;
    }

    setActions((prev) =>
      prev.map((a) => (a.id === actionId ? { ...a, completed } : a))
    );

    // If day is checked in, update the score in real-time
    if (day.state === 'checked_in') {
      const newCompletedCount = actions.filter(a => 
        a.id === actionId ? completed : a.completed
      ).length;
      const newScore = calculateScore(newCompletedCount);

      // Update the day record
      const { error: updateError } = await supabase
        .from('days')
        .update({ 
          completed_count: newCompletedCount,
          score: newScore 
        })
        .eq('id', day.id);

      if (updateError) {
        console.error('Error updating day score:', updateError);
      } else {
        setDay(prev => ({ 
          ...prev, 
          completed_count: newCompletedCount,
          score: newScore 
        }));
        
        // Friends now read from days table directly, no need to update mirror
      }
    }
  };

  const handleCheckIn = async () => {
    if (day.state === 'checked_in') return;

    // Validate that all actions have titles
    const emptyActions = actions.filter((a) => !a.title.trim());
    if (emptyActions.length > 0) {
      alert('Please add titles to all three actions before checking in.');
      return;
    }

    setCheckingIn(true);
    try {
      const { data, error } = await supabase.rpc('check_in', {
        p_user_id: user.id,
        p_local_date: day.local_date,
      });

      if (error) throw error;

      // Refresh day and actions
      await fetchOrCreateDay();
    } catch (error) {
      console.error('Error checking in:', error);
      alert('Failed to check in. Please try again.');
    } finally {
      setCheckingIn(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading...</div>
      </div>
    );
  }

  const completedCount = actions.filter((a) => a.completed).length;
  const currentScore = calculateScore(completedCount);
  const isCheckedIn = day?.state === 'checked_in';

  return (
    <>
      {showCelebration && (
        <CelebrationAnimation onClose={() => setShowCelebration(false)} />
      )}
      
      <NotificationPermissionBanner />

      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Today's Actions</h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </p>
        </div>
        <ScoreBadge score={currentScore} />
      </div>

      <div className="bg-white rounded-lg shadow-sm border p-4 sm:p-6 space-y-4">
        {actions.map((action, index) => (
          <div key={action.id} className="flex items-center gap-3 sm:gap-4">
            <input
              type="checkbox"
              checked={action.completed}
              onChange={(e) => toggleActionCompleted(action.id, e.target.checked)}
              className="w-6 h-6 flex-shrink-0 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
              title={isCheckedIn ? "You can still toggle completion after check-in" : "Mark as completed"}
            />
            <input
              type="text"
              value={action.title}
              onChange={(e) => updateActionTitle(action.id, e.target.value)}
              placeholder={`Action ${index + 1}`}
              disabled={isCheckedIn}
              className="flex-1 px-3 sm:px-4 py-3 sm:py-3 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent disabled:bg-gray-50 disabled:cursor-not-allowed text-base"
            />
          </div>
        ))}
      </div>

      {isCheckedIn && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-700">
          ℹ️ Day is checked in. You can still toggle completion, but can't edit titles.
        </div>
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <CompletionDots completedCount={completedCount} />
          <span className="text-sm text-gray-600">
            {completedCount} of 3 completed
          </span>
        </div>
        {!isCheckedIn && (
          <button
            onClick={handleCheckIn}
            disabled={checkingIn || isCheckedIn}
            className="w-full bg-indigo-600 text-white py-4 sm:py-3 text-base sm:text-sm rounded-lg font-semibold hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {checkingIn ? 'Checking in...' : isCheckedIn ? 'Checked In ✓' : 'Check In'}
          </button>
        )}
        {isCheckedIn && (
          <div className="text-green-600 font-semibold flex items-center gap-2">
            <svg
              className="w-5 h-5"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                clipRule="evenodd"
              />
            </svg>
            Checked In
          </div>
        )}
      </div>
    </div>
    </>
  );
}
