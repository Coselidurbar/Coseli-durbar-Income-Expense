import React, { useState } from 'react';
import { Plus, X, Package, DollarSign, Tag, Users, Boxes } from 'lucide-react';

interface MobileQuickAddProps {
  onSelectAction: (tabId: string) => void;
}

export const MobileQuickAdd: React.FC<MobileQuickAddProps> = ({ onSelectAction }) => {
  const [isOpen, setIsOpen] = useState(false);

  const actions = [
    { id: 'orders', label: 'Log New Order', icon: <Package className="w-5 h-5 text-orange-500" />, emoji: '📦' },
    { id: 'finance', label: 'Add Income / Expense', icon: <DollarSign className="w-5 h-5 text-emerald-500" />, emoji: '💰' },
    { id: 'products', label: 'Add Product / Craft', icon: <Tag className="w-5 h-5 text-amber-500" />, emoji: '🍃' },
    { id: 'customers', label: 'Add Customer', icon: <Users className="w-5 h-5 text-indigo-500" />, emoji: '👤' },
    { id: 'inventory', label: 'Add Inventory Item', icon: <Boxes className="w-5 h-5 text-purple-500" />, emoji: '📦' },
  ];

  const handleTrigger = (tabId: string) => {
    onSelectAction(tabId);
    setIsOpen(false);
  };

  return (
    <>
      {/* Mobile Action Sheet Backdrop & Overlay */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end bg-stone-950/60 backdrop-blur-xs md:hidden animate-in fade-in duration-200">
          <div className="fixed inset-0" onClick={() => setIsOpen(false)} aria-hidden="true" />
          
          <div className="relative z-10 bg-white rounded-t-3xl p-5 space-y-4 shadow-2xl border-t border-stone-200 animate-in slide-in-from-bottom duration-200">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div>
                <h3 className="font-extrabold text-stone-900 text-base flex items-center gap-2">
                  <span>⚡ Quick Add Entry</span>
                </h3>
                <p className="text-[11px] text-stone-500">Tap to log an item quickly from mobile</p>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-2 text-stone-400 hover:text-stone-700 bg-stone-100 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5 pt-1 pb-4">
              {actions.map((act) => (
                <button
                  key={act.id}
                  onClick={() => handleTrigger(act.id)}
                  className="flex items-center justify-between p-3.5 bg-stone-50 hover:bg-orange-50 border border-stone-200 hover:border-orange-200 rounded-2xl text-left transition-all active:scale-98 cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <span className="p-2 bg-white rounded-xl shadow-xs border border-stone-100">{act.icon}</span>
                    <div>
                      <p className="font-bold text-stone-900 text-sm">{act.label}</p>
                      <p className="text-[10px] text-stone-500">Add to {act.id}</p>
                    </div>
                  </div>
                  <span className="text-xl">{act.emoji}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Floating Action Button (FAB) */}
      <div className="fixed bottom-20 right-4 z-40 md:hidden">
        <button
          onClick={() => setIsOpen(!isOpen)}
          aria-label="Quick Add Item"
          className="w-14 h-14 rounded-full bg-[#FF6D00] text-white shadow-xl shadow-[#FF6D00]/40 flex items-center justify-center font-bold transition-transform active:scale-90 hover:bg-orange-600 border-2 border-white"
        >
          {isOpen ? <X className="w-6 h-6" /> : <Plus className="w-7 h-7" />}
        </button>
      </div>
    </>
  );
};
