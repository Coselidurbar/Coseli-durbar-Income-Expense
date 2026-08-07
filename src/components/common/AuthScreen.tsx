import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Lock, Mail, User, ArrowRight, ShieldCheck, UserPlus, LogIn } from 'lucide-react';

export const AuthScreen: React.FC<{ onShowToast: (msg: string, type?: 'success' | 'error') => void }> = ({
  onShowToast,
}) => {
  const { login, register, loginWithGoogle } = useAuth();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    setErrorMsg(null);
    try {
      await loginWithGoogle();
      onShowToast('Signed in with Google successfully!', 'success');
    } catch (err: any) {
      if (
        err.code === 'auth/popup-closed-by-user' ||
        err.code === 'auth/cancelled-popup-request' ||
        err.message?.includes('cancelled') ||
        err.message?.includes('closed')
      ) {
        // User voluntarily closed the popup window - do not display high-severity error toast
        return;
      }
      const msg = err.message || 'Google Sign-In failed.';
      setErrorMsg(msg);
      onShowToast(msg, 'error');
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;

    setLoading(true);
    setErrorMsg(null);
    try {
      if (mode === 'signup') {
        await register(email, password, name || 'Admin');
        onShowToast('Account created & authenticated in Firebase!', 'success');
      } else {
        await login(email, password);
        onShowToast('Signed in successfully!', 'success');
      }
    } catch (err: any) {
      const msg = err.message || 'Authentication failed. Please check your email and password.';
      setErrorMsg(msg);
      onShowToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-stone-100 text-stone-900 flex flex-col justify-center items-center p-4 sm:p-6">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-orange-600 text-white shadow-lg shadow-orange-500/20 font-black text-3xl tracking-wider mb-2">
            CD
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-stone-900">
            Coseli Durbar Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 max-w-xs mx-auto">
            Official Workspace Portal for Handmade Leaf Art, Keychains & Gift Websites 🇳🇵
          </p>
        </div>

        {/* Auth Form Card */}
        <div className="bg-white text-stone-900 rounded-3xl p-6 sm:p-8 shadow-xl border border-stone-200/80 space-y-5">
          {/* Mode Switcher Tabs */}
          <div className="flex bg-stone-100 p-1 rounded-2xl border border-stone-200/60">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setErrorMsg(null);
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                mode === 'signin'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-500 hover:text-stone-800'
              }`}
            >
              <LogIn className="w-3.5 h-3.5 text-orange-600" />
              <span>Sign In</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setErrorMsg(null);
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                mode === 'signup'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-500 hover:text-stone-800'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5 text-orange-600" />
              <span>Sign Up</span>
            </button>
          </div>

          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <div>
              <h2 className="text-base font-extrabold text-stone-900">
                {mode === 'signup' ? 'Workspace Registration' : 'Authorized Sign In'}
              </h2>
              <p className="text-[11px] text-stone-500">
                {mode === 'signup'
                  ? 'Register credentials for coselidurbar@gmail.com'
                  : 'Restricted strictly to coselidurbar@gmail.com'}
              </p>
            </div>
            <span className="px-2.5 py-1 text-[10px] font-bold bg-orange-100 text-orange-700 rounded-full uppercase tracking-wider flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-orange-600" />
              Admin
            </span>
          </div>

          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs leading-relaxed font-medium space-y-2">
              <div className="flex items-start gap-2">
                <span className="text-sm shrink-0">⚠️</span>
                <span>{errorMsg}</span>
              </div>
              {(errorMsg.toLowerCase().includes('authorized domains') ||
                errorMsg.toLowerCase().includes('unauthorized-domain')) && (
                <div className="pt-2 border-t border-red-200/60 flex flex-col gap-1.5 text-[11px] text-red-800">
                  <div className="flex items-center justify-between bg-white/90 p-2 rounded-lg border border-red-200 font-mono text-[10px]">
                    <span className="truncate pr-2">{window.location.hostname}</span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(window.location.hostname);
                        onShowToast('Domain copied to clipboard!', 'success');
                      }}
                      className="px-2 py-1 bg-red-100 hover:bg-red-200 text-red-800 rounded font-sans font-bold cursor-pointer shrink-0 transition"
                    >
                      Copy Domain
                    </button>
                  </div>
                  <p className="text-[10px] text-stone-600">
                    💡 <strong>Note:</strong> Make sure this domain is added to Authorized Domains in Firebase Console &gt; Authentication &gt; Settings.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Google Sign-In Button */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={googleLoading || loading}
            className="w-full py-2.5 px-4 bg-white hover:bg-stone-50 border border-stone-300 text-stone-700 font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-3 active:scale-95 cursor-pointer disabled:opacity-50"
          >
            {googleLoading ? (
              <span className="inline-block w-4 h-4 border-2 border-stone-600 border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>Continue with Google</span>
              </>
            )}
          </button>

          <div className="relative flex items-center justify-center my-1">
            <div className="border-t border-stone-200 w-full"></div>
            <span className="bg-white px-2 text-[10px] font-bold uppercase text-stone-400 absolute">OR</span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">Full Name *</label>
                <div className="relative">
                  <User className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    placeholder="Enter full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium text-stone-900 focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Email Address *</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium text-stone-900 focus:outline-none focus:border-orange-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Password *</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium text-stone-900 focus:outline-none focus:border-orange-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || googleLoading}
              className="w-full py-3 bg-orange-600 hover:bg-orange-700 text-white font-extrabold text-xs rounded-xl transition-all shadow-md flex items-center justify-center gap-2 active:scale-95 cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>{mode === 'signup' ? 'Sign Up as Admin' : 'Sign In as Admin'}</span>
                  <ArrowRight className="w-4 h-4 text-white" />
                </>
              )}
            </button>
          </form>

          <div className="pt-2 text-center text-[11px] text-stone-400 flex items-center justify-center gap-1.5 border-t border-stone-100">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Firebase Auth & Firestore Real-Time Sync Active</span>
          </div>
        </div>
      </div>
    </div>
  );
};
