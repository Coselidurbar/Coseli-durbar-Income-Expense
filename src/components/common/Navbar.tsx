import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { LogOut, Search, Activity } from 'lucide-react';

interface NavbarProps {
  activeTab?: string;
  activeModule?: string;
  onOpenActivityDrawer?: () => void;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  setSearchQuery?: (q: string) => void;
  appSettings?: any;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab = 'dashboard',
  activeModule,
  onOpenActivityDrawer,
  searchQuery = '',
  onSearchChange,
  setSearchQuery,
  appSettings,
}) => {
  const { userProfile, logout } = useAuth();

  const handleSearch = (val: string) => {
    if (onSearchChange) onSearchChange(val);
    if (setSearchQuery) setSearchQuery(val);
  };

  const currentModuleTitle = activeModule || activeTab.replace('_', ' ').replace(/([A-Z])/g, ' $1');

  return (
    <header className="sticky top-0 z-30 bg-white text-stone-900 border-b border-stone-200 shadow-xs">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FF6D00] flex items-center justify-center text-white shadow-md shadow-[#FF6D00]/20 font-bold text-xl tracking-wider overflow-hidden shrink-0">
            {appSettings?.logoUrl ? (
              <img src={appSettings.logoUrl} alt={appSettings?.businessName || 'Logo'} className="w-full h-full object-cover" />
            ) : (
              (appSettings?.businessName || 'Coseli Durbar').charAt(0).toUpperCase()
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg leading-tight text-stone-900">{appSettings?.businessName || 'Coseli Durbar'}</span>
              <span className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-bold bg-orange-100 text-[#FF6D00] rounded-full uppercase tracking-wider">
                Live App
              </span>
            </div>
            <p className="text-[10px] uppercase tracking-widest text-stone-400 font-semibold hidden sm:block">
              Business Operations
            </p>
          </div>
        </div>

        {/* Global Search Bar */}
        <div className="flex-1 max-w-md hidden md:block">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder={`Search in ${currentModuleTitle}...`}
              className="w-full pl-9 pr-4 py-2 bg-[#FAF9F6] border border-stone-200 rounded-xl text-xs text-stone-900 placeholder-stone-400 focus:outline-none focus:border-[#FF6D00] focus:ring-1 focus:ring-[#FF6D00] transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => handleSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 text-xs font-semibold"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Right Action Controls */}
        <div className="flex items-center gap-2">
          {/* Real-time sync badge */}
          <div className="hidden lg:flex items-center gap-1.5 px-3 py-1 bg-stone-50 rounded-full border border-stone-200 text-[11px] font-semibold text-stone-600">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Firestore Sync Active</span>
          </div>

          {/* Activity Log Drawer Button */}
          {onOpenActivityDrawer && (
            <button
              onClick={onOpenActivityDrawer}
              title="View Live Activity Audit Log"
              className="flex items-center gap-1.5 px-3 py-1.5 bg-orange-50 hover:bg-orange-100 text-[#FF6D00] text-xs font-bold rounded-xl border border-orange-200/80 transition-colors"
            >
              <Activity className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Audit Log</span>
            </button>
          )}

          {/* User Profile & Role Badge */}
          {userProfile && (
            <div className="flex items-center gap-2 pl-2 border-l border-stone-200">
              <div className="hidden sm:flex flex-col items-end text-right">
                <span className="text-xs font-bold text-stone-900">{userProfile.name}</span>
                <span className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.2 rounded-md ${
                  userProfile.role === 'Admin' ? 'bg-orange-100 text-[#FF6D00]' : 'bg-stone-100 text-stone-600'
                }`}>
                  {userProfile.role}
                </span>
              </div>

              {/* Logout Button */}
              <button
                onClick={() => logout()}
                title="Sign Out"
                className="p-2 text-stone-400 hover:text-red-600 bg-stone-50 hover:bg-red-50 rounded-xl border border-stone-200 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

