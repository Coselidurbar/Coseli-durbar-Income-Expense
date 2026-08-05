import React, { useState, useEffect } from 'react';
import { AppSettings, TeamInviteRecord, TeamMemberDoc } from '../../types';
import { useAuth, BOOTSTRAP_ADMIN_EMAIL } from '../../context/AuthContext';
import { db, DEFAULT_BUSINESS_ID } from '../../lib/firebase';
import {
  doc,
  collection,
  onSnapshot,
  setDoc,
  deleteDoc,
  serverTimestamp,
} from 'firebase/firestore';
import {
  Settings,
  Trash2,
  Plus,
  Download,
  Building,
  DollarSign,
  Tag,
  CreditCard,
  Package,
  Save,
  Lock,
  Users,
  UserPlus,
  ShieldCheck,
  UserX,
  MailCheck,
} from 'lucide-react';

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => Promise<void>;
  onExportFullBackup: () => Promise<void>;
  showToast: (msg: string) => void;
}

export function SettingsView({ settings = {} as AppSettings, onUpdateSettings, onExportFullBackup, showToast }: SettingsViewProps) {
  const { userProfile } = useAuth();
  const isAdmin = userProfile?.role === 'Admin';

  const [activeTab, setActiveTab] = useState<'business' | 'dropdowns' | 'team' | 'backup'>('business');

  // Business Info Form
  const [businessName, setBusinessName] = useState(settings.businessName || 'Coseli Durbar');
  const [logoUrl, setLogoUrl] = useState(settings.logoUrl || '');
  const [orderPrefix, setOrderPrefix] = useState(settings.orderPrefix || 'CD-');
  const [currencySymbol, setCurrencySymbol] = useState(settings.currencySymbol || 'Rs.');

  // Dropdown Lists State
  const [productCategories, setProductCategories] = useState<string[]>(
    settings.productCategories || ['Gift Boxes', 'Website Gifts', 'Traditional Crafts', 'Custom Combos']
  );
  const [expenseCategories, setExpenseCategories] = useState<string[]>(
    settings.expenseCategories || [
      'Raw Materials',
      'Packaging',
      'Marketing/Ads',
      'Delivery/Shipping',
      'Tools & Equipment',
      'Rent/Utilities',
      'Platform/Software Fees',
      'Other',
    ]
  );
  const [paymentMethods, setPaymentMethods] = useState<string[]>(
    settings.paymentMethods || ['Cash', 'Online (eSewa/Khalti)', 'Bank Transfer', 'Card']
  );
  const [orderStatuses, setOrderStatuses] = useState<string[]>(
    settings.orderStatuses || ['Pending', 'In Progress', 'Delivered', 'Cancelled']
  );

  // New Category Inputs
  const [newProdCat, setNewProdCat] = useState('');
  const [newExpCat, setNewExpCat] = useState('');
  const [newPayMethod, setNewPayMethod] = useState('');
  const [newOrderStatus, setNewOrderStatus] = useState('');

  // Team & Invites State
  const [teamMembers, setTeamMembers] = useState<TeamMemberDoc[]>([]);
  const [pendingInvites, setPendingInvites] = useState<TeamInviteRecord[]>([]);
  const [inviteEmailInput, setInviteEmailInput] = useState('');
  const [inviteRoleInput, setInviteRoleInput] = useState<'admin' | 'member'>('member');
  const [isSendingInvite, setIsSendingInvite] = useState(false);

  const [isSaving, setIsSaving] = useState(false);

  // Subscribe to Team Members and Invites
  useEffect(() => {
    if (!isAdmin) return;

    // Team members listener
    const teamColRef = collection(db, `businesses/${DEFAULT_BUSINESS_ID}/team`);
    const unsubTeam = onSnapshot(teamColRef, (snap) => {
      const members: TeamMemberDoc[] = [];
      snap.forEach((docSnap) => {
        const data = docSnap.data();
        members.push({
          uid: docSnap.id,
          email: data.email || '',
          displayName: data.displayName || data.email?.split('@')[0] || 'Member',
          role: data.role || 'member',
          createdAt: data.createdAt,
        });
      });
      setTeamMembers(members);
    });

    // Invites listener
    const invitesColRef = collection(db, `businesses/${DEFAULT_BUSINESS_ID}/invites`);
    const unsubInvites = onSnapshot(invitesColRef, (snap) => {
      const invites: TeamInviteRecord[] = [];
      snap.forEach((docSnap) => {
        const data = docSnap.data();
        if (data.status === 'pending') {
          invites.push({
            id: docSnap.id,
            email: data.email || docSnap.id,
            role: data.role || 'member',
            invitedAt: data.invitedAt,
            status: data.status,
            invitedBy: data.invitedBy,
          });
        }
      });
      setPendingInvites(invites);
    });

    return () => {
      unsubTeam();
      unsubInvites();
    };
  }, [isAdmin]);

  // Handle Invite Form Submission
  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    const normEmail = inviteEmailInput.trim().toLowerCase();
    if (!normEmail || !normEmail.includes('@')) {
      showToast('Please enter a valid email address');
      return;
    }

    setIsSendingInvite(true);
    try {
      const inviteRef = doc(db, `businesses/${DEFAULT_BUSINESS_ID}/invites`, normEmail);
      await setDoc(inviteRef, {
        email: normEmail,
        role: inviteRoleInput,
        invitedAt: serverTimestamp(),
        status: 'pending',
        invitedBy: userProfile?.email || 'Admin',
      });

      setInviteEmailInput('');
      showToast(`Invitation successfully sent to ${normEmail}`);
    } catch (err: any) {
      console.error('Error sending invite:', err);
      showToast(err.message || 'Failed to send invite');
    } finally {
      setIsSendingInvite(false);
    }
  };

  // Handle Revoking Invite
  const handleRevokeInvite = async (inviteEmail: string) => {
    try {
      const inviteRef = doc(db, `businesses/${DEFAULT_BUSINESS_ID}/invites`, inviteEmail.toLowerCase());
      await deleteDoc(inviteRef);
      showToast(`Invite for ${inviteEmail} revoked`);
    } catch (err: any) {
      console.error('Error revoking invite:', err);
      showToast('Failed to revoke invite');
    }
  };

  // Handle Removing Team Member Access
  const handleRemoveMember = async (memberUid: string, memberEmail: string) => {
    if (memberEmail.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL) {
      showToast('Primary Admin (coselidurbar@gmail.com) cannot be removed');
      return;
    }

    if (!confirm(`Are you sure you want to revoke access for ${memberEmail}? Access will be terminated immediately.`)) {
      return;
    }

    try {
      const teamMemberRef = doc(db, `businesses/${DEFAULT_BUSINESS_ID}/team`, memberUid);
      await deleteDoc(teamMemberRef);
      showToast(`Access revoked for ${memberEmail}`);
    } catch (err: any) {
      console.error('Error removing team member:', err);
      showToast('Failed to remove team member');
    }
  };

  // Save Business Info
  const handleSaveBusinessInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    await onUpdateSettings({
      businessName,
      logoUrl,
      orderPrefix,
      currencySymbol,
    });
    setIsSaving(false);
    showToast('Business Settings Saved Successfully!');
  };

  // Save Dropdown Option Lists
  const handleSaveDropdowns = async () => {
    setIsSaving(true);
    await onUpdateSettings({
      productCategories,
      expenseCategories,
      paymentMethods,
      orderStatuses,
    });
    setIsSaving(false);
    showToast('Dropdown Configuration Saved!');
  };

  // Add Item to list helper
  const handleAddOption = (list: string[], setList: (l: string[]) => void, val: string, setVal: (v: string) => void) => {
    if (!val.trim()) return;
    if (list.includes(val.trim())) {
      showToast('Option already exists');
      return;
    }
    setList([...list, val.trim()]);
    setVal('');
  };

  // Remove Item from list helper
  const handleRemoveOption = (list: string[], setList: (l: string[]) => void, index: number) => {
    const updated = [...list];
    updated.splice(index, 1);
    setList(updated);
  };

  if (!isAdmin) {
    return (
      <div className="bg-white p-12 rounded-3xl border border-stone-200 text-center space-y-4 max-w-md mx-auto my-12">
        <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto">
          <Lock className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-stone-900">Admin Access Required</h2>
        <p className="text-xs text-stone-500">
          Settings & team member permissions are reserved strictly for Admin roles. Please contact your administrator.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-stone-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-stone-100 text-stone-800 rounded-xl">
              <Settings className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-stone-900">Workspace Settings</h1>
          </div>
          <p className="text-xs text-stone-500 mt-1">
            Configure business information, order prefix, custom dropdown options & team roles
          </p>
        </div>

        {/* Section Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 bg-stone-100 p-1.5 rounded-2xl">
          <button
            onClick={() => setActiveTab('business')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
              activeTab === 'business' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Business Info
          </button>
          <button
            onClick={() => setActiveTab('dropdowns')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
              activeTab === 'dropdowns' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Dropdown Options
          </button>
          <button
            onClick={() => setActiveTab('team')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
              activeTab === 'team' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Team & Invites
          </button>
          <button
            onClick={() => setActiveTab('backup')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
              activeTab === 'backup' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Full Backup
          </button>
        </div>
      </div>

      {/* 1. Business Info Form */}
      {activeTab === 'business' && (
        <form onSubmit={handleSaveBusinessInfo} className="bg-white p-6 rounded-3xl border border-stone-200/80 shadow-xs space-y-5">
          <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
            <Building className="w-4 h-4 text-orange-600" />
            <span>Business Branding & Order Prefix Configuration</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">Business Name *</label>
              <input
                type="text"
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:ring-2 focus:ring-orange-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">Order # Prefix *</label>
              <input
                type="text"
                required
                placeholder="e.g. CD-, CD-ORDER-"
                value={orderPrefix}
                onChange={(e) => setOrderPrefix(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:ring-2 focus:ring-orange-500 focus:outline-none"
              />
              <p className="text-[10px] text-stone-400 mt-1">Orders will format as {orderPrefix}001, {orderPrefix}002, etc.</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">Currency Symbol *</label>
              <input
                type="text"
                required
                placeholder="e.g. Rs., NPR, $"
                value={currencySymbol}
                onChange={(e) => setCurrencySymbol(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:ring-2 focus:ring-orange-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">Logo URL (Optional)</label>
              <input
                type="url"
                placeholder="e.g. https://domain.com/logo.png"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:ring-2 focus:ring-orange-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end pt-3 border-t border-stone-100">
            <button
              type="submit"
              disabled={isSaving}
              className="flex items-center gap-2 px-6 py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-2xl text-xs font-bold transition shadow-xs cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'Saving...' : 'Save Business Settings'}</span>
            </button>
          </div>
        </form>
      )}

      {/* 2. Dropdown Lists Manager */}
      {activeTab === 'dropdowns' && (
        <div className="bg-white p-6 rounded-3xl border border-stone-200/80 shadow-xs space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
                <Tag className="w-4 h-4 text-orange-600" />
                <span>Editable Dropdown Option Lists</span>
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Add, remove or rename dropdown choices across Product, Expense & Order forms
              </p>
            </div>

            <button
              onClick={handleSaveDropdowns}
              disabled={isSaving}
              className="flex items-center gap-2 px-5 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-2xl text-xs font-bold transition shadow-xs cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? 'Saving...' : 'Save All Lists'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Product Categories */}
            <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-3">
              <h3 className="text-xs font-bold uppercase text-stone-800">Product Categories</h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="New Product Category"
                  value={newProdCat}
                  onChange={(e) => setNewProdCat(e.target.value)}
                  className="flex-1 px-3 py-1.5 bg-white border border-stone-200 rounded-xl text-xs"
                />
                <button
                  type="button"
                  onClick={() => handleAddOption(productCategories, setProductCategories, newProdCat, setNewProdCat)}
                  className="px-3 py-1.5 bg-stone-900 text-white rounded-xl text-xs font-bold"
                >
                  Add
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {productCategories.map((cat, idx) => (
                  <span key={cat} className="inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-stone-200 rounded-xl text-xs font-medium">
                    {cat}
                    <button
                      type="button"
                      onClick={() => handleRemoveOption(productCategories, setProductCategories, idx)}
                      className="text-stone-400 hover:text-rose-600"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Expense Categories */}
            <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-3">
              <h3 className="text-xs font-bold uppercase text-stone-800">Expense Categories</h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="New Expense Category"
                  value={newExpCat}
                  onChange={(e) => setNewExpCat(e.target.value)}
                  className="flex-1 px-3 py-1.5 bg-white border border-stone-200 rounded-xl text-xs"
                />
                <button
                  type="button"
                  onClick={() => handleAddOption(expenseCategories, setExpenseCategories, newExpCat, setNewExpCat)}
                  className="px-3 py-1.5 bg-stone-900 text-white rounded-xl text-xs font-bold"
                >
                  Add
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {expenseCategories.map((cat, idx) => (
                  <span key={cat} className="inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-stone-200 rounded-xl text-xs font-medium">
                    {cat}
                    <button
                      type="button"
                      onClick={() => handleRemoveOption(expenseCategories, setExpenseCategories, idx)}
                      className="text-stone-400 hover:text-rose-600"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Payment Methods */}
            <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-3">
              <h3 className="text-xs font-bold uppercase text-stone-800">Payment Methods</h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="New Payment Method"
                  value={newPayMethod}
                  onChange={(e) => setNewPayMethod(e.target.value)}
                  className="flex-1 px-3 py-1.5 bg-white border border-stone-200 rounded-xl text-xs"
                />
                <button
                  type="button"
                  onClick={() => handleAddOption(paymentMethods, setPaymentMethods, newPayMethod, setNewPayMethod)}
                  className="px-3 py-1.5 bg-stone-900 text-white rounded-xl text-xs font-bold"
                >
                  Add
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {paymentMethods.map((pm, idx) => (
                  <span key={pm} className="inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-stone-200 rounded-xl text-xs font-medium">
                    {pm}
                    <button
                      type="button"
                      onClick={() => handleRemoveOption(paymentMethods, setPaymentMethods, idx)}
                      className="text-stone-400 hover:text-rose-600"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Order Statuses */}
            <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-3">
              <h3 className="text-xs font-bold uppercase text-stone-800">Order Status Labels</h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="New Order Status"
                  value={newOrderStatus}
                  onChange={(e) => setNewOrderStatus(e.target.value)}
                  className="flex-1 px-3 py-1.5 bg-white border border-stone-200 rounded-xl text-xs"
                />
                <button
                  type="button"
                  onClick={() => handleAddOption(orderStatuses, setOrderStatuses, newOrderStatus, setNewOrderStatus)}
                  className="px-3 py-1.5 bg-stone-900 text-white rounded-xl text-xs font-bold"
                >
                  Add
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {orderStatuses.map((st, idx) => (
                  <span key={st} className="inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-stone-200 rounded-xl text-xs font-medium">
                    {st}
                    <button
                      type="button"
                      onClick={() => handleRemoveOption(orderStatuses, setOrderStatuses, idx)}
                      className="text-stone-400 hover:text-rose-600"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. Team & Access Control Tab */}
      {activeTab === 'team' && (
        <div className="space-y-6">
          {/* Invite Form Card */}
          <div className="bg-white p-6 rounded-3xl border border-stone-200/80 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-orange-600" />
              <span>Invite New Teammate</span>
            </h2>
            <p className="text-xs text-stone-500">
              Only invited email addresses will be permitted to create an account and access Coseli Durbar workspace data.
            </p>

            <form onSubmit={handleSendInvite} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
              <input
                type="email"
                required
                placeholder="Teammate Email (e.g. name@domain.com)"
                value={inviteEmailInput}
                onChange={(e) => setInviteEmailInput(e.target.value)}
                className="flex-1 px-4 py-2.5 bg-stone-50 border border-stone-200 rounded-2xl text-xs focus:ring-2 focus:ring-orange-500 focus:outline-none"
              />

              <select
                value={inviteRoleInput}
                onChange={(e) => setInviteRoleInput(e.target.value as 'admin' | 'member')}
                className="px-4 py-2.5 bg-stone-50 border border-stone-200 rounded-2xl text-xs font-medium focus:ring-2 focus:ring-orange-500 focus:outline-none cursor-pointer"
              >
                <option value="member">Team Member</option>
                <option value="admin">Admin</option>
              </select>

              <button
                type="submit"
                disabled={isSendingInvite}
                className="px-6 py-2.5 bg-stone-900 hover:bg-black text-white font-bold text-xs rounded-2xl shadow-xs transition flex items-center justify-center gap-2 cursor-pointer active:scale-98"
              >
                <UserPlus className="w-4 h-4 text-orange-400" />
                <span>{isSendingInvite ? 'Sending...' : 'Send Invite'}</span>
              </button>
            </form>
          </div>

          {/* Active Team Members List */}
          <div className="bg-white p-6 rounded-3xl border border-stone-200/80 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
                <Users className="w-5 h-5 text-orange-600" />
                <span>Active Team Members ({teamMembers.length})</span>
              </h2>
            </div>

            <div className="divide-y divide-stone-100 border border-stone-200 rounded-2xl overflow-hidden">
              {teamMembers.length === 0 ? (
                <div className="p-6 text-center text-xs text-stone-400">
                  No active team members registered yet.
                </div>
              ) : (
                teamMembers.map((member) => {
                  const isPrimaryAdmin = member.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL;
                  return (
                    <div key={member.uid} className="flex items-center justify-between p-4 hover:bg-stone-50 transition">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-orange-100 text-orange-800 rounded-full flex items-center justify-center font-bold text-sm">
                          {member.displayName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-stone-900">{member.displayName}</span>
                            {isPrimaryAdmin ? (
                              <span className="px-2 py-0.5 bg-amber-100 text-amber-800 rounded-full text-[10px] font-extrabold flex items-center gap-1">
                                <ShieldCheck className="w-3 h-3" /> Owner (Primary Admin)
                              </span>
                            ) : (
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                member.role === 'admin' ? 'bg-orange-100 text-orange-800' : 'bg-stone-100 text-stone-700'
                              }`}>
                                {member.role === 'admin' ? 'Admin' : 'Team Member'}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-stone-500 font-mono mt-0.5">{member.email}</p>
                        </div>
                      </div>

                      <div>
                        {isPrimaryAdmin ? (
                          <span className="text-[10px] font-semibold text-stone-400 italic px-3 py-1 bg-stone-100 rounded-xl">
                            Protected Owner
                          </span>
                        ) : (
                          <button
                            onClick={() => handleRemoveMember(member.uid, member.email)}
                            className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-xl border border-rose-200 transition flex items-center gap-1.5 cursor-pointer"
                          >
                            <UserX className="w-3.5 h-3.5" />
                            <span>Remove Access</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Pending Invites List */}
          <div className="bg-white p-6 rounded-3xl border border-stone-200/80 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
              <MailCheck className="w-5 h-5 text-amber-600" />
              <span>Pending Invitations ({pendingInvites.length})</span>
            </h2>

            <div className="divide-y divide-stone-100 border border-stone-200 rounded-2xl overflow-hidden">
              {pendingInvites.length === 0 ? (
                <div className="p-6 text-center text-xs text-stone-400">
                  No pending invites. All authorized members have claimed their access.
                </div>
              ) : (
                pendingInvites.map((invite) => (
                  <div key={invite.id || invite.email} className="flex items-center justify-between p-4 hover:bg-stone-50 transition">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-stone-900 font-mono">{invite.email}</span>
                        <span className="px-2 py-0.5 bg-amber-100 text-amber-800 rounded-full text-[10px] font-bold">
                          Pending ({invite.role === 'admin' ? 'Admin' : 'Member'})
                        </span>
                      </div>
                      {invite.invitedBy && (
                        <p className="text-[10px] text-stone-400 mt-0.5">Invited by: {invite.invitedBy}</p>
                      )}
                    </div>

                    <button
                      onClick={() => handleRevokeInvite(invite.email)}
                      className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-stone-500" />
                      <span>Revoke Invite</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* 4. Full Workspace Backup */}
      {activeTab === 'backup' && (
        <div className="bg-white p-6 rounded-3xl border border-stone-200/80 shadow-xs space-y-4">
          <div className="flex items-center gap-3">
            <span className="p-3 bg-amber-100 text-amber-900 rounded-2xl">
              <Download className="w-6 h-6" />
            </span>
            <div>
              <h2 className="text-base font-bold text-stone-900">Download Full Workspace Backup</h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Export every Firestore collection (Orders, Customers, Inventory, Products, Finance, Gifts, Content) as JSON
              </p>
            </div>
          </div>

          <p className="text-xs text-stone-600 leading-relaxed bg-stone-50 p-4 rounded-2xl border border-stone-200">
            Clicking the button below will securely assemble all active workspace documents from Firestore and generate a full structured JSON file for off-site backup or migration.
          </p>

          <button
            onClick={onExportFullBackup}
            className="flex items-center gap-2 px-6 py-3 bg-stone-900 hover:bg-black text-white rounded-2xl text-xs font-bold transition shadow-xs cursor-pointer"
          >
            <Download className="w-4 h-4 text-orange-400" />
            <span>Download Complete JSON Backup</span>
          </button>
        </div>
      )}
    </div>
  );
}
