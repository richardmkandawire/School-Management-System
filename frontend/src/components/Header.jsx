import React from 'react';
import { Menu } from 'lucide-react';

const Header = ({ onMenuClick, currentPageTitle }) => {
  return (
    <header className="app-glass-header app-mobile-header">
      <div className="app-mobile-header-inner">
        <button
          type="button"
          className="app-menu-button"
          onClick={onMenuClick}
          aria-label="Open navigation"
        >
          <Menu size={20} aria-hidden="true" />
        </button>
        <span className="app-mobile-header-title">{currentPageTitle}</span>
      </div>

    </header>
  );
};


export default Header;
