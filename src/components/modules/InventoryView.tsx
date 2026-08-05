import React, { useState, useMemo, useEffect } from 'react';
import { InventoryRecord, SupplierRecord } from '../../types';
import { Modal } from '../common/Modal';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { EmptyState } from '../common/EmptyState';
import { formatDate } from '../../utils/formatters';
import {
  Package,
  Plus,
  Search,
  Filter,
  AlertTriangle,
  Edit2,
  Trash2,
  Boxes,
  Truck,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';

interface InventoryViewProps {
  inventoryList: InventoryRecord[];
  suppliersList: SupplierRecord[];
  onAddInventory: (rec: Omit<InventoryRecord, 'id'>) => Promise<void>;
  onUpdateInventory: (id: string, rec: Partial<InventoryRecord>) => Promise<void>;
  onDeleteInventory: (id: string) => Promise<void>;
  searchQuery?: string;
  initialFilter?: string;
  autoOpenModal?: boolean;
  onResetAutoOpenModal?: () => void;
}

export function InventoryView({
  inventoryList = [],
  suppliersList = [],
  onAddInventory,
  onUpdateInventory,
  onDeleteInventory,
  searchQuery = '',
  initialFilter = '',
  autoOpenModal,
  onResetAutoOpenModal,
}: InventoryViewProps) {
  const [localSearch, setLocalSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'All' | 'Raw Material' | 'Finished Product'>('All');
  const [lowStockOnly, setLowStockOnly] = useState(initialFilter === 'lowStock');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryRecord | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    itemName: '',
    type: 'Raw Material' as 'Raw Material' | 'Finished Product',
    currentStockQty: 0,
    unit: 'Pcs',
    reorderLevel: 5,
    linkedSupplierId: '',
    linkedSupplierName: '',
    lastRestockedDate: new Date().toISOString().split('T')[0],
    notes: '',
  });

  const effectiveSearch = localSearch || searchQuery;

  // Filtered List
  const filteredInventory = useMemo(() => {
    return inventoryList.filter((item) => {
      const matchesSearch =
        item.itemName.toLowerCase().includes(effectiveSearch.toLowerCase()) ||
        (item.notes && item.notes.toLowerCase().includes(effectiveSearch.toLowerCase())) ||
        (item.linkedSupplierName && item.linkedSupplierName.toLowerCase().includes(effectiveSearch.toLowerCase()));

      const matchesType = typeFilter === 'All' || item.type === typeFilter;
      const matchesLowStock = !lowStockOnly || item.currentStockQty <= item.reorderLevel;

      return matchesSearch && matchesType && matchesLowStock;
    });
  }, [inventoryList, effectiveSearch, typeFilter, lowStockOnly]);

  // KPI Metrics
  const totalItems = inventoryList.length;
  const lowStockCount = inventoryList.filter((i) => i.currentStockQty <= i.reorderLevel).length;
  const rawMaterialsCount = inventoryList.filter((i) => i.type === 'Raw Material').length;
  const finishedProductsCount = inventoryList.filter((i) => i.type === 'Finished Product').length;

  const handleOpenAddModal = () => {
    setEditingItem(null);
    setFormData({
      itemName: '',
      type: 'Raw Material',
      currentStockQty: 10,
      unit: 'Pcs',
      reorderLevel: 5,
      linkedSupplierId: '',
      linkedSupplierName: '',
      lastRestockedDate: new Date().toISOString().split('T')[0],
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

  const handleOpenEditModal = (item: InventoryRecord) => {
    setEditingItem(item);
    setFormData({
      itemName: item.itemName,
      type: item.type,
      currentStockQty: item.currentStockQty,
      unit: item.unit || 'Pcs',
      reorderLevel: item.reorderLevel,
      linkedSupplierId: item.linkedSupplierId || '',
      linkedSupplierName: item.linkedSupplierName || '',
      lastRestockedDate: item.lastRestockedDate || new Date().toISOString().split('T')[0],
      notes: item.notes || '',
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.itemName.trim()) return;

    let selectedSupplierName = formData.linkedSupplierName;
    if (formData.linkedSupplierId) {
      const matched = suppliersList.find((s) => s.id === formData.linkedSupplierId);
      if (matched) selectedSupplierName = matched.supplierName;
    }

    const payload = {
      ...formData,
      linkedSupplierName: selectedSupplierName,
    };

    if (editingItem && editingItem.id) {
      await onUpdateInventory(editingItem.id, payload);
    } else {
      await onAddInventory(payload);
    }

    setIsModalOpen(false);
  };

  const handleDelete = async () => {
    if (deleteConfirmId) {
      await onDeleteInventory(deleteConfirmId);
      setDeleteConfirmId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-stone-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-amber-100 text-amber-800 rounded-xl">
              <Boxes className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-stone-900">Inventory & Stock Tracker</h1>
          </div>
          <p className="text-xs text-stone-500 mt-1">
            Track raw materials, finished gift packages, reorder levels & linked suppliers
          </p>
        </div>

        <button
          onClick={handleOpenAddModal}
          className="flex items-center justify-center gap-2 px-5 py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-2xl text-xs font-semibold tracking-wide transition shadow-xs hover:shadow-md cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Stock Item</span>
        </button>
      </div>

      {/* KPI Cards Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-stone-200/80">
          <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">Total Items Logged</p>
          <p className="text-2xl font-bold text-stone-900 mt-1">{totalItems}</p>
        </div>

        <div
          onClick={() => setLowStockOnly(!lowStockOnly)}
          className={`p-4 rounded-2xl border cursor-pointer transition ${
            lowStockOnly
              ? 'bg-rose-50 border-rose-300 ring-2 ring-rose-400'
              : 'bg-white border-stone-200/80 hover:border-rose-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold text-rose-700 uppercase tracking-wider">Low Stock Alert</p>
            {lowStockCount > 0 && <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>}
          </div>
          <p className="text-2xl font-bold text-rose-800 mt-1 flex items-center gap-2">
            {lowStockCount}
            {lowStockCount > 0 && <AlertTriangle className="w-4 h-4 text-rose-600" />}
          </p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-stone-200/80">
          <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">Raw Materials</p>
          <p className="text-2xl font-bold text-stone-900 mt-1">{rawMaterialsCount}</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-stone-200/80">
          <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">Finished Products</p>
          <p className="text-2xl font-bold text-stone-900 mt-1">{finishedProductsCount}</p>
        </div>
      </div>

      {/* Filter and Control Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-stone-200/80">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            placeholder="Search stock by item name, supplier, or notes..."
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          {/* Type Filter */}
          <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-xl">
            {(['All', 'Raw Material', 'Finished Product'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTypeFilter(t)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                  typeFilter === t
                    ? 'bg-white text-stone-900 shadow-xs font-bold'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {/* Low Stock Toggle */}
          <button
            onClick={() => setLowStockOnly(!lowStockOnly)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
              lowStockOnly
                ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Low Stock Only</span>
          </button>
        </div>
      </div>

      {/* Inventory Table */}
      {filteredInventory.length === 0 ? (
        <EmptyState
          icon={<Boxes className="w-12 h-12 text-stone-400" />}
          title="No Stock Items Found"
          description="Try adjusting your search query or add a new inventory item to get started."
          actionLabel="Add First Item"
          onAction={handleOpenAddModal}
        />
      ) : (
        <div className="bg-white rounded-3xl border border-stone-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-stone-50 border-b border-stone-200 text-[11px] font-bold text-stone-500 uppercase tracking-wider">
                  <th className="py-3.5 px-4">Item Name</th>
                  <th className="py-3.5 px-4">Type</th>
                  <th className="py-3.5 px-4">Current Stock</th>
                  <th className="py-3.5 px-4">Reorder Level</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Linked Supplier</th>
                  <th className="py-3.5 px-4">Last Restocked</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-xs">
                {filteredInventory.map((item) => {
                  const isLow = item.currentStockQty <= item.reorderLevel;
                  return (
                    <tr key={item.id} className="hover:bg-stone-50/80 transition">
                      <td className="py-3.5 px-4 font-bold text-stone-900">
                        {item.itemName}
                        {item.notes && <p className="text-[10px] text-stone-400 font-normal">{item.notes}</p>}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                            item.type === 'Raw Material'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {item.type}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-extrabold text-stone-900">
                        {item.currentStockQty} <span className="text-stone-500 font-medium">{item.unit || 'Pcs'}</span>
                      </td>
                      <td className="py-3.5 px-4 text-stone-600 font-medium">
                        {item.reorderLevel} {item.unit || 'Pcs'}
                      </td>
                      <td className="py-3.5 px-4">
                        {isLow ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-800 animate-pulse">
                            <AlertTriangle className="w-3 h-3 text-rose-600" />
                            Low Stock
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-stone-100 text-stone-700">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            In Stock
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-stone-700">
                        {item.linkedSupplierName ? (
                          <span className="flex items-center gap-1 font-medium">
                            <Truck className="w-3 h-3 text-stone-400" />
                            {item.linkedSupplierName}
                          </span>
                        ) : (
                          <span className="text-stone-400 italic">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-stone-500">{formatDate(item.lastRestockedDate)}</td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleOpenEditModal(item)}
                            className="p-1.5 text-stone-500 hover:text-stone-900 hover:bg-stone-100 rounded-lg transition cursor-pointer"
                            title="Edit"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => item.id && setDeleteConfirmId(item.id)}
                            className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Inventory Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingItem ? 'Edit Inventory Item' : 'Add Stock Item'}
        subtitle="Manage inventory quantities, reorder thresholds & linked suppliers"
        icon={<Boxes className="w-5 h-5 text-orange-600" />}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">Item Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Handmade Craft Paper, Velvet Gift Box, CD-Standard Box"
              value={formData.itemName}
              onChange={(e) => setFormData({ ...formData, itemName: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:ring-2 focus:ring-orange-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">Type *</label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:ring-2 focus:ring-orange-500 focus:outline-none"
              >
                <option value="Raw Material">Raw Material</option>
                <option value="Finished Product">Finished Product</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">Unit *</label>
              <input
                type="text"
                placeholder="e.g. Pcs, Kg, Meters, Boxes, Packs"
                value={formData.unit}
                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:ring-2 focus:ring-orange-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">Current Stock Qty *</label>
              <input
                type="number"
                min="0"
                required
                value={formData.currentStockQty}
                onChange={(e) => setFormData({ ...formData, currentStockQty: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:ring-2 focus:ring-orange-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">Reorder Level *</label>
              <input
                type="number"
                min="0"
                required
                value={formData.reorderLevel}
                onChange={(e) => setFormData({ ...formData, reorderLevel: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:ring-2 focus:ring-orange-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">Linked Supplier</label>
              <select
                value={formData.linkedSupplierId}
                onChange={(e) => {
                  const id = e.target.value;
                  const found = suppliersList.find((s) => s.id === id);
                  setFormData({
                    ...formData,
                    linkedSupplierId: id,
                    linkedSupplierName: found ? found.supplierName : '',
                  });
                }}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:ring-2 focus:ring-orange-500 focus:outline-none"
              >
                <option value="">-- None --</option>
                {suppliersList.map((sup) => (
                  <option key={sup.id} value={sup.id}>
                    {sup.supplierName} ({sup.productService})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">Last Restocked Date</label>
              <input
                type="date"
                value={formData.lastRestockedDate}
                onChange={(e) => setFormData({ ...formData, lastRestockedDate: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:ring-2 focus:ring-orange-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">Notes</label>
            <textarea
              rows={2}
              placeholder="e.g. Storage Location, batch number, reorder lead time..."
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
              {editingItem ? 'Save Changes' : 'Create Stock Item'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteConfirmId}
        onClose={() => setDeleteConfirmId(null)}
        onConfirm={handleDelete}
        title="Delete Stock Item"
        message="Are you sure you want to delete this inventory record? This action cannot be undone."
        confirmText="Delete Item"
      />
    </div>
  );
}
