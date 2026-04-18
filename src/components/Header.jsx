import React from 'react';
import { Menu, Bell, Search } from 'lucide-react';

const Header = ({ user, onMenuClick, variant = 'dark' }) => {
  const isLight = variant === 'light';
  const userNameColor = isLight ? 'text-slate-900' : 'text-white';
  const textMuted = isLight ? 'text-gray-500' : 'text-gray-400';

  const navigate = (id) => {
    window.dispatchEvent(new CustomEvent('navigate', { detail: id }));
  };

  const userName = user?.name || 'User';
  const isAdmin = (user?.role || '').toLowerCase() === 'admin';

  return (
    <header
      style={{
        backgroundColor: isLight ? 'rgba(255, 255, 255, 0.8)' : 'rgba(15, 23, 42, 0.8)',
        backdropFilter: 'blur(12px)',
        borderBottom: isLight ? '1px solid #e5e7eb' : '1px solid rgba(255, 255, 255, 0.1)',
        position: 'sticky',
        top: 0,
        zIndex: 40,
        width: '100%'
      }}
    >
      <div className="flex items-center justify-between h-16 px-6 w-full">
        {/* LEFT */}
        <div className="flex items-center gap-8">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('dashboard')}>
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
              <span className="text-white font-bold text-lg italic">S</span>
            </div>
            <span className={`font-bold text-xl tracking-tight hidden sm:block ${isLight ? 'text-slate-900' : 'text-white'}`}>SMS</span>
          </div>

          <nav className="hidden md:flex items-center gap-4">
            <button onClick={() => navigate('dashboard')} className={`text-sm font-medium px-3 py-2 rounded-lg transition-colors ${isLight ? 'hover:bg-gray-100 text-gray-600' : 'hover:bg-white/10 text-gray-300'}`}>Dashboard</button>
            {isAdmin && (
              <>
                <button onClick={() => navigate('library')} className={`text-sm font-medium px-3 py-2 rounded-lg transition-colors ${isLight ? 'hover:bg-gray-100 text-gray-600' : 'hover:bg-white/10 text-gray-300'}`}>Library</button>
                <button onClick={() => navigate('courses')} className={`text-sm font-medium px-3 py-2 rounded-lg transition-colors ${isLight ? 'hover:bg-gray-100 text-gray-600' : 'hover:bg-white/10 text-gray-300'}`}>Courses</button>
              </>
            )}
          </nav>
        </div>

        {/* RIGHT */}
        <div className="flex items-center gap-4">
          {/* User */}
          <div className={`flex items-center gap-3 border-l pl-4 ${isLight ? 'border-gray-200' : 'border-white/10'}`}>
            <div className="text-right hidden sm:block">
              <p className={`text-sm font-semibold ${userNameColor}`}>
                {userName}
              </p>
              <p className={`text-xs capitalize ${textMuted}`}>
                {user?.role || ''}
              </p>
            </div>

            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center ring-2 ${isLight ? 'bg-blue-600 ring-blue-100' : 'bg-gradient-to-br from-cyan-500 to-blue-600 ring-white/20'}`}
            >
              <span className="text-white font-bold text-sm">
                {userName.charAt(0).toUpperCase()}
              </span>
            </div>
          </div>
        </div>

      </div>
    </header>
  );
};


export default Header;
