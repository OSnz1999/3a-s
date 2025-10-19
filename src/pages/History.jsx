import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { ScoreBadge } from '../components/ScoreBadge';
import { CompletionDots } from '../components/CompletionDots';

export function History() {
  const { user, profile } = useAuth();
  const [days, setDays] = useState([]);
  const [selectedDay, setSelectedDay] = useState(null);
  const [actions, setActions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentMonth, setCurrentMonth] = useState(new Date());

  useEffect(() => {
    if (user) {
      fetchDays();
    }
  }, [user, currentMonth]);

  const fetchDays = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('days')
        .select('*')
        .eq('user_id', user.id)
        .eq('state', 'checked_in')
        .order('local_date', { ascending: false });

      if (error) throw error;
      setDays(data || []);
    } catch (error) {
      console.error('Error fetching days:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDayActions = async (dayId) => {
    try {
      console.log('Fetching actions for day:', dayId);
      const { data, error } = await supabase
        .from('actions')
        .select('*')
        .eq('day_id', dayId)
        .order('idx');

      if (error) throw error;
      console.log('Actions fetched:', data);
      setActions(data || []);
    } catch (error) {
      console.error('Error fetching actions:', error);
    }
  };

  const handleDayClick = async (day) => {
    console.log('Day clicked:', day);
    setSelectedDay(day);
    await fetchDayActions(day.id);
  };

  const getDayData = (dateStr) => {
    return days.find((d) => d.local_date === dateStr);
  };

  const getScoreColor = (score) => {
    if (score === 100) return 'bg-green-500';
    if (score >= 66) return 'bg-blue-500';
    if (score >= 33) return 'bg-yellow-500';
    if (score > 0) return 'bg-orange-500';
    return 'bg-gray-200';
  };

  const renderCalendar = () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const calendarDays = [];
    
    // Empty cells for days before month starts
    for (let i = 0; i < startingDayOfWeek; i++) {
      calendarDays.push(null);
    }
    
    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      // Create date string in YYYY-MM-DD format to match database
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const date = new Date(year, month, day);
      calendarDays.push({ day, dateStr, date });
    }

    return (
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="grid grid-cols-7 gap-2">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
            <div key={day} className="text-center text-sm font-medium text-gray-500 py-2">
              {day}
            </div>
          ))}
          
          {calendarDays.map((item, index) => {
            if (!item) {
              return <div key={`empty-${index}`} className="aspect-square" />;
            }

            const dayData = getDayData(item.dateStr);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const isToday = item.date.getTime() === today.getTime();
            const isFuture = item.date > today;

            return (
              <button
                key={item.dateStr}
                onClick={() => dayData && handleDayClick(dayData)}
                disabled={!dayData || isFuture}
                className={`aspect-square rounded-lg flex flex-col items-center justify-center text-sm transition-all ${
                  dayData
                    ? `${getScoreColor(dayData.score)} text-white hover:scale-110 cursor-pointer shadow`
                    : isFuture
                    ? 'bg-gray-50 text-gray-300 cursor-not-allowed'
                    : 'bg-gray-100 text-gray-400'
                } ${isToday ? 'ring-2 ring-indigo-600' : ''}`}
              >
                <span className="font-semibold">{item.day}</span>
                {dayData && (
                  <span className="text-xs font-bold mt-1">{dayData.score}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const previousMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1));
  };

  const nextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1));
  };

  const isCurrentMonth = () => {
    const now = new Date();
    return currentMonth.getMonth() === now.getMonth() && 
           currentMonth.getFullYear() === now.getFullYear();
  };

  if (loading && days.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading history...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">History</h1>
        <p className="text-gray-500 mt-1">View your daily progress over time</p>
      </div>

      {/* Stats Summary */}
      <div className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-lg p-6 text-white">
        <h2 className="text-2xl font-bold mb-4">Your Stats</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <div className="text-sm opacity-90">Total Days</div>
              <div className="text-3xl font-bold">{days.length}</div>
            </div>
            <div>
              <div className="text-sm opacity-90">Average Score</div>
              <div className="text-3xl font-bold">
                {days.length > 0
                  ? Math.round(days.reduce((sum, d) => sum + d.score, 0) / days.length)
                  : 0}
              </div>
            </div>
            <div>
              <div className="text-sm opacity-90">Perfect Days</div>
              <div className="text-3xl font-bold">
                {days.filter((d) => d.score === 100).length}
              </div>
            </div>
            <div>
              <div className="text-sm opacity-90">This Month</div>
              <div className="text-3xl font-bold">
                {days.filter(d => {
                  const date = new Date(d.local_date);
                  return date.getMonth() === currentMonth.getMonth() &&
                         date.getFullYear() === currentMonth.getFullYear();
                }).length}
              </div>
            </div>
          </div>
      </div>

      {/* Month Navigation */}
      <div className="flex items-center justify-between bg-white rounded-lg shadow-sm border p-4">
        <button
          onClick={previousMonth}
          className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg font-medium"
        >
          ← Previous
        </button>
        <h2 className="text-xl font-bold text-gray-900">
          {currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
        </h2>
        <button
          onClick={nextMonth}
          disabled={isCurrentMonth()}
          className={`px-4 py-2 rounded-lg font-medium ${
            isCurrentMonth()
              ? 'text-gray-400 cursor-not-allowed'
              : 'text-gray-700 hover:bg-gray-100'
          }`}
        >
          Next →
        </button>
      </div>

      {/* Calendar */}
      {renderCalendar()}

      {/* Legend */}
      <div className="bg-white rounded-lg shadow-sm border p-4">
        <h3 className="font-semibold text-gray-900 mb-3">Score Legend</h3>
        <div className="flex flex-wrap gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded bg-gray-200"></div>
            <span className="text-sm text-gray-600">No data</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded bg-orange-500"></div>
            <span className="text-sm text-gray-600">1-32 (1 of 3)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded bg-yellow-500"></div>
            <span className="text-sm text-gray-600">33-65 (1 of 3)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded bg-blue-500"></div>
            <span className="text-sm text-gray-600">66-99 (2 of 3)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded bg-green-500"></div>
            <span className="text-sm text-gray-600">100 (3 of 3) 🎯</span>
          </div>
        </div>
      </div>

      {/* Day Detail Modal */}
      {selectedDay && console.log('Rendering modal for:', selectedDay)}
      {selectedDay && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
          onClick={() => setSelectedDay(null)}
        >
          <div 
            className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-white border-b px-6 py-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">
                    {new Date(selectedDay.local_date + 'T00:00:00').toLocaleDateString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </h2>
                  <p className="text-sm text-gray-500 mt-1">
                    Checked in at {new Date(selectedDay.checked_in_at).toLocaleTimeString()}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedDay(null)}
                  className="text-gray-500 hover:text-gray-700 text-2xl leading-none"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* Score */}
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm text-gray-500">Score</div>
                  <div className="flex items-center gap-3 mt-2">
                    <CompletionDots completedCount={selectedDay.completed_count} />
                    <span className="text-sm text-gray-600">
                      {selectedDay.completed_count} of 3 completed
                    </span>
                  </div>
                </div>
                <ScoreBadge score={selectedDay.score} />
              </div>

              {/* Actions */}
              <div>
                <h3 className="font-semibold text-gray-900 mb-3">Actions for this day</h3>
                <div className="space-y-3">
                  {actions.map((action) => (
                    <div
                      key={action.id}
                      className={`flex items-start gap-3 p-4 rounded-lg ${
                        action.completed ? 'bg-green-50 border-green-200' : 'bg-gray-50'
                      } border`}
                    >
                      <div className="flex-shrink-0 mt-1">
                        {action.completed ? (
                          <svg
                            className="w-5 h-5 text-green-600"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path
                              fillRule="evenodd"
                              d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                              clipRule="evenodd"
                            />
                          </svg>
                        ) : (
                          <svg
                            className="w-5 h-5 text-gray-400"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path
                              fillRule="evenodd"
                              d="M10 18a8 8 0 100-16 8 8 0 000 16zm0-2a6 6 0 100-12 6 6 0 000 12z"
                              clipRule="evenodd"
                            />
                          </svg>
                        )}
                      </div>
                      <div className="flex-1">
                        <div className={`font-medium ${action.completed ? 'text-green-900' : 'text-gray-700'}`}>
                          {action.title}
                        </div>
                        {action.note && (
                          <div className="text-sm text-gray-500 mt-1">{action.note}</div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
