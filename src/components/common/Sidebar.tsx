import React from 'react';
import { ModuleTab, AppSettings } from '../../types';
import { X } from 'lucide-react';

export interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
  activeTab: ModuleTab | string;
  onSelectTab?: (tab: any) => void;
  onTabChange?: (tab: any) => void;
  unpaidOrdersCount?: number;
  openChecklistTasksCount?: number;
  appSettings?: AppSettings;
}

export const MODULE_ITEMS: { id: ModuleTab | string; label: string; emoji: string; group: 'Core' | 'Sales & Marketing' | 'Operations' }[] = [
  { id: 'dashboard', label: 'Dashboard', emoji: '🏠', group: 'Core' },
  { id: 'finance', label: 'Finance Tracker', emoji: '💰', group: 'Core' },
  { id: 'orders', label: 'Order Log', emoji: '📦', group: 'Core' },
  { id: 'products', label: 'Products & Costs', emoji: '🍃', group: 'Core' },
  { id: 'inventory', label: 'Inventory / Stock', emoji: '🧱', group: 'Core' },
  { id: 'customers', label: 'Customer CRM', emoji: '👥', group: 'Core' },
  { id: 'digitalGifts', label: 'Digital Gifts', emoji: '💻', group: 'Sales & Marketing' },
  { id: 'giftIdeas', label: 'Gift Ideas Bank', emoji: '💡', group: 'Sales & Marketing' },
  { id: 'marketingCalendar', label: 'Marketing Calendar', emoji: '📅', group: 'Sales & Marketing' },
  { id: 'contentPlanner', label: 'Content Planner', emoji: '📝', group: 'Sales & Marketing' },
  { id: 'checklist', label: 'Master Checklist', emoji: '✅', group: 'Operations' },
  { id: 'collaborators', label: 'Collaborators', emoji: '🤝', group: 'Operations' },
  { id: 'suppliers', label: 'Supplier Tracker', emoji: '🚚', group: 'Operations' },
  { id: 'returnsFeedback', label: 'Returns & Feedback', emoji: '💬', group: 'Operations' },
  { id: 'goals', label: 'Goals & KPIs', emoji: '🎯', group: 'Operations' },
  { id: 'reports', label: 'Reports & Export', emoji: '📊', group: 'Operations' },
  { id: 'settings', label: 'Business Settings', emoji: '⚙️', group: 'Operations' },
];

export const Sidebar: React.FC<SidebarProps> = React.memo(({
  isOpen = true,
  onClose,
  activeTab,
  onSelectTab,
  onTabChange,
  unpaidOrdersCount = 0,
  openChecklistTasksCount = 0,
  appSettings,
}) => {
  const groups = ['Core', 'Sales & Marketing', 'Operations'] as const;

  const handleSelect = (tab: string, isMobile: boolean) => {
    if (onTabChange) onTabChange(tab);
    if (onSelectTab) onSelectTab(tab);
    if (isMobile && onClose) {
      onClose();
    }
  };

  const hiddenModules = appSettings?.hiddenModules || [];
  const customLabels = appSettings?.moduleCustomLabels || {};

  const renderNavItems = (isMobile: boolean) => (
    <div className="space-y-6">
      {groups.map((group) => {
        const items = MODULE_ITEMS.filter((item) => {
          if (item.group !== group) return false;
          if (item.id !== 'settings' && hiddenModules.includes(item.id)) return false;
          return true;
        });

        if (items.length === 0) return null;

        return (
          <div key={group} className="space-y-1">
            <h4 className="text-[10px] font-bold uppercase tracking-wider text-stone-400 px-3 mb-2">
              {group}
            </h4>
            {items.map((item) => {
              const isActive = activeTab === item.id;
              const displayLabel = customLabels[item.id] || item.label;
              return (
                <button
                  key={item.id}
                  onClick={() => handleSelect(item.id, isMobile)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 text-xs font-semibold sidebar-item transition-colors rounded-xl cursor-pointer ${
                    isActive
                      ? 'active-nav'
                      : 'text-stone-600 hover:bg-orange-50 hover:text-[#FF6D00]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-base shrink-0">{item.emoji}</span>
                    <span className="truncate">{displayLabel}</span>
                  </div>

                  {item.id === 'orders' && unpaidOrdersCount > 0 && (
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold shrink-0 ${
                        isActive ? 'bg-white text-[#FF6D00]' : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {unpaidOrdersCount}
                    </span>
                  )}

                  {item.id === 'checklist' && openChecklistTasksCount > 0 && (
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold shrink-0 ${
                        isActive ? 'bg-white text-[#FF6D00]' : 'bg-stone-100 text-stone-600'
                      }`}
                    >
                      {openChecklistTasksCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        );
      })}
    </div>
  );

  return (
    <>
      {/* Mobile Slide-Over Drawer with hardware-accelerated transform */}
      <div className="md:hidden">
        {/* Dark Backdrop */}
        <div
          className={`fixed inset-0 bg-stone-900/40 backdrop-blur-xs z-40 transition-opacity duration-150 ${
            isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          }`}
          onClick={onClose}
          aria-hidden="true"
        />
        {/* Slide-out Menu Panel */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 w-72 bg-white shadow-2xl flex flex-col h-full overflow-y-auto py-5 px-4 space-y-4 select-none transition-transform duration-150 ease-out will-change-transform ${
            isOpen ? 'translate-x-0' : '-translate-x-full pointer-events-none'
          }`}
        >
          <div className="flex items-center justify-between pb-3 border-b border-stone-200 shrink-0">
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm text-stone-900">Navigation Menu</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-orange-100 text-[#FF6D00] font-bold">
                Coseli Durbar
              </span>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-lg transition-colors cursor-pointer"
              title="Close Navigation"
              aria-label="Close Navigation"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          {renderNavItems(true)}
        </aside>
      </div>

      {/* Desktop In-Flow Sidebar: Instant toggle without continuous width resize reflows */}
      {isOpen && (
        <aside
          className="w-64 bg-white border-r border-stone-200 shrink-0 hidden md:flex flex-col h-full overflow-y-auto py-6 px-4 space-y-6 select-none"
        >
          {renderNavItems(false)}
        </aside>
      )}
    </>
  );
});

