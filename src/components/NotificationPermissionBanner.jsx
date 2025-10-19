import { useState, useEffect } from 'react';
import {
  getNotificationPermission,
  requestNotificationPermission,
  setNotificationPreference,
  getNotificationPreference,
} from '../utils/notifications';

export function NotificationPermissionBanner() {
  const [show, setShow] = useState(false);
  const [requesting, setRequesting] = useState(false);

  useEffect(() => {
    // Show banner if notifications are supported, permission not granted, and user hasn't dismissed
    const permission = getNotificationPermission();
    const preference = getNotificationPreference();
    const dismissed = localStorage.getItem('notification_banner_dismissed');

    if (permission === 'default' && !preference && !dismissed) {
      // Show after 3 seconds to not overwhelm user
      const timer = setTimeout(() => setShow(true), 3000);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleEnable = async () => {
    setRequesting(true);
    const granted = await requestNotificationPermission();
    
    if (granted) {
      setNotificationPreference(true);
      setShow(false);
    }
    
    setRequesting(false);
  };

  const handleDismiss = () => {
    localStorage.setItem('notification_banner_dismissed', 'true');
    setShow(false);
  };

  if (!show) return null;

  return (
    <div className="fixed bottom-20 md:bottom-4 left-4 right-4 md:left-auto md:right-4 md:max-w-md z-40 animate-slide-up">
      <div className="bg-white rounded-lg shadow-xl border border-indigo-200 p-4">
        <div className="flex items-start gap-3">
          <div className="text-3xl">🔔</div>
          <div className="flex-1">
            <h3 className="font-semibold text-gray-900 mb-1">
              Enable Daily Reminders?
            </h3>
            <p className="text-sm text-gray-600 mb-3">
              Get a notification at 10 AM if you haven't set your 3 A's yet.
            </p>
            <div className="flex gap-2">
              <button
                onClick={handleEnable}
                disabled={requesting}
                className="flex-1 bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50"
              >
                {requesting ? 'Enabling...' : 'Enable'}
              </button>
              <button
                onClick={handleDismiss}
                className="flex-1 bg-gray-100 text-gray-700 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-gray-200"
              >
                Maybe Later
              </button>
            </div>
          </div>
          <button
            onClick={handleDismiss}
            className="text-gray-400 hover:text-gray-600"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </div>
      </div>

      <style jsx>{`
        @keyframes slide-up {
          from {
            transform: translateY(100%);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }

        .animate-slide-up {
          animation: slide-up 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}
