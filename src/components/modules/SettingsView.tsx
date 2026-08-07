import React, { useState, useEffect } from 'react';
import { AppSettings, TeamInviteRecord, TeamMemberDoc } from '../../types';
import { useAuth, BOOTSTRAP_ADMIN_EMAIL } from '../../context/AuthContext';
import { db, DEFAULT_BUSINESS_ID } from '../../lib/firebase';
import { MODULE_ITEMS } from '../common/Sidebar';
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
  Tag,
  Save,
  Lock,
  Users,
  UserPlus,
  ShieldCheck,
  UserX,
  MailCheck,
  Phone,
  Mail,
  MapPin,
  FileText,
  Truck,
  Eye,
  EyeOff,
  Edit2,
  Check,
  X,
  RotateCcw,
  Sparkles,
  Layers,
  Sliders,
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

  const [activeTab, setActiveTab] = useState<'business' | 'dropdowns' | 'delivery' | 'navigation' | 'team' | 'backup'>('business');

  // Business Profile & Invoicing
  const [businessName, setBusinessName] = useState(settings.businessName || 'Coseli Durbar');
  const [tagline, setTagline] = useState(settings.tagline || 'Crafted Gifts & Custom Packages');
  const [logoUrl, setLogoUrl] = useState(settings.logoUrl || '');
  const [orderPrefix, setOrderPrefix] = useState(settings.orderPrefix || 'CD-');
  const [currencySymbol, setCurrencySymbol] = useState(settings.currencySymbol || 'Rs.');
  const [phone, setPhone] = useState(settings.phone || '+977 9800000000');
  const [email, setEmail] = useState(settings.email || 'coselidurbar@gmail.com');
  const [address, setAddress] = useState(settings.address || 'Kathmandu, Nepal');
  const [instagramHandle, setInstagramHandle] = useState(settings.instagramHandle || '@coselidurbar');
  const [facebookPage, setFacebookPage] = useState(settings.facebookPage || 'Coseli Durbar');
  const [whatsAppNumber, setWhatsAppNumber] = useState(settings.whatsAppNumber || '+977 9800000000');
  const [vatTaxNumber, setVatTaxNumber] = useState(settings.vatTaxNumber || '');
  const [defaultTaxPercent, setDefaultTaxPercent] = useState<number>(settings.defaultTaxPercent || 0);
  const [defaultDeliveryFee, setDefaultDeliveryFee] = useState<number>(settings.defaultDeliveryFee || 100);
  const [invoiceTerms, setInvoiceTerms] = useState(settings.invoiceTerms || 'Thank you for shopping with us! Returns or exchange requests are valid within 7 days with valid proof of purchase.');

  // Dropdown Lists State
  const [productCategories, setProductCategories] = useState<string[]>(
    settings.productCategories || ['Gift Boxes', 'Website Gifts', 'Traditional Crafts', 'Custom Combos', 'Corporate Gifts']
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
    settings.paymentMethods || ['Cash', 'Online (eSewa/Khalti)', 'Bank Transfer', 'Card', 'Fonepay']
  );
  const [orderStatuses, setOrderStatuses] = useState<string[]>(
    settings.orderStatuses || ['Pending', 'In Progress', 'Shipped', 'Delivered', 'Cancelled']
  );
  const [customerTags, setCustomerTags] = useState<string[]>(
    settings.customerTags || ['VIP', 'Repeat', 'Corporate', 'Wholesale', 'High Value', 'New']
  );
  const [taskCategories, setTaskCategories] = useState<string[]>(
    settings.taskCategories || ['Marketing', 'Production', 'Inventory', 'Finance', 'Logistics', 'Urgent']
  );
  const [unitsList, setUnitsList] = useState<string[]>(
    settings.unitsList || ['Pcs', 'Kg', 'Meters', 'Boxes', 'Sets', 'Rolls', 'Packs']
  );

  // Delivery Locations Presets
  const [deliveryLocations, setDeliveryLocations] = useState<{ name: string; cost: number }[]>(
    settings.deliveryLocations || [
      { name: 'Inside Kathmandu Valley', cost: 100 },
      { name: 'Outside Valley Courier', cost: 200 },
      { name: 'Express Same-Day Delivery', cost: 300 },
      { name: 'Store Pickup', cost: 0 },
    ]
  );
  const [newLocName, setNewLocName] = useState('');
  const [newLocCost, setNewLocCost] = useState<number>(150);

  // Hidden Modules & Custom Labels
  const [hiddenModules, setHiddenModules] = useState<string[]>(settings.hiddenModules || []);
  const [moduleCustomLabels, setModuleCustomLabels] = useState<Record<string, string>>(settings.moduleCustomLabels || {});

  // Edit Option State (for inline list editing)
  const [editingKey, setEditingKey] = useState<string | null>(null); // e.g. "productCategories-0"
  const [editingValue, setEditingValue] = useState<string>('');

  // New item input states
  const [newInputs, setNewInputs] = useState<Record<string, string>>({
    prodCat: '',
    expCat: '',
    payMethod: '',
    orderStatus: '',
    custTag: '',
    taskCat: '',
    unit: '',
  });

  // Team & Invites State
  const [teamMembers, setTeamMembers] = useState<TeamMemberDoc[]>([]);
  const [pendingInvites, setPendingInvites] = useState<TeamInviteRecord[]>([]);
  const [inviteEmailInput, setInviteEmailInput] = useState('');
  const [inviteRoleInput, setInviteRoleInput] = useState<'admin' | 'member'>('member');
  const [isSendingInvite, setIsSendingInvite] = useState(false);

  const [isSaving, setIsSaving] = useState(false);

  // Sync state when props change
  useEffect(() => {
    if (settings.businessName) setBusinessName(settings.businessName);
    if (settings.tagline) setTagline(settings.tagline);
    if (settings.logoUrl !== undefined) setLogoUrl(settings.logoUrl);
    if (settings.orderPrefix) setOrderPrefix(settings.orderPrefix);
    if (settings.currencySymbol) setCurrencySymbol(settings.currencySymbol);
    if (settings.phone) setPhone(settings.phone);
    if (settings.email) setEmail(settings.email);
    if (settings.address) setAddress(settings.address);
    if (settings.instagramHandle) setInstagramHandle(settings.instagramHandle);
    if (settings.facebookPage) setFacebookPage(settings.facebookPage);
    if (settings.whatsAppNumber) setWhatsAppNumber(settings.whatsAppNumber);
    if (settings.vatTaxNumber !== undefined) setVatTaxNumber(settings.vatTaxNumber);
    if (settings.defaultTaxPercent !== undefined) setDefaultTaxPercent(settings.defaultTaxPercent);
    if (settings.defaultDeliveryFee !== undefined) setDefaultDeliveryFee(settings.defaultDeliveryFee);
    if (settings.invoiceTerms) setInvoiceTerms(settings.invoiceTerms);
    if (settings.productCategories) setProductCategories(settings.productCategories);
    if (settings.expenseCategories) setExpenseCategories(settings.expenseCategories);
    if (settings.paymentMethods) setPaymentMethods(settings.paymentMethods);
    if (settings.orderStatuses) setOrderStatuses(settings.orderStatuses);
    if (settings.customerTags) setCustomerTags(settings.customerTags);
    if (settings.taskCategories) setTaskCategories(settings.taskCategories);
    if (settings.unitsList) setUnitsList(settings.unitsList);
    if (settings.deliveryLocations) setDeliveryLocations(settings.deliveryLocations);
    if (settings.hiddenModules) setHiddenModules(settings.hiddenModules);
    if (settings.moduleCustomLabels) setModuleCustomLabels(settings.moduleCustomLabels);
  }, [settings]);

  // Subscribe to Team Members and Invites
  useEffect(() => {
    if (!isAdmin) return;

    const teamColRef = collection(db, `businesses/${DEFAULT_BUSINESS_ID}/team`);
    const unsubTeam = onSnapshot(
      teamColRef,
      (snap) => {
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
      },
      (err) => console.warn('Error listening to team members:', err?.message || err)
    );

    const invitesColRef = collection(db, `businesses/${DEFAULT_BUSINESS_ID}/invites`);
    const unsubInvites = onSnapshot(
      invitesColRef,
      (snap) => {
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
      },
      (err) => console.warn('Error listening to invites:', err?.message || err)
    );

    return () => {
      unsubTeam();
      unsubInvites();
    };
  }, [isAdmin]);

  // Handle Invites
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

  // Save Business Info & Profile
  const handleSaveBusinessProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    await onUpdateSettings({
      businessName,
      tagline,
      logoUrl,
      orderPrefix,
      currencySymbol,
      phone,
      email,
      address,
      instagramHandle,
      facebookPage,
      whatsAppNumber,
      vatTaxNumber,
      defaultTaxPercent,
      defaultDeliveryFee,
      invoiceTerms,
    });
    setIsSaving(false);
    showToast('Business & Invoicing Settings Saved!');
  };

  // Save Dropdowns
  const handleSaveDropdowns = async () => {
    setIsSaving(true);
    await onUpdateSettings({
      productCategories,
      expenseCategories,
      paymentMethods,
      orderStatuses,
      customerTags,
      taskCategories,
      unitsList,
    });
    setIsSaving(false);
    showToast('Dropdown Lists & Categories Saved!');
  };

  // Save Delivery Presets
  const handleSaveDeliveryPresets = async () => {
    setIsSaving(true);
    await onUpdateSettings({
      deliveryLocations,
      defaultDeliveryFee,
    });
    setIsSaving(false);
    showToast('Delivery Zones & Rates Saved!');
  };

  // Save Module & Navigation Customizations
  const handleSaveNavigationSettings = async () => {
    setIsSaving(true);
    await onUpdateSettings({
      hiddenModules,
      moduleCustomLabels,
    });
    setIsSaving(false);
    showToast('Navigation & Module Settings Saved!');
  };

  // Generic List Helpers
  const handleAddOption = (list: string[], setList: (l: string[]) => void, inputKey: string) => {
    const val = (newInputs[inputKey] || '').trim();
    if (!val) return;
    if (list.includes(val)) {
      showToast('Option already exists');
      return;
    }
    setList([...list, val]);
    setNewInputs((prev) => ({ ...prev, [inputKey]: '' }));
  };

  const handleRemoveOption = (list: string[], setList: (l: string[]) => void, index: number) => {
    const updated = [...list];
    updated.splice(index, 1);
    setList(updated);
  };

  const handleStartInlineEdit = (key: string, currentValue: string) => {
    setEditingKey(key);
    setEditingValue(currentValue);
  };

  const handleSaveInlineEdit = (list: string[], setList: (l: string[]) => void, index: number) => {
    const trimmed = editingValue.trim();
    if (!trimmed) return;
    const updated = [...list];
    updated[index] = trimmed;
    setList(updated);
    setEditingKey(null);
    setEditingValue('');
  };

  // Reset to default categories
  const handleResetDefaultDropdowns = () => {
    if (confirm('Reset all dropdown options to original recommended defaults?')) {
      setProductCategories(['Gift Boxes', 'Website Gifts', 'Traditional Crafts', 'Custom Combos', 'Corporate Gifts']);
      setExpenseCategories([
        'Raw Materials',
        'Packaging',
        'Marketing/Ads',
        'Delivery/Shipping',
        'Tools & Equipment',
        'Rent/Utilities',
        'Platform/Software Fees',
        'Other',
      ]);
      setPaymentMethods(['Cash', 'Online (eSewa/Khalti)', 'Bank Transfer', 'Card', 'Fonepay']);
      setOrderStatuses(['Pending', 'In Progress', 'Shipped', 'Delivered', 'Cancelled']);
      setCustomerTags(['VIP', 'Repeat', 'Corporate', 'Wholesale', 'High Value', 'New']);
      setTaskCategories(['Marketing', 'Production', 'Inventory', 'Finance', 'Logistics', 'Urgent']);
      setUnitsList(['Pcs', 'Kg', 'Meters', 'Boxes', 'Sets', 'Rolls', 'Packs']);
      showToast('Reset to default category lists. Click "Save All Lists" to commit changes.');
    }
  };

  // Delivery Zone Helpers
  const handleAddDeliveryZone = () => {
    if (!newLocName.trim()) return;
    setDeliveryLocations([...deliveryLocations, { name: newLocName.trim(), cost: Number(newLocCost) || 0 }]);
    setNewLocName('');
    setNewLocCost(100);
  };

  const handleRemoveDeliveryZone = (index: number) => {
    const updated = [...deliveryLocations];
    updated.splice(index, 1);
    setDeliveryLocations(updated);
  };

  // Navigation Module Toggles
  const handleToggleModuleVisibility = (moduleId: string) => {
    if (moduleId === 'settings' || moduleId === 'dashboard') {
      showToast('Core modules (Dashboard, Settings) cannot be hidden.');
      return;
    }
    if (hiddenModules.includes(moduleId)) {
      setHiddenModules(hiddenModules.filter((id) => id !== moduleId));
    } else {
      setHiddenModules([...hiddenModules, moduleId]);
    }
  };

  const handleCustomLabelChange = (moduleId: string, newLabel: string) => {
    setModuleCustomLabels((prev) => ({
      ...prev,
      [moduleId]: newLabel,
    }));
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
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-stone-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-[#FF6D00]/10 text-[#FF6D00] rounded-xl font-bold">
              <Settings className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-stone-900">Workspace Settings & Customization</h1>
          </div>
          <p className="text-xs text-stone-500 mt-1">
            Easily modify, add, or remove business information, dropdown choices, delivery rates, and module labels without coding.
          </p>
        </div>

        {/* Section Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 bg-stone-100 p-1.5 rounded-2xl">
          <button
            onClick={() => setActiveTab('business')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'business' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Building className="w-3.5 h-3.5 text-orange-600" />
            <span>Business Profile</span>
          </button>
          <button
            onClick={() => setActiveTab('dropdowns')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'dropdowns' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Tag className="w-3.5 h-3.5 text-orange-600" />
            <span>Dropdown Options</span>
          </button>
          <button
            onClick={() => setActiveTab('delivery')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'delivery' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Truck className="w-3.5 h-3.5 text-orange-600" />
            <span>Delivery Rates</span>
          </button>
          <button
            onClick={() => setActiveTab('navigation')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'navigation' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Sliders className="w-3.5 h-3.5 text-orange-600" />
            <span>Modules & Sidebar</span>
          </button>
          <button
            onClick={() => setActiveTab('team')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'team' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Users className="w-3.5 h-3.5 text-orange-600" />
            <span>Team & Access</span>
          </button>
          <button
            onClick={() => setActiveTab('backup')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'backup' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Download className="w-3.5 h-3.5 text-orange-600" />
            <span>JSON Backup</span>
          </button>
        </div>
      </div>

      {/* 1. Business Profile & Branding */}
      {activeTab === 'business' && (
        <form onSubmit={handleSaveBusinessProfile} className="bg-white p-6 rounded-3xl border border-stone-200/80 shadow-xs space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-stone-100">
            <div>
              <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
                <Building className="w-4 h-4 text-[#FF6D00]" />
                <span>Business Identity, Branding & Contact Profile</span>
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                These details populate receipts, invoices, export reports, and header navigation logo.
              </p>
            </div>

            <button
              type="submit"
              disabled={isSaving}
              className="flex items-center gap-2 px-6 py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-2xl text-xs font-bold transition shadow-xs cursor-pointer active:scale-95"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'Saving...' : 'Save Profile Settings'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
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
              <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">Business Tagline</label>
              <input
                type="text"
                placeholder="e.g. Crafted Gifts & Custom Combos"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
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
              <p className="text-[10px] text-stone-400 mt-1">Orders format as {orderPrefix}101, {orderPrefix}102, etc.</p>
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
              <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">Phone Number</label>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  placeholder="+977 9800000000"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:ring-2 focus:ring-orange-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">Support Email</label>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  type="email"
                  placeholder="info@domain.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:ring-2 focus:ring-orange-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">Location / Address</label>
              <div className="relative">
                <MapPin className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  placeholder="Kathmandu, Nepal"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:ring-2 focus:ring-orange-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">Instagram Handle</label>
              <input
                type="text"
                placeholder="@coselidurbar"
                value={instagramHandle}
                onChange={(e) => setInstagramHandle(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:ring-2 focus:ring-orange-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">WhatsApp Business #</label>
              <input
                type="text"
                placeholder="+977 9800000000"
                value={whatsAppNumber}
                onChange={(e) => setWhatsAppNumber(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:ring-2 focus:ring-orange-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">VAT / PAN Registration #</label>
              <input
                type="text"
                placeholder="e.g. 609823123"
                value={vatTaxNumber}
                onChange={(e) => setVatTaxNumber(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:ring-2 focus:ring-orange-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">Default Tax %</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                placeholder="e.g. 13 for VAT"
                value={defaultTaxPercent}
                onChange={(e) => setDefaultTaxPercent(parseFloat(e.target.value) || 0)}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:ring-2 focus:ring-orange-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">Logo URL (Optional)</label>
              <input
                type="url"
                placeholder="https://domain.com/logo.png"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:ring-2 focus:ring-orange-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">Receipt & Invoice Terms / Footer Note</label>
            <textarea
              rows={2}
              value={invoiceTerms}
              onChange={(e) => setInvoiceTerms(e.target.value)}
              className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:ring-2 focus:ring-orange-500 focus:outline-none"
            />
          </div>
        </form>
      )}

      {/* 2. Dropdown Lists Manager with Inline Editing */}
      {activeTab === 'dropdowns' && (
        <div className="bg-white p-6 rounded-3xl border border-stone-200/80 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
            <div>
              <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
                <Tag className="w-4 h-4 text-[#FF6D00]" />
                <span>Editable Dropdown Choices & Custom Tags</span>
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Add new options, click the edit icon to rename inline, or click × to delete any choice across your forms.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetDefaultDropdowns}
                className="px-3.5 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-2xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Defaults</span>
              </button>

              <button
                type="button"
                onClick={handleSaveDropdowns}
                disabled={isSaving}
                className="flex items-center gap-2 px-5 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-2xl text-xs font-bold transition shadow-xs cursor-pointer active:scale-95"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSaving ? 'Saving...' : 'Save All Lists'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* 1. Product Categories */}
            {renderCategoryBox(
              'Product Categories',
              productCategories,
              setProductCategories,
              'prodCat',
              'New Product Category'
            )}

            {/* 2. Expense Categories */}
            {renderCategoryBox(
              'Expense Categories',
              expenseCategories,
              setExpenseCategories,
              'expCat',
              'New Expense Category'
            )}

            {/* 3. Payment Methods */}
            {renderCategoryBox(
              'Payment Methods',
              paymentMethods,
              setPaymentMethods,
              'payMethod',
              'New Payment Method'
            )}

            {/* 4. Order Statuses */}
            {renderCategoryBox(
              'Order Status Labels',
              orderStatuses,
              setOrderStatuses,
              'orderStatus',
              'New Order Status'
            )}

            {/* 5. Customer Tags */}
            {renderCategoryBox(
              'Customer Tags & Badges',
              customerTags,
              setCustomerTags,
              'custTag',
              'New Customer Tag'
            )}

            {/* 6. Task Categories */}
            {renderCategoryBox(
              'Checklist / Task Categories',
              taskCategories,
              setTaskCategories,
              'taskCat',
              'New Task Category'
            )}

            {/* 7. Inventory Units */}
            {renderCategoryBox(
              'Stock Measurement Units',
              unitsList,
              setUnitsList,
              'unit',
              'New Stock Unit'
            )}
          </div>
        </div>
      )}

      {/* 3. Delivery Rates & Location Presets */}
      {activeTab === 'delivery' && (
        <div className="bg-white p-6 rounded-3xl border border-stone-200/80 shadow-xs space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-stone-100">
            <div>
              <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#FF6D00]" />
                <span>Delivery Zones & Rate Presets</span>
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Configure standard shipping charges for Kathmandu Valley, Outside Courier, or Custom Zones.
              </p>
            </div>

            <button
              onClick={handleSaveDeliveryPresets}
              disabled={isSaving}
              className="flex items-center gap-2 px-5 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-2xl text-xs font-bold transition shadow-xs cursor-pointer active:scale-95"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? 'Saving...' : 'Save Delivery Rates'}</span>
            </button>
          </div>

          <div className="space-y-4 max-w-2xl">
            {/* Add Zone Form */}
            <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200 flex flex-col sm:flex-row items-center gap-3">
              <input
                type="text"
                placeholder="Zone Name (e.g. Inside Valley, Pokhara Courier)"
                value={newLocName}
                onChange={(e) => setNewLocName(e.target.value)}
                className="flex-1 px-3.5 py-2 bg-white border border-stone-200 rounded-xl text-xs focus:ring-2 focus:ring-orange-500 focus:outline-none"
              />
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <span className="text-xs font-bold text-stone-600">{currencySymbol}</span>
                <input
                  type="number"
                  min="0"
                  placeholder="100"
                  value={newLocCost}
                  onChange={(e) => setNewLocCost(parseFloat(e.target.value) || 0)}
                  className="w-24 px-3 py-2 bg-white border border-stone-200 rounded-xl text-xs focus:ring-2 focus:ring-orange-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddDeliveryZone}
                  className="px-4 py-2 bg-stone-900 hover:bg-black text-white rounded-xl text-xs font-bold transition cursor-pointer shrink-0"
                >
                  Add Zone
                </button>
              </div>
            </div>

            {/* List of Delivery Zones */}
            <div className="divide-y divide-stone-100 border border-stone-200 rounded-2xl overflow-hidden">
              {deliveryLocations.map((loc, idx) => (
                <div key={idx} className="flex items-center justify-between p-3.5 bg-white hover:bg-stone-50 transition">
                  <div className="flex items-center gap-3">
                    <span className="p-2 bg-orange-50 text-[#FF6D00] rounded-xl font-bold">
                      <Truck className="w-4 h-4" />
                    </span>
                    <div>
                      <h4 className="text-xs font-bold text-stone-900">{loc.name}</h4>
                      <p className="text-[11px] text-stone-500 font-semibold">
                        Standard Fee: {currencySymbol} {loc.cost}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveDeliveryZone(idx)}
                    className="p-1.5 text-stone-400 hover:text-rose-600 rounded-lg transition"
                    title="Delete Zone"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 4. Modules & Navigation Customization */}
      {activeTab === 'navigation' && (
        <div className="bg-white p-6 rounded-3xl border border-stone-200/80 shadow-xs space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-stone-100">
            <div>
              <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#FF6D00]" />
                <span>Workspace Modules & Navigation Customizer</span>
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Toggle modules on or off to clean up your sidebar, or edit display names to match your business terminology.
              </p>
            </div>

            <button
              onClick={handleSaveNavigationSettings}
              disabled={isSaving}
              className="flex items-center gap-2 px-5 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-2xl text-xs font-bold transition shadow-xs cursor-pointer active:scale-95"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? 'Saving...' : 'Save Navigation Customizations'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {MODULE_ITEMS.map((item) => {
              const isHidden = hiddenModules.includes(item.id);
              const isCoreLocked = item.id === 'dashboard' || item.id === 'settings';
              const currentLabel = moduleCustomLabels[item.id] || item.label;

              return (
                <div
                  key={item.id}
                  className={`p-4 rounded-2xl border transition flex items-center justify-between gap-3 ${
                    isHidden
                      ? 'bg-stone-50 border-stone-200/60 opacity-60'
                      : 'bg-white border-stone-200 shadow-2xs'
                  }`}
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <span className="text-xl shrink-0">{item.emoji}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold text-stone-400 uppercase tracking-wider">{item.group}</span>
                        {isHidden && (
                          <span className="px-2 py-0.2 bg-stone-200 text-stone-600 rounded-md text-[9px] font-bold">
                            Hidden from Sidebar
                          </span>
                        )}
                      </div>
                      <input
                        type="text"
                        value={currentLabel}
                        onChange={(e) => handleCustomLabelChange(item.id, e.target.value)}
                        placeholder={item.label}
                        className="w-full mt-1 px-2.5 py-1 bg-stone-50 border border-stone-200 rounded-lg text-xs font-bold text-stone-900 focus:bg-white focus:ring-1 focus:ring-orange-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  {!isCoreLocked && (
                    <button
                      type="button"
                      onClick={() => handleToggleModuleVisibility(item.id)}
                      className={`p-2 rounded-xl text-xs font-bold transition flex items-center gap-1 shrink-0 ${
                        isHidden
                          ? 'bg-stone-200 text-stone-700 hover:bg-stone-300'
                          : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      }`}
                      title={isHidden ? 'Click to show module in sidebar' : 'Click to hide module from sidebar'}
                    >
                      {isHidden ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      <span className="hidden sm:inline">{isHidden ? 'Hidden' : 'Visible'}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. Team & Access Control Tab */}
      {activeTab === 'team' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-3xl border border-stone-200/80 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-[#FF6D00]" />
              <span>Invite New Teammate</span>
            </h2>
            <p className="text-xs text-stone-500">
              Only invited email addresses will be permitted to create an account and access workspace data.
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

          <div className="bg-white p-6 rounded-3xl border border-stone-200/80 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
              <Users className="w-5 h-5 text-[#FF6D00]" />
              <span>Active Team Members ({teamMembers.length})</span>
            </h2>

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

      {/* 6. Full Workspace Backup */}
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
            className="flex items-center gap-2 px-6 py-3 bg-stone-900 hover:bg-black text-white rounded-2xl text-xs font-bold transition shadow-xs cursor-pointer active:scale-95"
          >
            <Download className="w-4 h-4 text-orange-400" />
            <span>Download Complete JSON Backup</span>
          </button>
        </div>
      )}
    </div>
  );

  // Helper renderer for Category/Dropdown Option Boxes
  function renderCategoryBox(
    title: string,
    list: string[],
    setList: (l: string[]) => void,
    inputKey: string,
    placeholder: string
  ) {
    return (
      <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-stone-800">{title}</h3>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder={placeholder}
            value={newInputs[inputKey] || ''}
            onChange={(e) => setNewInputs({ ...newInputs, [inputKey]: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddOption(list, setList, inputKey);
              }
            }}
            className="flex-1 px-3 py-1.5 bg-white border border-stone-200 rounded-xl text-xs focus:ring-2 focus:ring-orange-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => handleAddOption(list, setList, inputKey)}
            className="px-3 py-1.5 bg-stone-900 hover:bg-black text-white rounded-xl text-xs font-bold transition cursor-pointer"
          >
            Add
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-1">
          {list.map((item, idx) => {
            const isEditingThis = editingKey === `${inputKey}-${idx}`;
            return (
              <span
                key={idx}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-stone-200 rounded-xl text-xs font-medium text-stone-800 shadow-2xs"
              >
                {isEditingThis ? (
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={editingValue}
                      onChange={(e) => setEditingValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleSaveInlineEdit(list, setList, idx);
                        }
                      }}
                      className="w-24 px-1.5 py-0.5 bg-stone-100 border border-orange-500 rounded text-xs font-bold text-stone-900 focus:outline-none"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveInlineEdit(list, setList, idx)}
                      className="text-emerald-600 hover:text-emerald-800 font-bold"
                      title="Save"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingKey(null)}
                      className="text-stone-400 hover:text-stone-600 font-bold"
                      title="Cancel"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <>
                    <span>{item}</span>
                    <button
                      type="button"
                      onClick={() => handleStartInlineEdit(`${inputKey}-${idx}`, item)}
                      className="text-stone-400 hover:text-stone-700"
                      title="Rename item inline"
                    >
                      <Edit2 className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveOption(list, setList, idx)}
                      className="text-stone-300 hover:text-rose-600 font-bold"
                      title="Remove item"
                    >
                      ×
                    </button>
                  </>
                )}
              </span>
            );
          })}
        </div>
      </div>
    );
  }
}
