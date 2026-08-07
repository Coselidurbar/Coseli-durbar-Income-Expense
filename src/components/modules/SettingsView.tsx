import React, { useState, useEffect } from 'react';
import {
  AppSettings,
  TeamInviteRecord,
  TeamMemberDoc,
  AlertThresholds,
  StatusStageItem,
  DashboardWidgetItem,
  CustomFieldDef,
} from '../../types';
import {
  getAlertThresholds,
  getStatusStages,
  getDashboardWidgets,
  getCustomFields,
  DEFAULT_STATUS_STAGES,
  DEFAULT_DASHBOARD_WIDGETS,
} from '../../utils/settingsDefaults';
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
  AlertTriangle,
  LayoutGrid,
  FormInput,
  ArrowUp,
  ArrowDown,
  Info,
  HelpCircle,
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

  const [activeTab, setActiveTab] = useState<
    | 'business'
    | 'dropdowns'
    | 'delivery'
    | 'navigation'
    | 'alerts'
    | 'stages'
    | 'widgets'
    | 'customFields'
    | 'team'
    | 'backup'
  >('business');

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

  // 1. Alert Thresholds State
  const [alertThresholds, setAlertThresholds] = useState<AlertThresholds>(() => getAlertThresholds(settings));

  // 2. Status & Stages State
  const [statusStages, setStatusStages] = useState<Record<string, StatusStageItem[]>>(() => {
    const map: Record<string, StatusStageItem[]> = {};
    Object.keys(DEFAULT_STATUS_STAGES).forEach((k) => {
      map[k] = getStatusStages(settings, k);
    });
    return map;
  });
  const [selectedStageModule, setSelectedStageModule] = useState<string>('orderStatus');
  const [isAddStageModalOpen, setIsAddStageModalOpen] = useState(false);
  const [editingStage, setEditingStage] = useState<StatusStageItem | null>(null);
  const [stageFormLabel, setStageFormLabel] = useState('');
  const [stageFormColor, setStageFormColor] = useState('#3b82f6');
  const [deleteStageConfirm, setDeleteStageConfirm] = useState<{ moduleKey: string; stageId: string; label: string } | null>(null);

  // 3. Dashboard Widgets State
  const [dashboardWidgets, setDashboardWidgets] = useState<DashboardWidgetItem[]>(() => getDashboardWidgets(settings));

  // 4. Custom Fields State
  const [customFields, setCustomFields] = useState<Record<string, CustomFieldDef[]>>(() => {
    const map: Record<string, CustomFieldDef[]> = {};
    const modules = ['orders', 'products', 'customers', 'inventory', 'giftIdeas', 'digitalGifts', 'suppliers', 'collaborators'];
    modules.forEach((m) => {
      map[m] = getCustomFields(settings, m);
    });
    return map;
  });
  const [selectedCFModule, setSelectedCFModule] = useState<string>('orders');
  const [isCFModalOpen, setIsCFModalOpen] = useState(false);
  const [editingCF, setEditingCF] = useState<CustomFieldDef | null>(null);
  const [cfLabel, setCfLabel] = useState('');
  const [cfType, setCfType] = useState<'text' | 'number' | 'date' | 'boolean' | 'select'>('text');
  const [cfRequired, setCfRequired] = useState(false);
  const [cfOptionsStr, setCfOptionsStr] = useState('');
  const [deleteCFConfirm, setDeleteCFConfirm] = useState<{ moduleKey: string; fieldId: string; label: string } | null>(null);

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
    if (settings.alertThresholds) setAlertThresholds(getAlertThresholds(settings));
    if (settings.statusStages) {
      const map: Record<string, StatusStageItem[]> = {};
      Object.keys(DEFAULT_STATUS_STAGES).forEach((k) => {
        map[k] = getStatusStages(settings, k);
      });
      setStatusStages(map);
    }
    if (settings.dashboardWidgets) setDashboardWidgets(getDashboardWidgets(settings));
    if (settings.customFields) {
      const map: Record<string, CustomFieldDef[]> = {};
      const modules = ['orders', 'products', 'customers', 'inventory', 'giftIdeas', 'digitalGifts', 'suppliers', 'collaborators'];
      modules.forEach((m) => {
        map[m] = getCustomFields(settings, m);
      });
      setCustomFields(map);
    }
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

  // 1. Alert Thresholds Handler
  const handleSaveAlertThresholds = async () => {
    setIsSaving(true);
    try {
      await onUpdateSettings({ alertThresholds });
      showToast('Alert Thresholds saved successfully!');
    } catch (err) {
      showToast('Failed to save Alert Thresholds.');
    } finally {
      setIsSaving(false);
    }
  };

  // 2. Status & Stages Handlers
  const handleSaveStatusStages = async () => {
    setIsSaving(true);
    try {
      await onUpdateSettings({ statusStages });
      showToast('Workflow Stages & Statuses saved successfully!');
    } catch (err) {
      showToast('Failed to save Workflow Stages.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleMoveStage = (moduleKey: string, index: number, direction: 'up' | 'down') => {
    const list = [...(statusStages[moduleKey] || [])];
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= list.length) return;

    const temp = list[index];
    list[index] = list[targetIdx];
    list[targetIdx] = temp;

    list.forEach((item, i) => { item.order = i; });
    setStatusStages({ ...statusStages, [moduleKey]: list });
  };

  const handleSaveStageModal = () => {
    if (!stageFormLabel.trim()) {
      showToast('Stage label is required.');
      return;
    }
    const moduleKey = selectedStageModule;
    const list = [...(statusStages[moduleKey] || [])];

    if (editingStage) {
      const updated = list.map((st) =>
        st.id === editingStage.id ? { ...st, label: stageFormLabel.trim(), color: stageFormColor } : st
      );
      setStatusStages({ ...statusStages, [moduleKey]: updated });
      showToast(`Updated stage "${stageFormLabel.trim()}"`);
    } else {
      const newStage: StatusStageItem = {
        id: stageFormLabel.trim(),
        label: stageFormLabel.trim(),
        color: stageFormColor,
        order: list.length,
      };
      setStatusStages({ ...statusStages, [moduleKey]: [...list, newStage] });
      showToast(`Added stage "${stageFormLabel.trim()}"`);
    }

    setIsAddStageModalOpen(false);
    setEditingStage(null);
    setStageFormLabel('');
    setStageFormColor('#3b82f6');
  };

  const handleDeleteStage = (moduleKey: string, stageId: string) => {
    const list = (statusStages[moduleKey] || []).filter((s) => s.id !== stageId);
    list.forEach((item, i) => { item.order = i; });
    setStatusStages({ ...statusStages, [moduleKey]: list });
    setDeleteStageConfirm(null);
    showToast('Stage removed. Click "Save Workflow Stages" to commit changes.');
  };

  // 3. Dashboard Widgets Handlers
  const handleSaveDashboardWidgets = async () => {
    setIsSaving(true);
    try {
      await onUpdateSettings({ dashboardWidgets });
      showToast('Dashboard Widget layout saved successfully!');
    } catch (err) {
      showToast('Failed to save Dashboard Widget layout.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleMoveWidget = (index: number, direction: 'up' | 'down') => {
    const list = [...dashboardWidgets];
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= list.length) return;

    const temp = list[index];
    list[index] = list[targetIdx];
    list[targetIdx] = temp;

    list.forEach((w, i) => { w.order = i; });
    setDashboardWidgets(list);
  };

  const handleToggleWidgetVisible = (widgetId: string) => {
    const updated = dashboardWidgets.map((w) =>
      w.widgetId === widgetId ? { ...w, visible: !w.visible } : w
    );
    setDashboardWidgets(updated);
  };

  // 4. Custom Fields Handlers
  const handleSaveCustomFields = async () => {
    setIsSaving(true);
    try {
      await onUpdateSettings({ customFields });
      showToast('Custom Fields configuration saved successfully!');
    } catch (err) {
      showToast('Failed to save Custom Fields configuration.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleMoveCF = (moduleKey: string, index: number, direction: 'up' | 'down') => {
    const list = [...(customFields[moduleKey] || [])];
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= list.length) return;

    const temp = list[index];
    list[index] = list[targetIdx];
    list[targetIdx] = temp;

    list.forEach((f, i) => { f.order = i; });
    setCustomFields({ ...customFields, [moduleKey]: list });
  };

  const handleSaveCFModal = () => {
    if (!cfLabel.trim()) {
      showToast('Field label is required.');
      return;
    }
    const moduleKey = selectedCFModule;
    const list = [...(customFields[moduleKey] || [])];

    const optionsList = cfType === 'select'
      ? cfOptionsStr.split(',').map((o) => o.trim()).filter(Boolean)
      : undefined;

    if (editingCF) {
      const updated = list.map((f) =>
        f.fieldId === editingCF.fieldId
          ? {
              ...f,
              label: cfLabel.trim(),
              type: cfType,
              required: cfRequired,
              options: optionsList,
            }
          : f
      );
      setCustomFields({ ...customFields, [moduleKey]: updated });
      showToast(`Updated custom field "${cfLabel.trim()}"`);
    } else {
      const generatedId = cfLabel.toLowerCase().trim().replace(/[^a-z0-9]/g, '_');
      const uniqueId = list.some((f) => f.fieldId === generatedId)
        ? `${generatedId}_${Date.now().toString().slice(-4)}`
        : generatedId;

      const newCF: CustomFieldDef = {
        fieldId: uniqueId,
        label: cfLabel.trim(),
        type: cfType,
        required: cfRequired,
        options: optionsList,
        order: list.length,
      };
      setCustomFields({ ...customFields, [moduleKey]: [...list, newCF] });
      showToast(`Added custom field "${cfLabel.trim()}"`);
    }

    setIsCFModalOpen(false);
    setEditingCF(null);
    setCfLabel('');
    setCfType('text');
    setCfRequired(false);
    setCfOptionsStr('');
  };

  const handleDeleteCF = (moduleKey: string, fieldId: string) => {
    const list = (customFields[moduleKey] || []).filter((f) => f.fieldId !== fieldId);
    list.forEach((f, i) => { f.order = i; });
    setCustomFields({ ...customFields, [moduleKey]: list });
    setDeleteCFConfirm(null);
    showToast('Custom field removed. Existing record data is retained in database.');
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
            onClick={() => setActiveTab('alerts')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'alerts' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5 text-orange-600" />
            <span>Alert Thresholds</span>
          </button>
          <button
            onClick={() => setActiveTab('stages')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'stages' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-orange-600" />
            <span>Status & Stages</span>
          </button>
          <button
            onClick={() => setActiveTab('widgets')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'widgets' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5 text-orange-600" />
            <span>Dashboard Widgets</span>
          </button>
          <button
            onClick={() => setActiveTab('customFields')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'customFields' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <FormInput className="w-3.5 h-3.5 text-orange-600" />
            <span>Custom Fields</span>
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

      {/* ALERT THRESHOLDS TAB */}
      {activeTab === 'alerts' && (
        <form onSubmit={(e) => { e.preventDefault(); handleSaveAlertThresholds(); }} className="bg-white p-6 rounded-3xl border border-stone-200/80 shadow-xs space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-stone-100">
            <div>
              <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#FF6D00]" />
                <span>Alert & Performance Thresholds</span>
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Configure automated warnings, low-stock triggers, slow-mover timing, and overdue order limits across the workspace.
              </p>
            </div>
            <button
              type="submit"
              disabled={isSaving}
              className="bg-[#FF6D00] hover:bg-[#E66200] disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer flex items-center gap-1.5 px-4 py-2"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? 'Saving...' : 'Save Alert Thresholds'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-2">
              <label className="block text-xs font-bold text-stone-900">
                Low Stock Buffer (default)
              </label>
              <p className="text-[11px] text-stone-500">
                Used as default Reorder Level suggestion when adding new Inventory items (existing per-item Reorder Level still overrides this).
              </p>
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="number"
                  min="0"
                  value={alertThresholds.lowStockBuffer}
                  onChange={(e) => setAlertThresholds({ ...alertThresholds, lowStockBuffer: Number(e.target.value) || 0 })}
                  className="w-32 px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs font-bold text-stone-900 focus:ring-2 focus:ring-orange-500"
                />
                <span className="text-xs font-medium text-stone-500">Units</span>
              </div>
            </div>

            <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-2">
              <label className="block text-xs font-bold text-stone-900">
                Overdue Order Threshold (days)
              </label>
              <p className="text-[11px] text-stone-500">
                Number of days past Delivery Date before an order counts as "overdue" in the Dashboard alerts strip. Default 0 (day after delivery date).
              </p>
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="number"
                  min="0"
                  value={alertThresholds.overdueOrderDays}
                  onChange={(e) => setAlertThresholds({ ...alertThresholds, overdueOrderDays: Number(e.target.value) || 0 })}
                  className="w-32 px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs font-bold text-stone-900 focus:ring-2 focus:ring-orange-500"
                />
                <span className="text-xs font-medium text-stone-500">Days</span>
              </div>
            </div>

            <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-2">
              <label className="block text-xs font-bold text-stone-900">
                Unpaid Order Threshold (days)
              </label>
              <p className="text-[11px] text-stone-500">
                Number of days an order stays Unpaid before it triggers the Dashboard alert. Default 3.
              </p>
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="number"
                  min="0"
                  value={alertThresholds.unpaidOrderDays}
                  onChange={(e) => setAlertThresholds({ ...alertThresholds, unpaidOrderDays: Number(e.target.value) || 0 })}
                  className="w-32 px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs font-bold text-stone-900 focus:ring-2 focus:ring-orange-500"
                />
                <span className="text-xs font-medium text-stone-500">Days</span>
              </div>
            </div>

            <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-2">
              <label className="block text-xs font-bold text-stone-900">
                Slow Mover Threshold (days)
              </label>
              <p className="text-[11px] text-stone-500">
                Number of days with zero or low sales before a product appears in the "Slow Movers" watchlist. Default 60.
              </p>
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="number"
                  min="1"
                  value={alertThresholds.slowMoverDays}
                  onChange={(e) => setAlertThresholds({ ...alertThresholds, slowMoverDays: Number(e.target.value) || 30 })}
                  className="w-32 px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs font-bold text-stone-900 focus:ring-2 focus:ring-orange-500"
                />
                <span className="text-xs font-medium text-stone-500">Days</span>
              </div>
            </div>

            <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-2 md:col-span-2">
              <label className="block text-xs font-bold text-stone-900">
                Low Margin Alert (%)
              </label>
              <p className="text-[11px] text-stone-500">
                If a product's Profit Margin % or an order's implied margin falls below this number, flag it with a small warning badge on that record. Default 20.
              </p>
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={alertThresholds.lowMarginPercent}
                  onChange={(e) => setAlertThresholds({ ...alertThresholds, lowMarginPercent: Number(e.target.value) || 0 })}
                  className="w-32 px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs font-bold text-stone-900 focus:ring-2 focus:ring-orange-500"
                />
                <span className="text-xs font-medium text-stone-500">% Profit Margin</span>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* STATUS & STAGES TAB */}
      {activeTab === 'stages' && (
        <div className="bg-white p-6 rounded-3xl border border-stone-200/80 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
            <div>
              <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#FF6D00]" />
                <span>Workflow Stages & Status Pipelines</span>
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Customize workflow stages, colors, and order for Kanban boards, badges, and filters across modules.
              </p>
            </div>
            <button
              onClick={handleSaveStatusStages}
              disabled={isSaving}
              className="bg-[#FF6D00] hover:bg-[#E66200] disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer flex items-center gap-1.5 px-4 py-2 shrink-0 self-start sm:self-auto"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? 'Saving...' : 'Save Workflow Stages'}</span>
            </button>
          </div>

          {/* Module Pipeline Selector */}
          <div className="flex flex-wrap items-center gap-2 border-b border-stone-200 pb-3">
            {[
              { id: 'orderStatus', name: 'Order Status' },
              { id: 'paymentStatus', name: 'Payment Status' },
              { id: 'contentPlannerTypes', name: 'Content Planner Types' },
              { id: 'checklistStatus', name: 'Checklist Status' },
              { id: 'digitalGiftTiers', name: 'Digital Gift Tiers' },
              { id: 'giftIdeaStatus', name: 'Gift Idea Status' },
              { id: 'returnsStatus', name: 'Returns & Feedback' },
            ].map((m) => (
              <button
                key={m.id}
                onClick={() => setSelectedStageModule(m.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  selectedStageModule === m.id
                    ? 'bg-stone-900 text-white shadow-xs'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                {m.name}
              </button>
            ))}
          </div>

          {/* Stage List for Selected Module */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-stone-700">
                Current Stages for Pipeline
              </h3>
              <button
                onClick={() => {
                  setEditingStage(null);
                  setStageFormLabel('');
                  setStageFormColor('#3b82f6');
                  setIsAddStageModalOpen(true);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-stone-900 hover:bg-black text-white text-xs font-bold rounded-xl transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-orange-400" />
                <span>Add New Stage</span>
              </button>
            </div>

            <div className="space-y-2">
              {(statusStages[selectedStageModule] || []).map((stage, idx, arr) => (
                <div
                  key={stage.id}
                  className="flex items-center justify-between p-3 bg-stone-50 border border-stone-200/80 rounded-2xl"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveStage(selectedStageModule, idx, 'up')}
                        className="p-1 hover:bg-stone-200 disabled:opacity-30 rounded text-stone-600 cursor-pointer"
                        title="Move Up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === arr.length - 1}
                        onClick={() => handleMoveStage(selectedStageModule, idx, 'down')}
                        className="p-1 hover:bg-stone-200 disabled:opacity-30 rounded text-stone-600 cursor-pointer"
                        title="Move Down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <span
                      className="px-3 py-1 rounded-full text-xs font-bold text-white shadow-2xs"
                      style={{ backgroundColor: stage.color }}
                    >
                      {stage.label}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingStage(stage);
                        setStageFormLabel(stage.label);
                        setStageFormColor(stage.color);
                        setIsAddStageModalOpen(true);
                      }}
                      className="p-1.5 hover:bg-stone-200 rounded-lg text-stone-600 transition cursor-pointer"
                      title="Edit Stage"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteStageConfirm({ moduleKey: selectedStageModule, stageId: stage.id, label: stage.label })}
                      className="p-1.5 hover:bg-red-50 text-stone-400 hover:text-red-600 rounded-lg transition cursor-pointer"
                      title="Delete Stage"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* DASHBOARD WIDGETS TAB */}
      {activeTab === 'widgets' && (
        <div className="bg-white p-6 rounded-3xl border border-stone-200/80 shadow-xs space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-stone-100">
            <div>
              <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
                <LayoutGrid className="w-4 h-4 text-[#FF6D00]" />
                <span>Dashboard Widgets & Section Layout</span>
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Toggle widget visibility and reorder how sections render on the Dashboard overview.
              </p>
            </div>
            <button
              onClick={handleSaveDashboardWidgets}
              disabled={isSaving}
              className="bg-[#FF6D00] hover:bg-[#E66200] disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer flex items-center gap-1.5 px-4 py-2"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? 'Saving...' : 'Save Widget Layout'}</span>
            </button>
          </div>

          <div className="space-y-2">
            {dashboardWidgets.map((widget, idx) => (
              <div
                key={widget.widgetId}
                className={`flex items-center justify-between p-3.5 rounded-2xl border transition ${
                  widget.visible
                    ? 'bg-white border-stone-200 shadow-2xs'
                    : 'bg-stone-50 border-stone-200/60 opacity-60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveWidget(idx, 'up')}
                      className="p-1 hover:bg-stone-100 disabled:opacity-30 rounded text-stone-600 cursor-pointer"
                      title="Move Up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === dashboardWidgets.length - 1}
                      onClick={() => handleMoveWidget(idx, 'down')}
                      className="p-1 hover:bg-stone-100 disabled:opacity-30 rounded text-stone-600 cursor-pointer"
                      title="Move Down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <span className="text-xs font-bold text-stone-900">{widget.label}</span>
                </div>

                <button
                  type="button"
                  onClick={() => handleToggleWidgetVisible(widget.widgetId)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    widget.visible
                      ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      : 'bg-stone-200 text-stone-600 hover:bg-stone-300'
                  }`}
                >
                  {widget.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>{widget.visible ? 'Visible' : 'Hidden'}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CUSTOM FIELDS TAB */}
      {activeTab === 'customFields' && (
        <div className="bg-white p-6 rounded-3xl border border-stone-200/80 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
            <div>
              <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
                <FormInput className="w-4 h-4 text-[#FF6D00]" />
                <span>Custom Workspace Fields Manager</span>
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Define custom input fields for any module. These fields appear automatically in Add/Edit modals and record cards.
              </p>
            </div>
            <button
              onClick={handleSaveCustomFields}
              disabled={isSaving}
              className="bg-[#FF6D00] hover:bg-[#E66200] disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer flex items-center gap-1.5 px-4 py-2 shrink-0 self-start sm:self-auto"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? 'Saving...' : 'Save Custom Fields Config'}</span>
            </button>
          </div>

          {/* Module Picker */}
          <div className="flex flex-wrap items-center gap-2 border-b border-stone-200 pb-3">
            {[
              { id: 'orders', name: 'Orders' },
              { id: 'products', name: 'Products' },
              { id: 'customers', name: 'Customers' },
              { id: 'inventory', name: 'Inventory' },
              { id: 'giftIdeas', name: 'Gift Ideas' },
              { id: 'digitalGifts', name: 'Digital Gifts' },
              { id: 'suppliers', name: 'Suppliers' },
              { id: 'collaborators', name: 'Collaborators' },
            ].map((m) => (
              <button
                key={m.id}
                onClick={() => setSelectedCFModule(m.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  selectedCFModule === m.id
                    ? 'bg-stone-900 text-white shadow-xs'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                {m.name}
              </button>
            ))}
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-stone-700">
                Fields Configured for Module
              </h3>
              <button
                onClick={() => {
                  setEditingCF(null);
                  setCfLabel('');
                  setCfType('text');
                  setCfRequired(false);
                  setCfOptionsStr('');
                  setIsCFModalOpen(true);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-stone-900 hover:bg-black text-white text-xs font-bold rounded-xl transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-orange-400" />
                <span>Add Custom Field</span>
              </button>
            </div>

            {(!customFields[selectedCFModule] || customFields[selectedCFModule].length === 0) ? (
              <div className="p-8 text-center bg-stone-50 border border-dashed border-stone-200 rounded-2xl">
                <p className="text-xs text-stone-500 font-medium">No custom fields defined for this module yet.</p>
                <p className="text-[11px] text-stone-400 mt-1">Click "Add Custom Field" above to create one!</p>
              </div>
            ) : (
              <div className="space-y-2">
                {customFields[selectedCFModule].map((field, idx, arr) => (
                  <div
                    key={field.fieldId}
                    className="flex items-center justify-between p-3.5 bg-stone-50 border border-stone-200/80 rounded-2xl"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveCF(selectedCFModule, idx, 'up')}
                          className="p-1 hover:bg-stone-200 disabled:opacity-30 rounded text-stone-600 cursor-pointer"
                          title="Move Up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === arr.length - 1}
                          onClick={() => handleMoveCF(selectedCFModule, idx, 'down')}
                          className="p-1 hover:bg-stone-200 disabled:opacity-30 rounded text-stone-600 cursor-pointer"
                          title="Move Down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-stone-900">{field.label}</span>
                          <span className="px-2 py-0.5 bg-stone-200 text-stone-700 rounded-full text-[10px] font-bold uppercase">
                            {field.type}
                          </span>
                          {field.required && (
                            <span className="px-2 py-0.5 bg-rose-100 text-rose-700 rounded-full text-[10px] font-bold">
                              Required
                            </span>
                          )}
                        </div>
                        {field.type === 'select' && field.options && field.options.length > 0 && (
                          <p className="text-[10px] text-stone-500 mt-0.5">
                            Options: {field.options.join(', ')}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCF(field);
                          setCfLabel(field.label);
                          setCfType(field.type);
                          setCfRequired(Boolean(field.required));
                          setCfOptionsStr((field.options || []).join(', '));
                          setIsCFModalOpen(true);
                        }}
                        className="p-1.5 hover:bg-stone-200 rounded-lg text-stone-600 transition cursor-pointer"
                        title="Edit Field"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteCFConfirm({ moduleKey: selectedCFModule, fieldId: field.fieldId, label: field.label })}
                        className="p-1.5 hover:bg-red-50 text-stone-400 hover:text-red-600 rounded-lg transition cursor-pointer"
                        title="Delete Field"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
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

      {/* ADD / EDIT STAGE MODAL */}
      {isAddStageModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-stone-900">
              {editingStage ? 'Edit Workflow Stage' : 'Add New Workflow Stage'}
            </h3>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">Stage Label</label>
                <input
                  type="text"
                  value={stageFormLabel}
                  onChange={(e) => setStageFormLabel(e.target.value)}
                  placeholder="e.g. In Review, Dispatched"
                  className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">Badge Color</label>
                <div className="flex items-center gap-2 mb-2">
                  <input
                    type="color"
                    value={stageFormColor}
                    onChange={(e) => setStageFormColor(e.target.value)}
                    className="w-8 h-8 rounded-lg cursor-pointer border border-stone-300"
                  />
                  <input
                    type="text"
                    value={stageFormColor}
                    onChange={(e) => setStageFormColor(e.target.value)}
                    className="px-3 py-1.5 border border-stone-300 rounded-xl text-xs font-mono"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {['#f59e0b', '#3b82f6', '#10b981', '#ef4444', '#8b5cf6', '#ec4899', '#f97316', '#6b7280', '#0891b2'].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setStageFormColor(c)}
                      className="w-6 h-6 rounded-full border border-black/10 cursor-pointer hover:scale-110 transition"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3">
              <button
                type="button"
                onClick={() => setIsAddStageModalOpen(false)}
                className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold rounded-xl"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveStageModal}
                className="px-4 py-2 bg-[#FF6D00] hover:bg-[#E66200] text-white text-xs font-bold rounded-xl shadow-xs"
              >
                Save Stage
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE STAGE CONFIRMATION MODAL */}
      {deleteStageConfirm && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-stone-900">Delete Stage "{deleteStageConfirm.label}"?</h3>
            <p className="text-xs text-stone-600">
              Removing this stage from the pipeline definition will hide it from active dropdowns. Records currently assigned to this stage will retain their value in Firestore.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteStageConfirm(null)}
                className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold rounded-xl"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDeleteStage(deleteStageConfirm.moduleKey, deleteStageConfirm.stageId)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-xs"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD / EDIT CUSTOM FIELD MODAL */}
      {isCFModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-stone-900">
              {editingCF ? 'Edit Custom Field' : 'Add New Custom Field'}
            </h3>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">Field Label</label>
                <input
                  type="text"
                  value={cfLabel}
                  onChange={(e) => setCfLabel(e.target.value)}
                  placeholder="e.g. Gift Wrap Note, Vendor ID"
                  className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">Field Type</label>
                <select
                  value={cfType}
                  onChange={(e) => setCfType(e.target.value as any)}
                  className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-orange-500 bg-white"
                >
                  <option value="text">Text Input</option>
                  <option value="number">Numeric Input</option>
                  <option value="date">Date Picker</option>
                  <option value="boolean">Yes / No Toggle</option>
                  <option value="select">Dropdown Options</option>
                </select>
              </div>

              {cfType === 'select' && (
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Dropdown Options (comma separated)
                  </label>
                  <input
                    type="text"
                    value={cfOptionsStr}
                    onChange={(e) => setCfOptionsStr(e.target.value)}
                    placeholder="e.g. Red Box, Blue Box, Wooden Box"
                    className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              )}

              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={cfRequired}
                  onChange={(e) => setCfRequired(e.target.checked)}
                  className="w-4 h-4 text-orange-600 rounded focus:ring-orange-500"
                />
                <span className="text-xs font-bold text-stone-700">Required field in forms?</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-3">
              <button
                type="button"
                onClick={() => setIsCFModalOpen(false)}
                className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold rounded-xl"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveCFModal}
                className="px-4 py-2 bg-[#FF6D00] hover:bg-[#E66200] text-white text-xs font-bold rounded-xl shadow-xs"
              >
                Save Custom Field
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CUSTOM FIELD CONFIRMATION MODAL */}
      {deleteCFConfirm && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-stone-900">Delete Custom Field "{deleteCFConfirm.label}"?</h3>
            <p className="text-xs text-stone-600">
              This field will no longer be shown in new entry forms. Any existing data previously saved on records will remain intact in Firestore.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteCFConfirm(null)}
                className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold rounded-xl"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDeleteCF(deleteCFConfirm.moduleKey, deleteCFConfirm.fieldId)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-xs"
              >
                Confirm Delete
              </button>
            </div>
          </div>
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
