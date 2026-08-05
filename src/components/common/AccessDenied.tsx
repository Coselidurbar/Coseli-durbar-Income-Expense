import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { ShieldAlert, LogOut } from 'lucide-react';

export const AccessDenied: React.FC = () => {
  const { currentUser, logout } = useAuth();

  return (
    <div className="min-h-screen bg-stone-100 flex items-center justify-center p-4">
      <div className="bg-white max-w-md w-full p-8 rounded-3xl border border-stone-200 shadow-xl text-center space-y-6 animate-in fade-in duration-300">
        <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <h1 className="text-xl font-extrabold text-stone-900 tracking-tight">Access Restricted</h1>
          <p className="text-sm font-medium text-stone-600 leading-relaxed">
            Access restricted — this account isn't authorized for Coseli Durbar. Contact your admin to request access.
          </p>
        </div>

        {currentUser?.email && (
          <div className="p-3 bg-stone-50 rounded-2xl border border-stone-200 text-xs font-semibold text-stone-600 font-mono">
            Signed in as: <span className="text-stone-900 font-bold">{currentUser.email}</span>
          </div>
        )}

        <button
          onClick={() => logout()}
          className="w-full py-3 bg-stone-900 hover:bg-black text-white font-bold text-xs rounded-2xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer active:scale-98"
        >
          <LogOut className="w-4 h-4 text-orange-400" />
          <span>Sign Out / Switch Account</span>
        </button>
      </div>
    </div>
  );
};
