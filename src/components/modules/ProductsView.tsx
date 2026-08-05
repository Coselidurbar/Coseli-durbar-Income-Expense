import React, { useState, useEffect } from 'react';
import { ProductRecord } from '../../types';
import { formatNPR, calculateProfit, calculateProfitMargin } from '../../utils/formatters';
import { Modal } from '../common/Modal';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { EmptyState } from '../common/EmptyState';
import { Tag, Plus, Edit2, Trash2, Search, Percent, DollarSign } from 'lucide-react';

interface ProductsViewProps {
  productsList: ProductRecord[];
  onAddProduct: (record: Omit<ProductRecord, 'id'>) => Promise<void>;
  onUpdateProduct: (id: string, record: Partial<ProductRecord>) => Promise<void>;
  onDeleteProduct: (id: string) => Promise<void>;
  searchQuery: string;
  autoOpenModal?: boolean;
  onResetAutoOpenModal?: () => void;
}

export const ProductsView: React.FC<ProductsViewProps> = ({
  productsList = [],
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  searchQuery,
  autoOpenModal,
  onResetAutoOpenModal,
}) => {
  const [categoryFilter, setCategoryFilter] = useState('All');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<ProductRecord | null>(null);

  // Form Fields
  const [productName, setProductName] = useState('');
  const [category, setCategory] = useState('Leaf Art');
  const [customCategory, setCustomCategory] = useState('');
  const [materialCost, setMaterialCost] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete State
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Computed values preview for modal
  const numMat = parseFloat(materialCost) || 0;
  const numSell = parseFloat(sellingPrice) || 0;
  const computedProfit = calculateProfit(numSell, numMat);
  const computedMargin = calculateProfitMargin(numSell, numMat);

  // Extract categories
  const categoriesList = Array.from(new Set(['All', 'Leaf Art', 'Keychains', 'Lockets', ...productsList.map((p) => p.category)]));

  const filteredProducts = productsList.filter((p) => {
    if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchName = p.productName.toLowerCase().includes(q);
      const matchCat = p.category.toLowerCase().includes(q);
      if (!matchName && !matchCat) return false;
    }

    return true;
  });

  const handleOpenAddModal = () => {
    setEditingRecord(null);
    setProductName('');
    setCategory('Leaf Art');
    setCustomCategory('');
    setMaterialCost('300');
    setSellingPrice('1200');
    setNotes('');
    setIsModalOpen(true);
  };

  useEffect(() => {
    if (autoOpenModal) {
      handleOpenAddModal();
      if (onResetAutoOpenModal) onResetAutoOpenModal();
    }
  }, [autoOpenModal]);

  const handleOpenEditModal = (p: ProductRecord) => {
    setEditingRecord(p);
    setProductName(p.productName);
    setCategory(p.category);
    setCustomCategory('');
    setMaterialCost(p.materialCost.toString());
    setSellingPrice(p.sellingPrice.toString());
    setNotes(p.notes || '');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalCategory = category === 'Other' ? customCategory || 'Custom Gifts' : category;
    if (!productName || !finalCategory || isNaN(numMat) || isNaN(numSell)) return;

    setIsSubmitting(true);
    try {
      if (editingRecord?.id) {
        await onUpdateProduct(editingRecord.id, {
          productName,
          category: finalCategory,
          materialCost: numMat,
          sellingPrice: numSell,
          notes,
        });
      } else {
        await onAddProduct({
          productName,
          category: finalCategory,
          materialCost: numMat,
          sellingPrice: numSell,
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
      await onDeleteProduct(deletingId);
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
            <span className="text-2xl">🏷️</span>
            <h1 className="text-xl font-extrabold text-stone-900">Products — Cost & Selling Price</h1>
          </div>
          <p className="text-xs text-stone-500">
            Physical items cost structure, material expenses, and margin calculations
          </p>
        </div>

        <button
          onClick={handleOpenAddModal}
          className="w-full sm:w-auto px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>+ Add Product</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center gap-2 bg-white p-3 rounded-2xl border border-stone-200 shadow-xs overflow-x-auto">
        <span className="text-xs font-bold text-stone-400 uppercase tracking-wider shrink-0 pl-1">Category:</span>
        {categoriesList.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1 rounded-xl text-xs font-bold transition-all shrink-0 ${
              categoryFilter === cat
                ? 'bg-stone-900 text-white shadow-xs'
                : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Table */}
      {filteredProducts.length === 0 ? (
        <EmptyState
          icon={<Tag className="w-6 h-6" />}
          title="No Products Found"
          description="Add physical gift items to track cost vs selling price."
          actionLabel="+ Add Product"
          onAction={handleOpenAddModal}
        />
      ) : (
        <div className="bg-white rounded-3xl border border-stone-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-stone-50 text-[11px] font-bold uppercase tracking-wider text-stone-400 border-b border-stone-100">
                  <th className="p-4">Product Name</th>
                  <th className="p-4">Category</th>
                  <th className="p-4 text-right">Material Cost</th>
                  <th className="p-4 text-right">Selling Price</th>
                  <th className="p-4 text-right">Profit (Auto)</th>
                  <th className="p-4 text-right">Margin % (Auto)</th>
                  <th className="p-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-xs text-stone-800">
                {filteredProducts.map((p) => {
                  const profit = calculateProfit(p.sellingPrice, p.materialCost);
                  const margin = calculateProfitMargin(p.sellingPrice, p.materialCost);

                  return (
                    <tr key={p.id} className="hover:bg-stone-50/80 transition-colors">
                      <td className="p-4 font-extrabold text-stone-900 max-w-xs">
                        <div>{p.productName}</div>
                        {p.notes && <p className="text-[10px] font-normal text-stone-400 truncate">{p.notes}</p>}
                      </td>
                      <td className="p-4 whitespace-nowrap font-bold text-stone-600">
                        <span className="px-2.5 py-1 bg-stone-100 text-stone-700 rounded-lg text-[11px]">
                          {p.category}
                        </span>
                      </td>
                      <td className="p-4 text-right font-semibold text-stone-600 whitespace-nowrap">
                        {formatNPR(p.materialCost)}
                      </td>
                      <td className="p-4 text-right font-black text-stone-900 whitespace-nowrap text-sm">
                        {formatNPR(p.sellingPrice)}
                      </td>

                      {/* Auto Computed Profit (Grey / Italic Style) */}
                      <td className="p-4 text-right font-extrabold text-emerald-600 italic bg-stone-50/50 whitespace-nowrap">
                        {formatNPR(profit)}
                      </td>

                      {/* Auto Computed Margin % (Grey / Italic Style) */}
                      <td className="p-4 text-right font-bold text-stone-500 italic bg-stone-50/50 whitespace-nowrap">
                        {margin.toFixed(1)}%
                      </td>

                      <td className="p-4 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => handleOpenEditModal(p)}
                            className="p-1.5 text-stone-500 hover:text-stone-900 hover:bg-stone-100 rounded-lg transition-colors"
                            title="Edit"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDeletingId(p.id!)}
                            className="p-1.5 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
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

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingRecord ? 'Edit Product' : 'Add New Product'}
        subtitle="Profit and margin % update automatically in real time"
        icon={<Tag className="w-5 h-5 text-orange-600" />}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Product Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Handmade Bodhi Leaf Art (Framed)"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Category *</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
            >
              <option value="Leaf Art">Leaf Art</option>
              <option value="Keychains">Keychains</option>
              <option value="Lockets">Lockets</option>
              <option value="Other">Other Category...</option>
            </select>
            {category === 'Other' && (
              <input
                type="text"
                required
                placeholder="Type custom category name..."
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                className="w-full mt-2 px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-none focus:border-orange-500"
              />
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Material Cost (NPR) *</label>
              <input
                type="number"
                min="0"
                required
                placeholder="e.g. 350"
                value={materialCost}
                onChange={(e) => setMaterialCost(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Selling Price (NPR) *</label>
              <input
                type="number"
                min="1"
                required
                placeholder="e.g. 1200"
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>

          {/* Computed Live Display Banner */}
          <div className="p-3 bg-stone-100 rounded-2xl flex items-center justify-between border border-stone-200 text-xs italic">
            <div>
              <span className="text-stone-500 font-bold">Computed Profit:</span>{' '}
              <span className="font-extrabold text-emerald-600">{formatNPR(computedProfit)}</span>
            </div>
            <div>
              <span className="text-stone-500 font-bold">Profit Margin:</span>{' '}
              <span className="font-extrabold text-stone-900">{computedMargin.toFixed(1)}%</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Notes / Description</label>
            <textarea
              rows={2}
              placeholder="e.g. Skeleton leaf painted with custom couple silhouette..."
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
            {isSubmitting ? 'Saving...' : editingRecord ? 'Save Changes' : '+ Add Product'}
          </button>
        </form>
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        isOpen={!!deletingId}
        title="Delete Product?"
        message="Are you sure you want to delete this product from the catalog?"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeletingId(null)}
      />
    </div>
  );
};
