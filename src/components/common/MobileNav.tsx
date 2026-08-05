import React, { useState } from 'react';
import { ModuleTab } from '../../types';
import { MODULE_ITEMS } from './Sidebar';
import { LayoutGrid, X } from 'lucide-react';

interface MobileNavProps {
  activeTab: ModuleTab | string;
  onSelectTab?: (tab: any) => void;
  onTabChange?: (tab: any) => void;
  unpaidOrdersCount?: number;
}

export const MobileNav: React.FC<MobileNavProps> = ({
  activeTab,
  onSelectTab,
  onTabChange,
  unpaidOrdersCount = 0,
}) => {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Quick bottom bar tabs
  const mainTabs: { id: ModuleTab | string; label: string; emoji: string }[] = [
    { id: 'dashboard', label: 'Home', emoji: '🏠' },
    { id: 'orders', label: 'Orders', emoji: '📦' },
    { id: 'finance', label: 'Finance', emoji: '💰' },
    { id: 'products', label: 'Products', emoji: '🍃' },
  ];

  const handleSelect = (tab: any) => {
    if (onTabChange) onTabChange(tab);
    if (onSelectTab) onSelectTab(tab);
    setIsDrawerOpen(false);
  };

  const isMoreTabActive = !mainTabs.some((t) => t.id === activeTab);

  return (
    <>
      {/* Drawer Overlay for "More" */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end bg-stone-900/60 backdrop-blur-xs md:hidden animate-in fade-in duration-200">
          <div
            className="fixed inset-0"
            onClick={() => setIsDrawerOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 bg-white rounded-t-3xl max-h-[85vh] overflow-y-auto p-5 space-y-4 shadow-2xl border-t border-stone-200">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <span className="text-xl">🇳🇵</span>
                <h3 className="font-extrabold text-stone-900 text-base">Coseli Durbar Operations</h3>
              </div>
              <button
                onClick={() => setIsDrawerOpen(false)}
                className="p-2 text-stone-400 hover:text-stone-700 bg-stone-100 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              {MODULE_ITEMS.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleSelect(item.id)}
                    className={`flex items-center gap-3 p-3 rounded-2xl text-xs font-bold transition-all text-left border ${
                      isActive
                        ? 'bg-[#FF6D00] text-white border-[#FF6D00] shadow-md shadow-[#FF6D00]/20'
                        : 'bg-stone-50 text-stone-800 border-stone-200/80 hover:bg-stone-100'
                    }`}
                  >
                    <span className="text-xl shrink-0">{item.emoji}</span>
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Fixed Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-stone-200 h-16 md:hidden flex items-center justify-around px-4">
        {mainTabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => handleSelect(tab.id)}
              className={`relative flex flex-col items-center justify-center py-1.5 px-3 rounded-xl transition-all ${
                isActive ? 'text-[#FF6D00] font-bold' : 'text-stone-400 font-medium'
              }`}
            >
              <span className="text-xl">{tab.emoji}</span>
              <span className="text-[10px] font-bold">{tab.label}</span>

              {tab.id === 'orders' && unpaidOrdersCount > 0 && (
                <span className="absolute -top-1 right-1 w-4 h-4 bg-[#FF6D00] text-white text-[9px] font-black rounded-full flex items-center justify-center">
                  {unpaidOrdersCount > 9 ? '9+' : unpaidOrdersCount}
                </span>
              )}
            </button>
          );
        })}

        {/* More Menu Trigger */}
        <button
          onClick={() => setIsDrawerOpen(true)}
          className={`flex flex-col items-center justify-center py-1.5 px-3 rounded-xl transition-all ${
            isMoreTabActive ? 'text-[#FF6D00] font-bold' : 'text-stone-400 font-medium'
          }`}
        >
          <LayoutGrid className="w-5 h-5" />
          <span className="text-[10px] font-bold">More</span>
        </button>
      </nav>
    </>
  );
};

