import React, { useState, useEffect } from 'react';
import { OrderRecord, ProductRecord, DigitalGiftRecord } from '../../types';
import { formatNPR, formatDate, formatOrderNumber, getTodayDateString } from '../../utils/formatters';
import { Modal } from '../common/Modal';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { EmptyState } from '../common/EmptyState';
import { 
  Package, 
  Plus, 
  List, 
  Kanban, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Edit2, 
  Trash2, 
  DollarSign, 
  Calendar,
  User,
  ArrowUpDown,
  Share2,
  FileText,
  Printer,
  Send,
  Tag
} from 'lucide-react';

interface OrderLogViewProps {
  ordersList: OrderRecord[];
  productsList: ProductRecord[];
  digitalGiftsList: DigitalGiftRecord[];
  onAddOrder: (record: Omit<OrderRecord, 'id'>) => Promise<void>;
  onUpdateOrder: (id: string, record: Partial<OrderRecord>) => Promise<void>;
  onDeleteOrder: (id: string) => Promise<void>;
  onAddProduct?: (record: Omit<ProductRecord, 'id'>) => Promise<void>;
  searchQuery: string;
  initialFilter?: string;
  orderPrefix?: string;
  autoOpenModal?: boolean;
  onResetAutoOpenModal?: () => void;
}

export const OrderLogView: React.FC<OrderLogViewProps> = ({
  ordersList = [],
  productsList = [],
  digitalGiftsList = [],
  onAddOrder,
  onUpdateOrder,
  onDeleteOrder,
  onAddProduct,
  searchQuery,
  initialFilter,
  orderPrefix = 'CD-',
  autoOpenModal,
  onResetAutoOpenModal,
}) => {
  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('list');
  const [paymentFilter, setPaymentFilter] = useState<'All' | 'Paid' | 'Unpaid'>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Pending' | 'In Progress' | 'Delivered'>(
    initialFilter === 'active' ? 'Pending' : 'All'
  );
  const [sortNewest, setSortNewest] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<OrderRecord | null>(null);

  // Invoice Modal State
  const [invoiceOrder, setInvoiceOrder] = useState<OrderRecord | null>(null);

  // WhatsApp Share Helper
  const handleShareWhatsApp = (ord: OrderRecord) => {
    const formattedNum = formatOrderNumber(ord.orderNumber, orderPrefix);
    const msg = ` नमस्ते ${ord.customerName} ज्यू! 🙏\nCoseli Durbar Nepal बाट हजुरको अर्डर पुष्टि भएको छ।\n\n📦 Order #: ${formattedNum}\n🎁 Gift Package: ${ord.productPackage}\n💰 Total Amount: Rs. ${ord.amount}\n📅 Delivery Date: ${formatDate(ord.deliveryDate)}\nStatus: ${ord.orderStatus} (${ord.paymentStatus})\n\nधन्यवाद! Coseli Durbar - Handmade Nepal Leaf Art & Gifts 🌸`;

    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
  };

  // Form Fields
  const [orderDate, setOrderDate] = useState(getTodayDateString());
  const [customerName, setCustomerName] = useState('');
  const [productPackage, setProductPackage] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<'Paid' | 'Unpaid'>('Unpaid');
  const [orderStatus, setOrderStatus] = useState<'Pending' | 'In Progress' | 'Delivered'>('Pending');
  const [deliveryDate, setDeliveryDate] = useState(getTodayDateString());
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Product Selection Mode & Inline Product Creation
  const [productSelectionMode, setProductSelectionMode] = useState<'catalog' | 'custom' | 'new_product'>('catalog');
  const [newProductName, setNewProductName] = useState('');
  const [newProductCategory, setNewProductCategory] = useState('Leaf Art');
  const [newProductSellingPrice, setNewProductSellingPrice] = useState('');
  const [newProductMaterialCost, setNewProductMaterialCost] = useState('');
  const [isCreatingProductInline, setIsCreatingProductInline] = useState(false);
  const [productCreationSuccess, setProductCreationSuccess] = useState('');

  // Delete State
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Product catalog choices combining tangible products + digital gifts
  const catalogOptions = [
    ...productsList.map((p) => ({ label: `${p.productName} (Rs. ${p.sellingPrice})`, price: p.sellingPrice, name: p.productName, type: 'product' })),
    ...digitalGiftsList.map((d) => ({ label: `${d.giftType} (${d.packageTier}) - Rs. ${d.price}`, price: d.price, name: `${d.giftType} (${d.packageTier})`, type: 'digital' })),
  ];

  const handleProductSelect = (selectedName: string) => {
    setProductPackage(selectedName);
    const found = catalogOptions.find((c) => c.name === selectedName);
    if (found) {
      setAmount(found.price.toString());
    }
  };

  const handleCreateProductInline = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!newProductName.trim()) return;
    const sPrice = parseFloat(newProductSellingPrice);
    const mCost = parseFloat(newProductMaterialCost) || 0;
    if (isNaN(sPrice) || sPrice <= 0) return;

    setIsCreatingProductInline(true);
    try {
      if (onAddProduct) {
        await onAddProduct({
          productName: newProductName.trim(),
          category: newProductCategory || 'Leaf Art',
          materialCost: mCost,
          sellingPrice: sPrice,
          notes: 'Added directly during customer order creation'
        });
      }
      const createdName = newProductName.trim();
      setProductPackage(createdName);
      setAmount(sPrice.toString());
      setProductCreationSuccess(`Product "${createdName}" created and selected for order!`);
      setProductSelectionMode('catalog');
      setNewProductName('');
      setNewProductSellingPrice('');
      setNewProductMaterialCost('');
      setTimeout(() => setProductCreationSuccess(''), 4000);
    } catch (err) {
      console.error('Error inline creating product:', err);
    } finally {
      setIsCreatingProductInline(false);
    }
  };

  // Filter orders
  const filteredOrders = ordersList.filter((ord) => {
    if (paymentFilter !== 'All' && ord.paymentStatus !== paymentFilter) return false;
    if (statusFilter !== 'All' && ord.orderStatus !== statusFilter) return false;

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchCust = ord.customerName.toLowerCase().includes(q);
      const matchProd = ord.productPackage.toLowerCase().includes(q);
      const matchNum = ord.orderNumber.toString().includes(q);
      if (!matchCust && !matchProd && !matchNum) return false;
    }

    return true;
  });

  // Sort
  const sortedOrders = [...filteredOrders].sort((a, b) => {
    const timeA = new Date(a.orderDate || 0).getTime();
    const timeB = new Date(b.orderDate || 0).getTime();
    return sortNewest ? timeB - timeA : timeA - timeB;
  });

  // Top Callouts: Unpaid Orders & Orders due this week
  const totalUnpaidValue = ordersList
    .filter((o) => o.paymentStatus === 'Unpaid')
    .reduce((sum, o) => sum + (o.amount || 0), 0);

  const today = new Date();
  const next7Days = new Date();
  next7Days.setDate(today.getDate() + 7);

  const ordersDueThisWeek = ordersList.filter((o) => {
    if (o.orderStatus === 'Delivered' || !o.deliveryDate) return false;
    const d = new Date(o.deliveryDate);
    return d >= today && d <= next7Days;
  }).length;

  const handleOpenAddModal = () => {
    setEditingRecord(null);
    setOrderDate(getTodayDateString());
    setCustomerName('');
    const firstProduct = catalogOptions[0]?.name || '';
    setProductPackage(firstProduct);
    setAmount(catalogOptions[0]?.price.toString() || '1000');
    setPaymentStatus('Unpaid');
    setOrderStatus('Pending');
    setDeliveryDate(getTodayDateString());
    setNotes('');
    setProductSelectionMode(catalogOptions.length > 0 ? 'catalog' : 'custom');
    setProductCreationSuccess('');
    setIsModalOpen(true);
  };

  useEffect(() => {
    if (autoOpenModal) {
      handleOpenAddModal();
      if (onResetAutoOpenModal) onResetAutoOpenModal();
    }
  }, [autoOpenModal]);

  const handleOpenEditModal = (ord: OrderRecord) => {
    setEditingRecord(ord);
    setOrderDate(ord.orderDate || getTodayDateString());
    setCustomerName(ord.customerName);
    setProductPackage(ord.productPackage);
    setAmount(ord.amount.toString());
    setPaymentStatus(ord.paymentStatus);
    setOrderStatus(ord.orderStatus);
    setDeliveryDate(ord.deliveryDate || getTodayDateString());
    setNotes(ord.notes || '');

    // Check if current productPackage exists in catalog
    const existsInCatalog = catalogOptions.some((c) => c.name === ord.productPackage);
    setProductSelectionMode(existsInCatalog ? 'catalog' : 'custom');
    setProductCreationSuccess('');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    if (!customerName || !productPackage || isNaN(numAmount) || numAmount <= 0) return;

    setIsSubmitting(true);
    try {
      if (editingRecord?.id) {
        await onUpdateOrder(editingRecord.id, {
          orderDate,
          customerName,
          productPackage,
          amount: numAmount,
          paymentStatus,
          orderStatus,
          deliveryDate,
          notes,
        });
      } else {
        const nextOrderNum = ordersList.length > 0 ? Math.max(...ordersList.map((o) => o.orderNumber || 1000)) + 1 : 1001;
        await onAddOrder({
          orderNumber: nextOrderNum,
          orderDate,
          customerName,
          productPackage,
          amount: numAmount,
          paymentStatus,
          orderStatus,
          deliveryDate,
          notes,
        });
      }
      setIsModalOpen(false);
    } catch (e) {
      console.error(e);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingId) return;
    try {
      await onDeleteOrder(deletingId);
      setDeletingId(null);
    } catch (e) {
      console.error(e);
    }
  };

  const handleQuickUpdateStatus = async (ord: OrderRecord, newStatus: 'Pending' | 'In Progress' | 'Delivered') => {
    if (!ord.id) return;
    await onUpdateOrder(ord.id, { orderStatus: newStatus });
  };

  return (
    <div className="space-y-6 pb-20 md:pb-6 animate-in fade-in duration-200">
      {/* Title & Action Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">📦</span>
            <h1 className="text-xl font-extrabold text-stone-900">Order Log</h1>
          </div>
          <p className="text-xs text-stone-500">
            Track customer orders, delivery schedules, and payment collections
          </p>
        </div>

        <button
          onClick={handleOpenAddModal}
          className="w-full sm:w-auto px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>+ Log New Order</span>
        </button>
      </div>

      {/* Top Callouts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-between shadow-xs">
          <div>
            <p className="text-[10px] uppercase font-bold text-amber-800">Unpaid Orders Value</p>
            <p className="text-2xl font-black text-amber-950">{formatNPR(totalUnpaidValue)}</p>
          </div>
          <div className="p-3 bg-amber-200/60 text-amber-900 rounded-xl">
            <AlertCircle className="w-6 h-6" />
          </div>
        </div>

        <div className="p-4 bg-orange-50 border border-orange-200 rounded-2xl flex items-center justify-between shadow-xs">
          <div>
            <p className="text-[10px] uppercase font-bold text-orange-800">Orders Due This Week</p>
            <p className="text-2xl font-black text-orange-950">{ordersDueThisWeek} Orders</p>
          </div>
          <div className="p-3 bg-orange-200/60 text-orange-900 rounded-xl">
            <Clock className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Filter & View Mode Controls */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-stone-200 shadow-xs">
        {/* Payment & Order Status Filters */}
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value as any)}
            className="px-3 py-1.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-bold text-stone-800 focus:outline-none focus:border-orange-500"
          >
            <option value="All">All Payment Statuses</option>
            <option value="Paid">Paid Only</option>
            <option value="Unpaid">Unpaid Only</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="px-3 py-1.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-bold text-stone-800 focus:outline-none focus:border-orange-500"
          >
            <option value="All">All Order Statuses</option>
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Delivered">Delivered</option>
          </select>
        </div>

        {/* Dual View Toggle & Sort */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="inline-flex p-1 bg-stone-100 rounded-xl text-xs font-bold text-stone-700">
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-lg transition-all flex items-center gap-1 ${
                viewMode === 'list' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-500 hover:text-stone-900'
              }`}
            >
              <List className="w-4 h-4" />
              <span className="hidden sm:inline">List</span>
            </button>
            <button
              onClick={() => setViewMode('kanban')}
              className={`p-1.5 rounded-lg transition-all flex items-center gap-1 ${
                viewMode === 'kanban' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-500 hover:text-stone-900'
              }`}
            >
              <Kanban className="w-4 h-4" />
              <span className="hidden sm:inline">Kanban</span>
            </button>
          </div>

          <button
            onClick={() => setSortNewest(!sortNewest)}
            className="p-2 text-xs font-semibold text-stone-600 bg-stone-100 hover:bg-stone-200 rounded-xl transition-colors"
            title="Sort Date"
          >
            <ArrowUpDown className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* List View */}
      {viewMode === 'list' && (
        sortedOrders.length === 0 ? (
          <EmptyState
            icon={<Package className="w-6 h-6" />}
            title="No Orders Found"
            description="Log your handmade gifts or digital website gift orders."
            actionLabel="+ Log Order"
            onAction={handleOpenAddModal}
          />
        ) : (
          <div className="bg-white rounded-3xl border border-stone-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-stone-50 text-[11px] font-bold uppercase tracking-wider text-stone-400 border-b border-stone-100">
                    <th className="p-4">Order #</th>
                    <th className="p-4">Date</th>
                    <th className="p-4">Customer</th>
                    <th className="p-4">Product / Gift Package</th>
                    <th className="p-4">Payment</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Amount (NPR)</th>
                    <th className="p-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-xs text-stone-800">
                  {sortedOrders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-stone-50/80 transition-colors">
                      <td className="p-4 font-black text-orange-600 whitespace-nowrap">
                        {formatOrderNumber(ord.orderNumber, orderPrefix)}
                      </td>
                      <td className="p-4 whitespace-nowrap font-medium text-stone-600">{formatDate(ord.orderDate)}</td>
                      <td className="p-4 font-bold text-stone-900 whitespace-nowrap">{ord.customerName}</td>
                      <td className="p-4 font-semibold text-stone-800 max-w-xs">
                        <div>{ord.productPackage}</div>
                        <p className="text-[10px] text-stone-400">Due: {formatDate(ord.deliveryDate)}</p>
                      </td>
                      <td className="p-4 whitespace-nowrap">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                            ord.paymentStatus === 'Paid'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : 'bg-amber-100 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {ord.paymentStatus}
                        </span>
                      </td>
                      <td className="p-4 whitespace-nowrap">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                            ord.orderStatus === 'Delivered'
                              ? 'bg-emerald-100 text-emerald-800'
                              : ord.orderStatus === 'In Progress'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-orange-100 text-orange-800'
                          }`}
                        >
                          {ord.orderStatus}
                        </span>
                      </td>
                      <td className="p-4 text-right font-black whitespace-nowrap text-sm text-stone-900">
                        {formatNPR(ord.amount)}
                      </td>
                      <td className="p-4 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => handleShareWhatsApp(ord)}
                            className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                            title="Share Order via WhatsApp"
                          >
                            <Send className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setInvoiceOrder(ord)}
                            className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                            title="Generate Invoice / Receipt"
                          >
                            <FileText className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleOpenEditModal(ord)}
                            className="p-1.5 text-stone-500 hover:text-stone-900 hover:bg-stone-100 rounded-lg transition-colors"
                            title="Edit Order"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDeletingId(ord.id!)}
                            className="p-1.5 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete Order"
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
        )
      )}

      {/* Kanban Board View */}
      {viewMode === 'kanban' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(['Pending', 'In Progress', 'Delivered'] as const).map((status) => {
            const columnOrders = sortedOrders.filter((o) => o.orderStatus === status);
            return (
              <div key={status} className="bg-stone-100/70 p-4 rounded-3xl border border-stone-200/80 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-stone-200">
                  <h3 className="font-extrabold text-xs uppercase tracking-wider text-stone-700">
                    {status} ({columnOrders.length})
                  </h3>
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      status === 'Delivered'
                        ? 'bg-emerald-500'
                        : status === 'In Progress'
                        ? 'bg-amber-500'
                        : 'bg-orange-500'
                    }`}
                  />
                </div>

                <div className="space-y-3 max-h-[65vh] overflow-y-auto pr-1">
                  {columnOrders.map((ord) => (
                    <div
                      key={ord.id}
                      className="p-4 bg-white rounded-2xl border border-stone-200 shadow-2xs space-y-2 hover:border-orange-300 transition-all"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-black text-xs text-orange-600">#{ord.orderNumber}</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            ord.paymentStatus === 'Paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {ord.paymentStatus}
                        </span>
                      </div>

                      <div>
                        <h4 className="font-bold text-stone-900 text-xs">{ord.customerName}</h4>
                        <p className="text-xs text-stone-600 font-medium">{ord.productPackage}</p>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-stone-100 text-[11px]">
                        <span className="font-black text-stone-900">{formatNPR(ord.amount)}</span>
                        <span className="text-stone-400 font-medium">Due: {formatDate(ord.deliveryDate)}</span>
                      </div>

                      <div className="flex items-center justify-between pt-1 text-[10px]">
                        <button
                          onClick={() => handleOpenEditModal(ord)}
                          className="text-stone-500 hover:text-stone-900 font-bold"
                        >
                          Edit
                        </button>

                        <div className="flex items-center gap-1">
                          {status !== 'Pending' && (
                            <button
                              onClick={() => handleQuickUpdateStatus(ord, status === 'Delivered' ? 'In Progress' : 'Pending')}
                              className="px-2 py-0.5 bg-stone-100 hover:bg-stone-200 rounded font-bold text-stone-600"
                            >
                              ← Move
                            </button>
                          )}
                          {status !== 'Delivered' && (
                            <button
                              onClick={() => handleQuickUpdateStatus(ord, status === 'Pending' ? 'In Progress' : 'Delivered')}
                              className="px-2 py-0.5 bg-orange-100 hover:bg-orange-200 text-orange-800 rounded font-bold"
                            >
                              Move →
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingRecord ? `Edit Order #${editingRecord.orderNumber}` : 'Log New Customer Order'}
        subtitle="Saves to Order Log + Auto-syncs Income upon Paid status"
        icon={<Package className="w-5 h-5 text-orange-600" />}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Customer Name *</label>
              <input
                type="text"
                required
                list="customer-suggestions"
                placeholder="e.g. Sujata Gurung"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              />
              <datalist id="customer-suggestions">
                {Array.from(new Set(ordersList.map((o) => o.customerName))).map((cName, i) => (
                  <option key={i} value={cName} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Order Date *</label>
              <input
                type="date"
                required
                value={orderDate}
                onChange={(e) => setOrderDate(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>

          {/* Product Selection / Creation Section */}
          <div className="space-y-2 border border-stone-200 p-3 rounded-2xl bg-stone-50/50">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="block text-xs font-bold text-stone-800">Product / Package *</label>
              
              {/* Selector Tabs */}
              <div className="flex items-center gap-1 bg-stone-200/70 p-1 rounded-xl text-[10px] font-bold">
                <button
                  type="button"
                  onClick={() => setProductSelectionMode('catalog')}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    productSelectionMode === 'catalog'
                      ? 'bg-white text-orange-600 shadow-xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  From Catalog ({catalogOptions.length})
                </button>
                <button
                  type="button"
                  onClick={() => setProductSelectionMode('custom')}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    productSelectionMode === 'custom'
                      ? 'bg-white text-orange-600 shadow-xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  Custom Name
                </button>
                <button
                  type="button"
                  onClick={() => setProductSelectionMode('new_product')}
                  className={`px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
                    productSelectionMode === 'new_product'
                      ? 'bg-orange-500 text-white shadow-xs'
                      : 'text-orange-700 bg-orange-100 hover:bg-orange-200'
                  }`}
                >
                  <Plus className="w-3 h-3" />
                  + Create Product
                </button>
              </div>
            </div>

            {/* Mode 1: Select From Catalog */}
            {productSelectionMode === 'catalog' && (
              <div className="space-y-1.5">
                <select
                  value={productPackage}
                  onChange={(e) => handleProductSelect(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-stone-200 rounded-xl text-xs font-semibold text-stone-900 focus:outline-none focus:border-orange-500"
                >
                  {catalogOptions.length === 0 ? (
                    <option value="" disabled>No products in catalog yet — switch tab to create one!</option>
                  ) : (
                    <>
                      <option value="" disabled>-- Select Product or Digital Gift --</option>
                      {productsList.length > 0 && (
                        <optgroup label="🍃 Physical Products Catalog">
                          {productsList.map((p, idx) => (
                            <option key={`p-${idx}`} value={p.productName}>
                              {p.productName} — Rs. {p.sellingPrice} ({p.category})
                            </option>
                          ))}
                        </optgroup>
                      )}
                      {digitalGiftsList.length > 0 && (
                        <optgroup label="🎁 Digital Gift Websites">
                          {digitalGiftsList.map((d, idx) => (
                            <option key={`d-${idx}`} value={`${d.giftType} (${d.packageTier})`}>
                              {d.giftType} ({d.packageTier}) — Rs. {d.price}
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </>
                  )}
                </select>
                {productCreationSuccess && (
                  <p className="text-[11px] text-emerald-700 font-bold bg-emerald-50 p-2 rounded-xl border border-emerald-200 flex items-center gap-1.5 animate-in fade-in">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    {productCreationSuccess}
                  </p>
                )}
              </div>
            )}

            {/* Mode 2: Custom Product Name */}
            {productSelectionMode === 'custom' && (
              <div>
                <input
                  type="text"
                  required
                  placeholder="e.g. Custom Leaf Art Frame + Handwritten Note"
                  value={productPackage}
                  onChange={(e) => setProductPackage(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
                />
                <p className="text-[10px] text-stone-500 mt-1">
                  Type any custom product title or special package description for this order.
                </p>
              </div>
            )}

            {/* Mode 3: Create & Save New Product directly to catalog */}
            {productSelectionMode === 'new_product' && (
              <div className="p-3.5 bg-orange-500/5 border border-orange-200 rounded-2xl space-y-3 animate-in fade-in">
                <div className="flex items-center justify-between border-b border-orange-200/60 pb-2">
                  <span className="text-xs font-bold text-orange-950 flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-orange-600" />
                    Create New Catalog Product
                  </span>
                  <span className="text-[10px] text-orange-700 font-bold bg-orange-100 px-2 py-0.5 rounded-full">Saves to Products Database</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-bold text-stone-700 mb-0.5">Product Name *</label>
                    <input
                      type="text"
                      placeholder="e.g. Handmade Leaf Keychain"
                      value={newProductName}
                      onChange={(e) => setNewProductName(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-stone-700 mb-0.5">Category *</label>
                    <select
                      value={newProductCategory}
                      onChange={(e) => setNewProductCategory(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
                    >
                      <option value="Leaf Art">Leaf Art</option>
                      <option value="Keychains">Keychains</option>
                      <option value="Frames">Frames</option>
                      <option value="Custom Craft">Custom Craft</option>
                      <option value="Digital Gift">Digital Gift</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-stone-700 mb-0.5">Selling Price (NPR) *</label>
                    <input
                      type="number"
                      placeholder="e.g. 1500"
                      value={newProductSellingPrice}
                      onChange={(e) => setNewProductSellingPrice(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-stone-700 mb-0.5">Material Cost (NPR)</label>
                    <input
                      type="number"
                      placeholder="e.g. 400"
                      value={newProductMaterialCost}
                      onChange={(e) => setNewProductMaterialCost(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCreateProductInline}
                  disabled={isCreatingProductInline || !newProductName.trim() || !newProductSellingPrice}
                  className="w-full py-2 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer active:scale-98"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isCreatingProductInline ? 'Saving to Database...' : 'Save Product & Select for Order'}</span>
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Selling Amount (NPR) *</label>
              <input
                type="number"
                min="1"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Payment Status *</label>
              <select
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value as any)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              >
                <option value="Unpaid">Unpaid</option>
                <option value="Paid">Paid (Auto-creates Income record)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Order Status *</label>
              <select
                value={orderStatus}
                onChange={(e) => setOrderStatus(e.target.value as any)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              >
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Delivered">Delivered</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Delivery / Handover Date *</label>
            <input
              type="date"
              required
              value={deliveryDate}
              onChange={(e) => setDeliveryDate(e.target.value)}
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Notes</label>
            <textarea
              rows={2}
              placeholder="e.g. Delivery address, custom song choice, or special gift message..."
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
            {isSubmitting ? 'Saving...' : editingRecord ? 'Save Changes' : '+ Log Order'}
          </button>
        </form>
      </Modal>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={!!deletingId}
        title="Delete Order Record?"
        message="Are you sure you want to delete this order from the system?"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeletingId(null)}
      />

      {/* Printable Invoice / Receipt Modal */}
      {invoiceOrder && (
        <Modal
          isOpen={!!invoiceOrder}
          onClose={() => setInvoiceOrder(null)}
          title={`Order Invoice: ${formatOrderNumber(invoiceOrder.orderNumber, orderPrefix)}`}
          subtitle="Official customer purchase receipt for Coseli Durbar"
          icon={<FileText className="w-5 h-5 text-indigo-600" />}
        >
          <div className="space-y-6 p-2" id="printable-invoice">
            {/* Header branding */}
            <div className="flex items-center justify-between pb-4 border-b border-stone-200">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xl">🌸</span>
                  <h2 className="text-xl font-extrabold text-stone-900">Coseli Durbar</h2>
                </div>
                <p className="text-[10px] text-stone-500">Nepal Handmade Leaf Art, Keychains & Digital Gift Websites</p>
              </div>
              <div className="text-right">
                <span className="text-xs font-black text-orange-600">INVOICE</span>
                <p className="text-xs font-bold text-stone-800">{formatOrderNumber(invoiceOrder.orderNumber, orderPrefix)}</p>
                <p className="text-[10px] text-stone-400">Date: {formatDate(invoiceOrder.orderDate)}</p>
              </div>
            </div>

            {/* Billed To / Delivery Details */}
            <div className="grid grid-cols-2 gap-4 text-xs bg-stone-50 p-4 rounded-2xl border border-stone-200">
              <div>
                <p className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">Customer / Billed To</p>
                <p className="font-bold text-stone-900 mt-1">{invoiceOrder.customerName}</p>
                <p className="text-stone-500 text-[11px] mt-0.5">Contact via WhatsApp / Phone</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">Delivery Details</p>
                <p className="font-bold text-stone-900 mt-1">Scheduled: {formatDate(invoiceOrder.deliveryDate)}</p>
                <p className="text-stone-500 text-[11px] mt-0.5">Status: {invoiceOrder.orderStatus}</p>
              </div>
            </div>

            {/* Itemized Line Table */}
            <div className="border border-stone-200 rounded-2xl overflow-hidden text-xs">
              <table className="w-full text-left">
                <thead className="bg-stone-100 text-[10px] font-bold uppercase text-stone-500 border-b border-stone-200">
                  <tr>
                    <th className="p-3">Item / Package Description</th>
                    <th className="p-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  <tr>
                    <td className="p-3">
                      <p className="font-bold text-stone-900">{invoiceOrder.productPackage}</p>
                      {invoiceOrder.notes && <p className="text-[10px] text-stone-500 italic">{invoiceOrder.notes}</p>}
                    </td>
                    <td className="p-3 text-right font-extrabold text-stone-900">{formatNPR(invoiceOrder.amount)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Invoice Total */}
            <div className="flex items-center justify-between p-4 bg-stone-900 text-white rounded-2xl">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-400">Total Payable</p>
                <p className="text-xs text-stone-300">Payment Status: {invoiceOrder.paymentStatus}</p>
              </div>
              <p className="text-xl font-black text-amber-400">{formatNPR(invoiceOrder.amount)}</p>
            </div>

            {/* Modal Footer Controls */}
            <div className="flex justify-between items-center pt-2 border-t border-stone-100">
              <button
                onClick={() => handleShareWhatsApp(invoiceOrder)}
                className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send via WhatsApp</span>
              </button>

              <div className="flex gap-2">
                <button
                  onClick={() => window.print()}
                  className="flex items-center gap-1.5 px-4 py-2 bg-stone-800 hover:bg-stone-900 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Receipt</span>
                </button>
                <button
                  onClick={() => setInvoiceOrder(null)}
                  className="px-4 py-2 bg-stone-100 text-stone-700 rounded-xl text-xs font-semibold hover:bg-stone-200 transition cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
