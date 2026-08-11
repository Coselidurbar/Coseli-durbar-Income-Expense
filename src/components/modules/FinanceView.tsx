import React, { useState, useEffect } from 'react';
import { FinanceRecord } from '../../types';
import { formatNPR, formatDate, getTodayDateString } from '../../utils/formatters';
import { useAuth } from '../../context/AuthContext';
import { Modal } from '../common/Modal';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { EmptyState } from '../common/EmptyState';
import { 
  DollarSign, 
  Plus, 
  Search, 
  Filter, 
  TrendingUp, 
  TrendingDown, 
  Edit2, 
  Trash2, 
  ShieldAlert,
  ArrowUpDown,
  RefreshCw,
  ShoppingBag
} from 'lucide-react';

interface FinanceViewProps {
  financeList?: FinanceRecord[];
  financeRecords?: FinanceRecord[];
  onAddFinance: (record: Omit<FinanceRecord, 'id'>) => Promise<void>;
  onUpdateFinance: (id: string, record: Partial<FinanceRecord>) => Promise<void>;
  onDeleteFinance: (id: string) => Promise<void>;
  onSyncDeliveredOrders?: () => Promise<number>;
  searchQuery: string;
  autoOpenModal?: boolean;
  onResetAutoOpenModal?: () => void;
}

export const FinanceView: React.FC<FinanceViewProps> = ({
  financeList,
  financeRecords,
  onAddFinance,
  onUpdateFinance,
  onDeleteFinance,
  onSyncDeliveredOrders,
  searchQuery,
  autoOpenModal,
  onResetAutoOpenModal,
}) => {
  const { userProfile } = useAuth();
  const isAdmin = userProfile?.role === 'Admin';

  const rawRecords = financeList || financeRecords || [];

  const [monthFilter, setMonthFilter] = useState<'thisMonth' | 'thisYear' | 'allTime'>('thisMonth');
  const [typeToggle, setTypeToggle] = useState<'All' | 'Income' | 'Expense'>('All');
  const [sortNewest, setSortNewest] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<FinanceRecord | null>(null);

  // Form Fields
  const [date, setDate] = useState(getTodayDateString());
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<'Income' | 'Expense'>('Income');
  const [expenseCategory, setExpenseCategory] = useState<string>('Raw Materials');
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'Online' | 'Bank Transfer' | string>('Online');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete Confirm State
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Date math for month filtering
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  const parseLocalDate = (dateVal: any): Date | null => {
    if (!dateVal) return null;
    if (typeof dateVal === 'string') {
      const ymd = dateVal.trim().split('T')[0].split('-');
      if (ymd.length === 3) {
        const y = parseInt(ymd[0], 10);
        const m = parseInt(ymd[1], 10) - 1;
        const d = parseInt(ymd[2], 10);
        if (!isNaN(y) && !isNaN(m) && !isNaN(d)) {
          return new Date(y, m, d);
        }
      }
    }
    if (typeof dateVal === 'object' && dateVal?.seconds) {
      return new Date(dateVal.seconds * 1000);
    }
    const d = new Date(dateVal);
    return isNaN(d.getTime()) ? null : d;
  };

  const filteredList = rawRecords.filter((item) => {
    // Type Filter
    if (typeToggle !== 'All' && (item.type || '').toLowerCase() !== typeToggle.toLowerCase()) return false;

    // Search Filter
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchDesc = (item.description || '').toLowerCase().includes(q);
      const matchMethod = (item.paymentMethod || '').toLowerCase().includes(q);
      const matchNotes = (item.notes || '').toLowerCase().includes(q);
      if (!matchDesc && !matchMethod && !matchNotes) return false;
    }

    // Time Filter
    if (!item.date) return true;
    const d = parseLocalDate(item.date);
    if (!d) return true;
    if (monthFilter === 'thisMonth') {
      return d.getFullYear() === currentYear && d.getMonth() === currentMonth;
    } else if (monthFilter === 'thisYear') {
      return d.getFullYear() === currentYear;
    }
    return true; // allTime
  });

  // Sort
  const sortedList = [...filteredList].sort((a, b) => {
    const dA = parseLocalDate(a.date);
    const dB = parseLocalDate(b.date);
    const timeA = dA ? dA.getTime() : 0;
    const timeB = dB ? dB.getTime() : 0;
    return sortNewest ? timeB - timeA : timeA - timeB;
  });

  // Summary bar math
  const totalIncome = filteredList
    .filter((f) => (f.type || '').toLowerCase() === 'income')
    .reduce((sum, f) => sum + (f.amount || 0), 0);

  const totalExpenses = filteredList
    .filter((f) => (f.type || '').toLowerCase() === 'expense')
    .reduce((sum, f) => sum + (f.amount || 0), 0);

  const netProfit = totalIncome - totalExpenses;
  const profitMarginPct = totalIncome > 0 ? (netProfit / totalIncome) * 100 : null;

  const handleOpenAddModal = () => {
    setEditingRecord(null);
    setDate(getTodayDateString());
    setDescription('');
    setAmount('');
    setType('Income');
    setExpenseCategory('Raw Materials');
    setPaymentMethod('Online');
    setNotes('');
    setIsModalOpen(true);
  };

  useEffect(() => {
    if (autoOpenModal) {
      handleOpenAddModal();
      if (onResetAutoOpenModal) onResetAutoOpenModal();
    }
  }, [autoOpenModal]);

  const handleOpenEditModal = (rec: FinanceRecord) => {
    setEditingRecord(rec);
    setDate(rec.date || getTodayDateString());
    setDescription(rec.description);
    setAmount(rec.amount.toString());
    setType(rec.type);
    setExpenseCategory(rec.expenseCategory || 'Raw Materials');
    setPaymentMethod(rec.paymentMethod);
    setNotes(rec.notes || '');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    if (!description || isNaN(numAmount) || numAmount <= 0) return;

    setIsSubmitting(true);
    try {
      const payload: Partial<FinanceRecord> = {
        date,
        description,
        amount: numAmount,
        type,
        paymentMethod,
        notes,
        ...(type === 'Expense' ? { expenseCategory } : {}),
      };

      if (editingRecord?.id) {
        await onUpdateFinance(editingRecord.id, payload);
      } else {
        await onAddFinance(payload as Omit<FinanceRecord, 'id'>);
      }
      setIsModalOpen(false);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingId) return;
    try {
      await onDeleteFinance(deletingId);
      setDeletingId(null);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6 pb-20 md:pb-6 animate-in fade-in duration-200">
      {/* Title & Action Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">💰</span>
            <h1 className="text-xl font-extrabold text-stone-900">Finance Tracker</h1>
          </div>
          <p className="text-xs text-stone-500">
            Track all revenues, expenses, and profit margins for Coseli Durbar
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {onSyncDeliveredOrders && (
            <button
              onClick={async () => {
                setIsSyncing(true);
                try {
                  await onSyncDeliveredOrders();
                } finally {
                  setIsSyncing(false);
                }
              }}
              disabled={isSyncing}
              className="px-3.5 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50"
              title="Sync income from all done or delivered orders"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>Sync Delivered Orders</span>
            </button>
          )}

          <button
            onClick={handleOpenAddModal}
            className="px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>+ Add Income/Expense</span>
          </button>
        </div>
      </div>

      {/* Auto-Calculated Live Summary Bar */}
      <div className="bg-stone-900 text-white rounded-3xl p-5 border border-stone-800 shadow-xl grid grid-cols-2 md:grid-cols-4 gap-4 divide-y md:divide-y-0 md:divide-x divide-stone-800">
        <div className="space-y-1">
          <p className="text-[10px] uppercase font-bold text-emerald-400 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" /> Total Income
          </p>
          <p className="text-xl md:text-2xl font-black text-white">{formatNPR(totalIncome)}</p>
        </div>

        <div className="space-y-1 pt-2 md:pt-0 md:pl-4">
          <p className="text-[10px] uppercase font-bold text-rose-400 flex items-center gap-1">
            <TrendingDown className="w-3.5 h-3.5" /> Total Expenses
          </p>
          <p className="text-xl md:text-2xl font-black text-white">{formatNPR(totalExpenses)}</p>
        </div>

        <div className="space-y-1 pt-2 md:pt-0 md:pl-4">
          <p className="text-[10px] uppercase font-bold text-orange-400">Net Profit</p>
          <p className={`text-xl md:text-2xl font-black ${netProfit >= 0 ? 'text-orange-400' : 'text-rose-400'}`}>
            {formatNPR(netProfit)}
          </p>
        </div>

        <div className="space-y-1 pt-2 md:pt-0 md:pl-4">
          <p className="text-[10px] uppercase font-bold text-stone-400">Profit Margin %</p>
          <p className="text-xl md:text-2xl font-black text-white">
            {profitMarginPct !== null ? `${profitMarginPct.toFixed(1)}%` : '—'}
          </p>
        </div>
      </div>

      {/* Filters & Toggles */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-stone-200 shadow-xs">
        {/* Month Dropdown */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-4 h-4 text-stone-400 shrink-0" />
          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value as any)}
            className="px-3 py-1.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-bold text-stone-800 focus:outline-none focus:border-orange-500 w-full sm:w-auto"
          >
            <option value="thisMonth">This Month</option>
            <option value="thisYear">This Year</option>
            <option value="allTime">All Time</option>
          </select>
        </div>

        {/* Type Toggle Buttons */}
        <div className="inline-flex p-1 bg-stone-100 rounded-xl text-xs font-bold text-stone-700 w-full sm:w-auto justify-center">
          {(['All', 'Income', 'Expense'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTypeToggle(t)}
              className={`px-3 py-1 rounded-lg transition-all ${
                typeToggle === t ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-500 hover:text-stone-900'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Sort Toggle */}
        <button
          onClick={() => setSortNewest(!sortNewest)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-stone-600 bg-stone-100 hover:bg-stone-200 rounded-xl transition-colors shrink-0"
        >
          <ArrowUpDown className="w-3.5 h-3.5" />
          <span>{sortNewest ? 'Newest First' : 'Oldest First'}</span>
        </button>
      </div>

      {/* List Table */}
      {sortedList.length === 0 ? (
        <EmptyState
          icon={<DollarSign className="w-6 h-6" />}
          title="No Finance Records Found"
          description="Log income from orders or business expenses to start tracking profit."
          actionLabel="+ Add Entry"
          onAction={handleOpenAddModal}
        />
      ) : (
        <div className="bg-white rounded-3xl border border-stone-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-stone-50 text-[11px] font-bold uppercase tracking-wider text-stone-400 border-b border-stone-100">
                  <th className="p-4">Date</th>
                  <th className="p-4">Description</th>
                  <th className="p-4">Type</th>
                  <th className="p-4">Payment Method</th>
                  <th className="p-4 text-right">Amount (NPR)</th>
                  <th className="p-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-xs text-stone-800">
                {sortedList.map((rec) => (
                  <tr key={rec.id} className="hover:bg-stone-50/80 transition-colors">
                    <td className="p-4 whitespace-nowrap font-medium text-stone-600">{formatDate(rec.date)}</td>
                    <td className="p-4 font-bold text-stone-900 max-w-xs">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span>{rec.description}</span>
                        {rec.orderId && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-orange-50 text-orange-700 border border-orange-200/80 rounded text-[10px] font-bold shrink-0">
                            📦 Order Sale
                          </span>
                        )}
                      </div>
                      {rec.type === 'Expense' && rec.expenseCategory && (
                        <span className="inline-block mt-0.5 px-2 py-0.5 bg-stone-100 text-stone-600 rounded text-[10px] font-semibold">
                          🏷️ {rec.expenseCategory}
                        </span>
                      )}
                      {rec.notes && <p className="text-[11px] font-normal text-stone-400 truncate mt-0.5">{rec.notes}</p>}
                    </td>
                    <td className="p-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          rec.type === 'Income'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : 'bg-rose-100 text-rose-800 border border-rose-200'
                        }`}
                      >
                        {rec.type === 'Income' ? '+' : '-'} {rec.type}
                      </span>
                    </td>
                    <td className="p-4 whitespace-nowrap font-semibold text-stone-600">{rec.paymentMethod}</td>
                    <td
                      className={`p-4 text-right font-black whitespace-nowrap text-sm ${
                        rec.type === 'Income' ? 'text-emerald-600' : 'text-stone-900'
                      }`}
                    >
                      {rec.type === 'Expense' ? `- ` : ''}
                      {formatNPR(rec.amount)}
                    </td>
                    <td className="p-4 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => handleOpenEditModal(rec)}
                          className="p-1.5 text-stone-500 hover:text-stone-900 hover:bg-stone-100 rounded-lg transition-colors"
                          title="Edit"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>

                        {/* Restricted Delete for Team Members */}
                        {isAdmin ? (
                          <button
                            onClick={() => setDeletingId(rec.id!)}
                            className="p-1.5 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete Record (Admin)"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <span
                            title="Deleting finance records requires Admin role"
                            className="p-1.5 text-stone-300 cursor-not-allowed"
                          >
                            <ShieldAlert className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingRecord ? 'Edit Finance Entry' : 'Log New Finance Entry'}
        subtitle="Income or Expense record"
        icon={<DollarSign className="w-5 h-5 text-orange-600" />}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Type *</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as any)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              >
                <option value="Income">Income (+)</option>
                <option value="Expense">Expense (-)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Transaction Date *</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>

          {type === 'Expense' && (
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Expense Category *</label>
              <select
                value={expenseCategory}
                onChange={(e) => setExpenseCategory(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              >
                <option value="Raw Materials">Raw Materials</option>
                <option value="Packaging">Packaging</option>
                <option value="Marketing/Ads">Marketing/Ads</option>
                <option value="Delivery/Shipping">Delivery/Shipping</option>
                <option value="Tools & Equipment">Tools & Equipment</option>
                <option value="Rent/Utilities">Rent/Utilities</option>
                <option value="Platform/Software Fees">Platform/Software Fees</option>
                <option value="Other">Other</option>
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Description *</label>
            <input
              type="text"
              required
              placeholder="e.g. Order #1005 Payment or Resin Craft Materials"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Amount (NPR) *</label>
              <input
                type="number"
                min="1"
                step="any"
                required
                placeholder="e.g. 1500"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Payment Method</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as any)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              >
                <option value="Online">Online (eSewa / Khalti / ConnectIPS)</option>
                <option value="Cash">Cash on Delivery</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Notes</label>
            <textarea
              rows={2}
              placeholder="Optional payment reference or transaction details..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-none focus:border-orange-500"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs rounded-xl shadow-sm transition-all"
          >
            {isSubmitting ? 'Saving...' : editingRecord ? 'Save Changes' : '+ Add Entry'}
          </button>
        </form>
      </Modal>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={!!deletingId}
        title="Delete Finance Record?"
        message="Are you sure you want to delete this finance entry? This will adjust computed profit totals."
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeletingId(null)}
      />
    </div>
  );
};
