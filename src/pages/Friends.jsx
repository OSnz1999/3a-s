import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { getLocalDate, formatTime } from '../utils/dateUtils';
import { ScoreBadge } from '../components/ScoreBadge';
import { CompletionDots } from '../components/CompletionDots';
import { AnalyticsModal } from '../components/AnalyticsModal';

export function Friends() {
  const { user, profile } = useAuth();
  const [friendsData, setFriendsData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedFriend, setSelectedFriend] = useState(null);

  useEffect(() => {
    if (user && profile) {
      fetchFriendsFeed();
      
      // Auto-refresh every 30 seconds to show latest friend activity
      const interval = setInterval(() => {
        fetchFriendsFeed(true); // true = auto-refresh
      }, 30000); // 30 seconds

      return () => clearInterval(interval);
    }
  }, [user, profile]);

  const fetchFriendsFeed = async (isAutoRefresh = false) => {
    try {
      if (isAutoRefresh) {
        setRefreshing(true);
      }
      
      const localDate = getLocalDate(profile.tz);

      // Get list of accepted friends
      const { data: friendships, error: friendshipsError } = await supabase
        .from('friendships')
        .select('a, b')
        .or(`a.eq.${user.id},b.eq.${user.id}`)
        .eq('status', 'accepted');

      if (friendshipsError) throw friendshipsError;

      // Extract friend IDs
      const friendIds = friendships.map((f) =>
        f.a === user.id ? f.b : f.a
      );

      if (friendIds.length === 0) {
        setFriendsData([]);
        setLoading(false);
        setRefreshing(false);
        return;
      }

      // Fetch checked-in days for today - DIRECTLY from days table (source of truth)
      const { data: daysData, error: daysError } = await supabase
        .from('days')
        .select('user_id, local_date, score, completed_count, checked_in_at')
        .in('user_id', friendIds)
        .eq('local_date', localDate)
        .eq('state', 'checked_in')
        .order('checked_in_at', { ascending: false });

      if (daysError) throw daysError;

      // Get profiles for the friend IDs
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('id, display_name, photo_url')
        .in('id', friendIds);

      if (profilesError) throw profilesError;

      // Combine days with profile data
      const feedData = daysData.map(day => {
        const profile = profilesData.find(p => p.id === day.user_id);
        return {
          id: `${day.user_id}_${day.local_date}`,
          user_id: day.user_id,
          local_date: day.local_date,
          score: day.score,
          completed_count: day.completed_count,
          checked_in_at: day.checked_in_at,
          display_name: profile?.display_name || 'Unknown',
          photo_url: profile?.photo_url,
        };
      });

      setFriendsData(feedData || []);
    } catch (error) {
      console.error('Error fetching friends feed:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900">Friends</h1>
        <div className="flex items-center gap-3">
          {refreshing && (
            <span className="text-xs text-indigo-600 animate-pulse">🔄 Updating...</span>
          )}
          {!refreshing && (
            <span className="text-xs text-gray-500">Auto-updates every 30s</span>
          )}
          <button
            onClick={() => {
              setRefreshing(true);
              fetchFriendsFeed();
            }}
            disabled={refreshing}
            className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50"
          >
            {refreshing ? 'Refreshing...' : 'Refresh Now'}
          </button>
        </div>
      </div>

      {friendsData.length === 0 ? (
        <div className="bg-white rounded-lg shadow-sm border p-8 text-center">
          <p className="text-gray-500">
            No friends have checked in today yet.
          </p>
          <p className="text-sm text-gray-400 mt-2">
            Add friends in your profile to see their daily progress.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {friendsData.map((friendDay) => (
            <div
              key={friendDay.id}
              className="bg-white rounded-lg shadow-sm border p-6 hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => setSelectedFriend({
                userId: friendDay.user_id,
                displayName: friendDay.display_name
              })}
            >
              <div className="flex items-center gap-6">
                <div className="flex-shrink-0">
                  {friendDay.photo_url ? (
                    <img
                      src={friendDay.photo_url}
                      alt={friendDay.display_name}
                      className="w-16 h-16 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-indigo-100 flex items-center justify-center">
                      <span className="text-2xl font-semibold text-indigo-600">
                        {friendDay.display_name?.[0]?.toUpperCase() || '?'}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex-1">
                  <h3 className="font-semibold text-lg text-gray-900">
                    {friendDay.display_name}
                  </h3>
                  <div className="flex items-center gap-3 mt-2">
                    <CompletionDots completedCount={friendDay.completed_count} />
                    <span className="text-sm text-gray-600">
                      {friendDay.completed_count} of 3 completed
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">
                    Checked in at {formatTime(friendDay.checked_in_at)}
                  </p>
                </div>

                <div className="flex-shrink-0 flex flex-col items-center gap-2">
                  <ScoreBadge score={friendDay.score} />
                  <span className="text-xs text-indigo-600 font-medium">View Stats →</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Analytics Modal */}
      {selectedFriend && (
        <AnalyticsModal
          userId={selectedFriend.userId}
          displayName={selectedFriend.displayName}
          onClose={() => {
            setSelectedFriend(null);
            // Refresh feed when closing modal to show any updates
            fetchFriendsFeed();
          }}
        />
      )}
    </div>
  );
}
