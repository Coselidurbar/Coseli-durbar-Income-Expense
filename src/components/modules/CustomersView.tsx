import React, { useState, useMemo, useEffect } from 'react';
import { CustomerRecord, OrderRecord, CustomerFeedbackRecord } from '../../types';
import { Modal } from '../common/Modal';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { EmptyState } from '../common/EmptyState';
import { formatNPR, formatDate, formatOrderNumber } from '../../utils/formatters';
import {
  Users,
  Plus,
  Search,
  Phone,
  MapPin,
  Tag,
  ShoppingBag,
  Award,
  Crown,
  RefreshCw,
  Edit2,
  Trash2,
  ExternalLink,
  MessageSquare,
  Sparkles,
  ChevronRight,
  Send,
} from 'lucide-react';

interface CustomersViewProps {
  customers: CustomerRecord[];
  orders: OrderRecord[];
  feedbackList: CustomerFeedbackRecord[];
  onAddCustomer: (rec: Omit<CustomerRecord, 'id'>) => Promise<void>;
  onUpdateCustomer: (id: string, rec: Partial<CustomerRecord>) => Promise<void>;
  onDeleteCustomer: (id: string) => Promise<void>;
  onSyncCustomersFromOrders?: () => Promise<void>;
  searchQuery?: string;
  autoOpenModal?: boolean;
  onResetAutoOpenModal?: () => void;
}

export function CustomersView({
  customers = [],
  orders = [],
  feedbackList = [],
  onAddCustomer,
  onUpdateCustomer,
  onDeleteCustomer,
  onSyncCustomersFromOrders,
  searchQuery = '',
  autoOpenModal,
  onResetAutoOpenModal,
}: CustomersViewProps) {
  const [localSearch, setLocalSearch] = useState('');
  const [tagFilter, setTagFilter] = useState<string>('All');
  const [isSyncing, setIsSyncing] = useState(false);

  // Selected Customer Detail Drawer/Modal
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerRecord | null>(null);

  // Add / Edit Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<CustomerRecord | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    location: '',
    preferredContactMethod: 'WhatsApp',
    tags: [] as string[],
    notes: '',
  });

  const effectiveSearch = localSearch || searchQuery;

  // Compute live metrics for every customer from orders & feedback
  const processedCustomers = useMemo(() => {
    return customers.map((cust) => {
      const custOrders = orders.filter(
        (o) => o.customerName && o.customerName.trim().toLowerCase() === cust.name.trim().toLowerCase()
      );
      const custFeedback = feedbackList.filter(
        (f) => f.customerName && f.customerName.trim().toLowerCase() === cust.name.trim().toLowerCase()
      );

      const totalOrders = custOrders.length;
      const lifetimeValue = custOrders.reduce((sum, o) => sum + (Number(o.amount) || 0), 0);

      // Sort orders by date desc
      const sortedOrders = [...custOrders].sort(
        (a, b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime()
      );
      const lastOrderDate = sortedOrders[0]?.orderDate || cust.createdAt;

      return {
        ...cust,
        totalOrders,
        lifetimeValue,
        lastOrderDate,
        orderHistory: sortedOrders,
        linkedFeedback: custFeedback,
      };
    });
  }, [customers, orders, feedbackList]);

  // Leaderboard (Top Customers by LTV)
  const topCustomersLeaderboard = useMemo(() => {
    return [...processedCustomers].sort((a, b) => b.lifetimeValue - a.lifetimeValue);
  }, [processedCustomers]);

  // Filtered List
  const filteredCustomers = useMemo(() => {
    return topCustomersLeaderboard.filter((cust) => {
      const matchesSearch =
        cust.name.toLowerCase().includes(effectiveSearch.toLowerCase()) ||
        (cust.phone && cust.phone.includes(effectiveSearch)) ||
        (cust.location && cust.location.toLowerCase().includes(effectiveSearch.toLowerCase()));

      const matchesTag = tagFilter === 'All' || (cust.tags && cust.tags.includes(tagFilter));

      return matchesSearch && matchesTag;
    });
  }, [topCustomersLeaderboard, effectiveSearch, tagFilter]);

  const handleSync = async () => {
    setIsSyncing(true);
    if (onSyncCustomersFromOrders) {
      await onSyncCustomersFromOrders();
    }
    setIsSyncing(false);
  };

  const handleOpenAddModal = () => {
    setEditingCustomer(null);
    setFormData({
      name: '',
      phone: '',
      location: '',
      preferredContactMethod: 'WhatsApp',
      tags: ['New'],
      notes: '',
    });
    setIsModalOpen(true);
  };

  useEffect(() => {
    if (autoOpenModal) {
      handleOpenAddModal();
      if (onResetAutoOpenModal) onResetAutoOpenModal();
    }
  }, [autoOpenModal]);

  const handleOpenEditModal = (cust: CustomerRecord) => {
    setEditingCustomer(cust);
    setFormData({
      name: cust.name,
      phone: cust.phone || '',
      location: cust.location || '',
      preferredContactMethod: cust.preferredContactMethod || 'WhatsApp',
      tags: cust.tags || [],
      notes: cust.notes || '',
    });
    setIsModalOpen(true);
  };

  const handleToggleTag = (tag: string) => {
    if (formData.tags.includes(tag)) {
      setFormData({ ...formData, tags: formData.tags.filter((t) => t !== tag) });
    } else {
      setFormData({ ...formData, tags: [...formData.tags, tag] });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    if (editingCustomer && editingCustomer.id) {
      await onUpdateCustomer(editingCustomer.id, formData);
    } else {
      await onAddCustomer(formData);
    }
    setIsModalOpen(false);
  };

  const handleDelete = async () => {
    if (deleteConfirmId) {
      await onDeleteCustomer(deleteConfirmId);
      setDeleteConfirmId(null);
      if (selectedCustomer?.id === deleteConfirmId) {
        setSelectedCustomer(null);
      }
    }
  };

  const availableTags = ['VIP', 'Repeat Buyer', 'Wholesale', 'New', 'High Value'];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-stone-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-indigo-100 text-indigo-800 rounded-xl">
              <Users className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-stone-900">Customers CRM</h1>
          </div>
          <p className="text-xs text-stone-500 mt-1">
            Auto-populated customer profiles, purchase history, lifetime value & feedback history
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleSync}
            disabled={isSyncing}
            className="flex items-center gap-2 px-4 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-2xl text-xs font-semibold transition cursor-pointer disabled:opacity-50"
            title="Auto-create missing customer profiles from Order Log"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'Syncing...' : 'Sync From Orders'}</span>
          </button>

          <button
            onClick={handleOpenAddModal}
            className="flex items-center gap-2 px-5 py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-2xl text-xs font-semibold tracking-wide transition shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Customer</span>
          </button>
        </div>
      </div>

      {/* Top 3 Customers Leaderboard Banner */}
      {topCustomersLeaderboard.length > 0 && (
        <div className="bg-gradient-to-r from-amber-500/10 via-orange-500/5 to-amber-500/10 p-5 rounded-3xl border border-amber-200/80">
          <div className="flex items-center gap-2 mb-3">
            <Crown className="w-4 h-4 text-amber-600" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-amber-900">Top Customers Leaderboard (Lifetime Value)</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {topCustomersLeaderboard.slice(0, 3).map((cust, idx) => (
              <div
                key={cust.id || idx}
                onClick={() => setSelectedCustomer(cust)}
                className="bg-white p-4 rounded-2xl border border-amber-200/60 shadow-2xs hover:shadow-md transition cursor-pointer flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center font-black text-xs ${
                      idx === 0
                        ? 'bg-amber-400 text-amber-950 shadow-sm ring-2 ring-amber-300'
                        : idx === 1
                        ? 'bg-stone-300 text-stone-900'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    #{idx + 1}
                  </div>
                  <div>
                    <h3 className="font-bold text-stone-900 text-xs">{cust.name}</h3>
                    <p className="text-[10px] text-stone-500">{cust.totalOrders} total orders</p>
                  </div>
                </div>

                <div className="text-right">
                  <p className="text-xs font-extrabold text-stone-900">{formatNPR(cust.lifetimeValue)}</p>
                  <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">LTV</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Control & Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-stone-200/80">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            placeholder="Search customers by name, phone, or location..."
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          <span className="text-[10px] font-bold uppercase text-stone-400 pl-1">Tag:</span>
          <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-xl">
            {['All', ...availableTags].map((t) => (
              <button
                key={t}
                onClick={() => setTagFilter(t)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                  tagFilter === t
                    ? 'bg-white text-stone-900 shadow-xs font-bold'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Customers Table */}
      {filteredCustomers.length === 0 ? (
        <EmptyState
          icon={<Users className="w-12 h-12 text-stone-400" />}
          title="No Customer Profiles Found"
          description="Sync existing customer names from the Order Log or create a new profile manually."
          actionLabel="Sync Customers From Orders"
          onAction={handleSync}
        />
      ) : (
        <div className="bg-white rounded-3xl border border-stone-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-stone-50 border-b border-stone-200 text-[11px] font-bold text-stone-500 uppercase tracking-wider">
                  <th className="py-3.5 px-4">Rank & Name</th>
                  <th className="py-3.5 px-4">Contact Info</th>
                  <th className="py-3.5 px-4">Tags</th>
                  <th className="py-3.5 px-4 text-center">Orders</th>
                  <th className="py-3.5 px-4">Lifetime Value</th>
                  <th className="py-3.5 px-4">Last Order Date</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-xs">
                {filteredCustomers.map((cust, idx) => (
                  <tr
                    key={cust.id}
                    onClick={() => setSelectedCustomer(cust)}
                    className="hover:bg-stone-50/80 transition cursor-pointer"
                  >
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <span className="w-6 h-6 rounded-full bg-stone-100 text-stone-600 font-bold text-[10px] flex items-center justify-center">
                          #{idx + 1}
                        </span>
                        <div>
                          <p className="font-bold text-stone-900">{cust.name}</p>
                          {cust.location && (
                            <p className="text-[10px] text-stone-400 flex items-center gap-1">
                              <MapPin className="w-2.5 h-2.5" />
                              {cust.location}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      {cust.phone ? (
                        <div className="flex items-center gap-1.5 text-stone-700">
                          <Phone className="w-3 h-3 text-emerald-600" />
                          <span>{cust.phone}</span>
                        </div>
                      ) : (
                        <span className="text-stone-400 italic">No phone</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1">
                        {cust.tags && cust.tags.length > 0 ? (
                          cust.tags.map((t) => (
                            <span
                              key={t}
                              className={`px-2 py-0.5 rounded-md text-[9px] font-bold ${
                                t === 'VIP'
                                  ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                  : t === 'Repeat Buyer'
                                  ? 'bg-purple-100 text-purple-800'
                                  : 'bg-stone-100 text-stone-700'
                              }`}
                            >
                              {t}
                            </span>
                          ))
                        ) : (
                          <span className="text-stone-400 italic text-[10px]">None</span>
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-center font-bold text-stone-900">
                      <span className="px-2.5 py-1 bg-stone-100 rounded-full text-stone-800">
                        {cust.totalOrders}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 font-extrabold text-stone-900">
                      {formatNPR(cust.lifetimeValue)}
                    </td>

                    <td className="py-3.5 px-4 text-stone-500">{formatDate(cust.lastOrderDate)}</td>

                    <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleOpenEditModal(cust)}
                          className="p-1.5 text-stone-500 hover:text-stone-900 hover:bg-stone-100 rounded-lg transition cursor-pointer"
                          title="Edit"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => cust.id && setDeleteConfirmId(cust.id)}
                          className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Customer Full Profile Drawer / Modal */}
      {selectedCustomer && (
        <Modal
          isOpen={!!selectedCustomer}
          onClose={() => setSelectedCustomer(null)}
          title={`Customer Profile: ${selectedCustomer.name}`}
          subtitle="Full purchase history, Lifetime Value & linked customer feedback"
          icon={<Users className="w-5 h-5 text-indigo-600" />}
        >
          <div className="space-y-5">
            {/* Quick Metrics Bar */}
            <div className="grid grid-cols-3 gap-3 bg-stone-50 p-4 rounded-2xl border border-stone-200">
              <div>
                <p className="text-[10px] font-bold text-stone-500 uppercase tracking-wider">Lifetime Value (LTV)</p>
                <p className="text-lg font-black text-stone-900 mt-0.5">{formatNPR((selectedCustomer as any).lifetimeValue)}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-stone-500 uppercase tracking-wider">Total Orders</p>
                <p className="text-lg font-black text-stone-900 mt-0.5">{(selectedCustomer as any).totalOrders}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-stone-500 uppercase tracking-wider">Contact</p>
                <p className="text-xs font-bold text-stone-900 mt-0.5 truncate">{selectedCustomer.phone || 'N/A'}</p>
              </div>
            </div>

            {/* Tags & Contact details */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1">
                <span className="font-bold text-stone-600">Preferred Method:</span>
                <span className="font-semibold text-stone-900 bg-stone-100 px-2 py-0.5 rounded-md">
                  {selectedCustomer.preferredContactMethod || 'WhatsApp'}
                </span>
              </div>

              {selectedCustomer.location && (
                <div className="flex items-center gap-1 text-stone-600">
                  <MapPin className="w-3.5 h-3.5 text-stone-400" />
                  <span>{selectedCustomer.location}</span>
                </div>
              )}
            </div>

            {/* Order History */}
            <div>
              <h4 className="text-xs font-bold text-stone-800 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <ShoppingBag className="w-3.5 h-3.5 text-orange-600" />
                <span>Order History ({(selectedCustomer as any).orderHistory?.length || 0})</span>
              </h4>

              {(selectedCustomer as any).orderHistory?.length === 0 ? (
                <p className="text-xs text-stone-400 italic bg-stone-50 p-4 rounded-xl text-center">No orders found for this customer.</p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {(selectedCustomer as any).orderHistory?.map((ord: OrderRecord) => (
                    <div key={ord.id} className="flex items-center justify-between p-3 bg-stone-50 rounded-xl border border-stone-200 text-xs">
                      <div>
                        <span className="font-bold text-stone-900">{formatOrderNumber(ord.orderNumber)}</span>
                        <p className="text-[10px] text-stone-500">{ord.productPackage}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-extrabold text-stone-900">{formatNPR(ord.amount)}</p>
                        <span
                          className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                            ord.orderStatus === 'Delivered'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {ord.orderStatus}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Linked Feedback / Returns */}
            <div>
              <h4 className="text-xs font-bold text-stone-800 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-indigo-600" />
                <span>Returns & Feedback Logs ({(selectedCustomer as any).linkedFeedback?.length || 0})</span>
              </h4>

              {(selectedCustomer as any).linkedFeedback?.length === 0 ? (
                <p className="text-xs text-stone-400 italic bg-stone-50 p-3 rounded-xl text-center">No feedback or return requests logged.</p>
              ) : (
                <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
                  {(selectedCustomer as any).linkedFeedback?.map((f: CustomerFeedbackRecord) => (
                    <div key={f.id} className="p-2.5 bg-stone-50 rounded-xl border border-stone-200 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-stone-900">{f.type}</span>
                        <span className="text-[10px] text-stone-400">{formatDate(f.date)}</span>
                      </div>
                      <p className="text-stone-700 italic">"{f.comment}"</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
              <button
                onClick={() => setSelectedCustomer(null)}
                className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-xs font-semibold transition cursor-pointer"
              >
                Close Profile
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Add / Edit Customer Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingCustomer ? 'Edit Customer Profile' : 'Add New Customer'}
        subtitle="Manage contact details, location, tags & preferred contact method"
        icon={<Users className="w-5 h-5 text-indigo-600" />}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">Customer Full Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Aarav Sharma, Sitashma Rana"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:ring-2 focus:ring-orange-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">Phone / WhatsApp</label>
              <input
                type="text"
                placeholder="e.g. +977 9801234567"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:ring-2 focus:ring-orange-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">Preferred Contact Method</label>
              <select
                value={formData.preferredContactMethod}
                onChange={(e) => setFormData({ ...formData, preferredContactMethod: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:ring-2 focus:ring-orange-500 focus:outline-none"
              >
                <option value="WhatsApp">WhatsApp</option>
                <option value="Phone Call">Phone Call</option>
                <option value="Instagram DM">Instagram DM</option>
                <option value="Email">Email</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">Address / Location</label>
            <input
              type="text"
              placeholder="e.g. Jhamsikhel, Lalitpur, Nepal"
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:ring-2 focus:ring-orange-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">Tags (Select Multiple)</label>
            <div className="flex flex-wrap gap-1.5">
              {availableTags.map((t) => {
                const isSel = formData.tags.includes(t);
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => handleToggleTag(t)}
                    className={`px-3 py-1 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      isSel
                        ? 'bg-orange-600 text-white border-orange-600 shadow-xs'
                        : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                    }`}
                  >
                    {isSel ? '✓ ' : '+ '}{t}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">Notes</label>
            <textarea
              rows={2}
              placeholder="e.g. Likes custom velvet packaging, prefers weekend afternoon deliveries..."
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:ring-2 focus:ring-orange-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-xs font-semibold transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
            >
              {editingCustomer ? 'Save Changes' : 'Create Profile'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteConfirmId}
        onClose={() => setDeleteConfirmId(null)}
        onConfirm={handleDelete}
        title="Delete Customer Profile"
        message="Are you sure you want to delete this customer profile? Order history logs will remain intact."
        confirmText="Delete Profile"
      />
    </div>
  );
}
