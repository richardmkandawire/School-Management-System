import React from 'react';
import { Menu, Bell, Search } from 'lucide-react';

const Header = ({ user, onMenuClick, variant = 'dark' }) => {
  const isLight = variant === 'light';
  const headerClass = isLight
    ? 'sticky top-0 z-30 bg-white border-b border-gray-200'
    : 'sticky top-0 z-30 backdrop-blur-xl bg-slate-950/70 border-b border-white/10';
  const iconColor = isLight ? 'text-gray-600' : 'text-white';
  const textMuted = isLight ? 'text-gray-500' : 'text-gray-400';
  const userNameColor = isLight ? 'text-gray-900' : 'text-white';
  const inputWrapperClass = '';
  const inputClass = '';

  return (
    <header className={headerClass}>
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="flex items-center justify-between">

          {/* LEFT */}
          <div className="flex items-center gap-4" />

          {/* RIGHT */}
          <div className="flex items-center gap-4">
            {/* User */}
            <div className={`flex items-center gap-3 border-l pl-4 ${isLight ? 'border-gray-200' : 'border-white/10'}`}>
              <div className="text-right hidden sm:block">
                <p className={`text-sm font-semibold ${userNameColor}`}>
                  {user.name}
                </p>
                <p className={`text-xs capitalize ${textMuted}`}>
                  {user.role}
                </p>
              </div>

              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center ring-2 ${isLight ? 'bg-blue-600 ring-blue-100' : 'bg-gradient-to-br from-cyan-500 to-blue-600 ring-white/20'}`}
              >
                <span className="text-white font-bold text-sm">
                  {user.name.charAt(0).toUpperCase()}
                </span>
              </div>
            </div>
          </div>

        </div>
      </div>
    </header>
  );
};

export default Header;
