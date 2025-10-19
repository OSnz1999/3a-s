import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { ScoreBadge } from './ScoreBadge';

export function Analytics({ userId, displayName }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (userId) {
      fetchAnalytics();
    }
  }, [userId]);

  const fetchAnalytics = async () => {
    try {
      // Get all checked-in days for this user
      const { data: days, error } = await supabase
        .from('days')
        .select('local_date, score, completed_count, checked_in_at')
        .eq('user_id', userId)
        .eq('state', 'checked_in')
        .order('local_date', { ascending: false });

      if (error) throw error;

      if (!days || days.length === 0) {
        setStats({
          totalCheckIns: 0,
          averageScore: 0,
          currentStreak: 0,
          longestStreak: 0,
          perfectDays: 0,
          recentDays: [],
        });
        setLoading(false);
        return;
      }

      // Calculate statistics
      const totalCheckIns = days.length;
      const averageScore = Math.round(
        days.reduce((sum, day) => sum + day.score, 0) / days.length
      );
      const perfectDays = days.filter((d) => d.score === 100).length;

      // Calculate streaks
      const sortedDays = [...days].sort(
        (a, b) => new Date(b.local_date) - new Date(a.local_date)
      );

      let currentStreak = 0;
      let longestStreak = 0;
      let tempStreak = 0;
      let lastDate = null;

      sortedDays.forEach((day) => {
        const dayDate = new Date(day.local_date);
        if (!lastDate) {
          // First day
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          const yesterday = new Date(today);
          yesterday.setDate(yesterday.getDate() - 1);

          dayDate.setHours(0, 0, 0, 0);

          if (dayDate.getTime() === today.getTime() || dayDate.getTime() === yesterday.getTime()) {
            currentStreak = 1;
            tempStreak = 1;
          }
        } else {
          const expectedDate = new Date(lastDate);
          expectedDate.setDate(expectedDate.getDate() - 1);
          expectedDate.setHours(0, 0, 0, 0);
          dayDate.setHours(0, 0, 0, 0);

          if (dayDate.getTime() === expectedDate.getTime()) {
            tempStreak++;
            if (currentStreak > 0) currentStreak++;
          } else {
            longestStreak = Math.max(longestStreak, tempStreak);
            tempStreak = 1;
            currentStreak = 0;
          }
        }
        lastDate = dayDate;
      });

      longestStreak = Math.max(longestStreak, tempStreak, currentStreak);

      // Get recent 7 days
      const recentDays = days.slice(0, 7);

      setStats({
        totalCheckIns,
        averageScore,
        currentStreak,
        longestStreak,
        perfectDays,
        recentDays,
      });
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="text-gray-500 text-center">Loading analytics...</div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="text-gray-500 text-center">No data available</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {displayName && (
        <h2 className="text-2xl font-bold text-gray-900">{displayName}'s Stats</h2>
      )}

      {/* Key Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow-sm border p-4">
          <div className="text-sm text-gray-500">Total Check-ins</div>
          <div className="text-3xl font-bold text-indigo-600 mt-1">
            {stats.totalCheckIns}
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-4">
          <div className="text-sm text-gray-500">Average Score</div>
          <div className="text-3xl font-bold text-indigo-600 mt-1">
            {stats.averageScore}
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-4">
          <div className="text-sm text-gray-500">Current Streak</div>
          <div className="text-3xl font-bold text-orange-600 mt-1">
            {stats.currentStreak} 🔥
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-4">
          <div className="text-sm text-gray-500">Longest Streak</div>
          <div className="text-3xl font-bold text-green-600 mt-1">
            {stats.longestStreak}
          </div>
        </div>
      </div>

      {/* Perfect Days */}
      {stats.perfectDays > 0 && (
        <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg border border-green-200 p-4">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🎯</span>
            <div>
              <div className="font-semibold text-green-900">
                {stats.perfectDays} Perfect Day{stats.perfectDays !== 1 ? 's' : ''}!
              </div>
              <div className="text-sm text-green-700">
                You completed all 3 actions on {stats.perfectDays} day{stats.perfectDays !== 1 ? 's' : ''}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Recent History */}
      {stats.recentDays.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h3 className="text-lg font-semibold mb-4">Recent Activity</h3>
          <div className="space-y-3">
            {stats.recentDays.map((day) => (
              <div
                key={day.local_date}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
              >
                <div>
                  <div className="font-medium text-gray-900">
                    {new Date(day.local_date).toLocaleDateString('en-US', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </div>
                  <div className="text-sm text-gray-500">
                    {day.completed_count}/3 completed
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex gap-1">
                    {[1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className={`w-2 h-2 rounded-full ${
                          i <= day.completed_count ? 'bg-indigo-600' : 'bg-gray-300'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="flex items-center justify-center w-12 h-12 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white font-bold text-sm shadow">
                    {day.score}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {stats.totalCheckIns === 0 && (
        <div className="bg-blue-50 rounded-lg border border-blue-200 p-6 text-center">
          <div className="text-blue-900 font-medium mb-1">No check-ins yet!</div>
          <div className="text-blue-700 text-sm">
            Start tracking your daily actions to see your stats here.
          </div>
        </div>
      )}
    </div>
  );
}
