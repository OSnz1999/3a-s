import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import {
  getNotificationPermission,
  requestNotificationPermission,
  setNotificationPreference,
  getNotificationPreference,
} from '../utils/notifications';
import { Analytics } from '../components/Analytics';

export function Profile() {
  const { user, profile, updateProfile } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [saving, setSaving] = useState(false);
  const [searchHandle, setSearchHandle] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [friendRequests, setFriendRequests] = useState([]);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [friends, setFriends] = useState([]);
  const [timezone, setTimezone] = useState('');

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.display_name || '');
      setTimezone(profile.tz || Intl.DateTimeFormat().resolvedOptions().timeZone);
    }
    
    // Load notification preference
    setNotificationsEnabled(getNotificationPreference());
  }, [profile]);

  useEffect(() => {
    if (user) {
      fetchFriendRequests();
      fetchFriends();
    }
  }, [user]);

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      await updateProfile({
        display_name: displayName,
        tz: timezone,
      });
      alert('Profile updated successfully!');
    } catch (error) {
      console.error('Error updating profile.');
      alert('Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleNotificationToggle = async (enabled) => {
    if (enabled) {
      // Request permission
      const granted = await requestNotificationPermission();
      if (granted) {
        setNotificationPreference(true);
        setNotificationsEnabled(true);
      } else {
        setNotificationsEnabled(false);
        alert('Please enable notifications in your browser settings to use this feature.');
      }
    } else {
      setNotificationPreference(false);
      setNotificationsEnabled(false);
    }
  };

  const searchUsers = async () => {
    if (!searchHandle.trim()) return;

    try {
      // Search by both display_name and email
      const { data, error } = await supabase
        .from('profiles')
        .select('id, display_name, email, photo_url')
        .or(`display_name.ilike.%${searchHandle}%,email.ilike.%${searchHandle}%`)
        .neq('id', user.id)
        .limit(10);

      if (error) throw error;
      setSearchResults(data || []);
    } catch (error) {
      console.error('Error searching users:', error);
    }
  };

  const sendFriendRequest = async (friendId) => {
    try {
      const [a, b] = [user.id, friendId].sort();

      // Check if friendship already exists
      const { data: existing } = await supabase
        .from('friendships')
        .select('id, status')
        .eq('a', a)
        .eq('b', b)
        .single();

      if (existing) {
        if (existing.status === 'pending') {
          alert('Friend request already sent and pending.');
        } else if (existing.status === 'accepted') {
          alert('You are already friends!');
        }
        setSearchResults([]);
        setSearchHandle('');
        return;
      }

      const { error } = await supabase
        .from('friendships')
        .insert([{ a, b, status: 'pending' }]);

      if (error) throw error;
      alert('✅ Friend request sent successfully!');
      setSearchResults([]);
      setSearchHandle('');
    } catch (error) {
      console.error('Error sending friend request:', error);
      alert('Failed to send friend request. Please try again.');
    }
  };

  const fetchFriendRequests = async () => {
    try {
      // Get requests where user is 'b' (someone with smaller ID sent to them)
      const { data: requestsAsB, error: errorB } = await supabase
        .from('friendships')
        .select('id, a, b, status, since')
        .eq('b', user.id)
        .eq('status', 'pending');

      if (errorB) throw errorB;

      // Get requests where user is 'a' (someone with larger ID sent to them)
      const { data: requestsAsA, error: errorA } = await supabase
        .from('friendships')
        .select('id, a, b, status, since')
        .eq('a', user.id)
        .eq('status', 'pending');

      if (errorA) throw errorA;

      // Combine both sets of requests
      const allRequests = [...(requestsAsB || []), ...(requestsAsA || [])];

      // For each request, fetch the OTHER person's profile
      const requestsWithProfiles = await Promise.all(
        allRequests.map(async (request) => {
          const otherUserId = request.a === user.id ? request.b : request.a;
          
          const { data: profile } = await supabase
            .from('profiles')
            .select('id, display_name, photo_url')
            .eq('id', otherUserId)
            .single();

          return {
            ...request,
            profiles: profile,
          };
        })
      );

      setFriendRequests(requestsWithProfiles || []);
    } catch (error) {
      console.error('Error fetching friend requests:', error);
    }
  };

  const acceptFriendRequest = async (friendshipId) => {
    try {
      const { error } = await supabase
        .from('friendships')
        .update({ status: 'accepted' })
        .eq('id', friendshipId);

      if (error) throw error;
      
      alert('✅ Friend request accepted!');
      await fetchFriendRequests();
      await fetchFriends();
    } catch (error) {
      console.error('Error accepting friend request:', error);
      alert('Failed to accept friend request.');
    }
  };

  const fetchFriends = async () => {
    try {
      const { data, error } = await supabase
        .from('friendships')
        .select('*')
        .or(`a.eq.${user.id},b.eq.${user.id}`)
        .eq('status', 'accepted');

      if (error) throw error;

      // Get friend IDs and fetch their profiles
      const friendIds = data.map((f) => (f.a === user.id ? f.b : f.a));

      if (friendIds.length > 0) {
        const { data: profilesData, error: profilesError } = await supabase
          .from('profiles')
          .select('id, display_name, photo_url')
          .in('id', friendIds);

        if (profilesError) throw profilesError;
        setFriends(profilesData || []);
      } else {
        setFriends([]);
      }
    } catch (error) {
      console.error('Error fetching friends:', error);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Profile</h1>
      </div>

      {/* Analytics Section */}
      <Analytics userId={user.id} />

      {/* Profile Settings */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h2 className="text-xl font-semibold mb-4">Profile Settings</h2>
        
        {/* Notifications Toggle */}
        <div className="mb-6 pb-6 border-b">
          <label className="flex items-center justify-between cursor-pointer">
            <div>
              <div className="font-medium text-gray-900">Daily Reminders</div>
              <div className="text-sm text-gray-500">
                Get notified at 10 AM if you haven't set your 3 A's
              </div>
            </div>
            <div className="relative">
              <input
                type="checkbox"
                checked={notificationsEnabled}
                onChange={(e) => handleNotificationToggle(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-14 h-8 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-indigo-300 rounded-full peer peer-checked:after:translate-x-6 peer-checked:after:border-white after:content-[''] after:absolute after:top-1 after:left-1 after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-indigo-600"></div>
            </div>
          </label>
        </div>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Display Name
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Timezone
            </label>
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            >
              {Intl.supportedValuesOf('timeZone').map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
          </div>
          <button
            onClick={handleSaveProfile}
            disabled={saving}
            className="bg-indigo-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-indigo-700 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>

      {/* Friend Requests */}
      {friendRequests.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h2 className="text-xl font-semibold mb-4">Friend Requests</h2>
          <div className="space-y-3">
            {friendRequests.map((request) => (
              <div
                key={request.id}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
              >
                <div className="flex items-center gap-3">
                  {request.profiles?.photo_url ? (
                    <img
                      src={request.profiles.photo_url}
                      alt={request.profiles.display_name}
                      className="w-10 h-10 rounded-full"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center">
                      <span className="text-lg font-semibold text-indigo-600">
                        {request.profiles?.display_name?.[0]?.toUpperCase() || '?'}
                      </span>
                    </div>
                  )}
                  <span className="font-medium">{request.profiles?.display_name}</span>
                </div>
                <button
                  onClick={() => acceptFriendRequest(request.id)}
                  className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-indigo-700"
                >
                  Accept
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Friends */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h2 className="text-xl font-semibold mb-4">Add Friends</h2>
        <div className="flex gap-2 mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Search by Name or Email
          </label>
          <input
            type="text"
            value={searchHandle}
            onChange={(e) => setSearchHandle(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && searchUsers()}
            placeholder="Enter friend's name or email"
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          />
          <button
            onClick={searchUsers}
            className="bg-indigo-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-indigo-700"
          >
            Search
          </button>
        </div>
        {searchResults.length > 0 && (
          <div className="space-y-2">
            {searchResults.map((result) => (
              <div
                key={result.id}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
              >
                <div className="flex items-center gap-3">
                  {result.photo_url ? (
                    <img
                      src={result.photo_url}
                      alt={result.display_name}
                      className="w-10 h-10 rounded-full"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center">
                      <span className="text-lg font-semibold text-indigo-600">
                        {result.display_name?.[0]?.toUpperCase() || '?'}
                      </span>
                    </div>
                  )}
                  <div>
                    <div className="font-medium">{result.display_name}</div>
                    {result.email && (
                      <div className="text-sm text-gray-500">{result.email}</div>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => sendFriendRequest(result.id)}
                  className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-indigo-700"
                >
                  Add Friend
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Current Friends */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h2 className="text-xl font-semibold mb-4">
          Friends ({friends.length})
        </h2>
        {friends.length === 0 ? (
          <p className="text-gray-500">No friends yet. Search to add some!</p>
        ) : (
          <div className="space-y-2">
            {friends.map((friend) => (
              <div
                key={friend.id}
                className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg"
              >
                {friend.photo_url ? (
                  <img
                    src={friend.photo_url}
                    alt={friend.display_name}
                    className="w-10 h-10 rounded-full"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center">
                    <span className="text-lg font-semibold text-indigo-600">
                      {friend.display_name?.[0]?.toUpperCase() || '?'}
                    </span>
                  </div>
                )}
                <span className="font-medium">{friend.display_name}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
