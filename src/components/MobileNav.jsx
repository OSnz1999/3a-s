import { Link, useLocation } from 'react-router-dom';

export function MobileNav() {
  const location = useLocation();
  
  const navItems = [
    { path: '/today', label: 'Today', icon: '📝' },
    { path: '/friends', label: 'Friends', icon: '👥' },
    { path: '/history', label: 'History', icon: '📅' },
    { path: '/profile', label: 'Profile', icon: '⚙️' },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t md:hidden z-50 safe-area-bottom">
      <div className="flex justify-around items-center h-16">
        {navItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`flex flex-col items-center justify-center flex-1 h-full transition-colors ${
              location.pathname === item.path
                ? 'text-indigo-600 bg-indigo-50'
                : 'text-gray-500 active:bg-gray-50'
            }`}
          >
            <span className="text-2xl mb-1">{item.icon}</span>
            <span className="text-xs font-medium">{item.label}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
