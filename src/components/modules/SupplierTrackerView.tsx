import React, { useState } from 'react';
import { SupplierRecord } from '../../types';
import { formatNPR } from '../../utils/formatters';
import { Modal } from '../common/Modal';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { EmptyState } from '../common/EmptyState';
import { Truck, Plus, Star, Edit2, Trash2, MapPin, Phone, Clock } from 'lucide-react';

interface SupplierTrackerViewProps {
  suppliers: SupplierRecord[];
  onAddSupplier: (record: Omit<SupplierRecord, 'id'>) => Promise<void>;
  onUpdateSupplier: (id: string, record: Partial<SupplierRecord>) => Promise<void>;
  onDeleteSupplier: (id: string) => Promise<void>;
  searchQuery: string;
}

export const SupplierTrackerView: React.FC<SupplierTrackerViewProps> = ({
  suppliers = [],
  onAddSupplier,
  onUpdateSupplier,
  onDeleteSupplier,
  searchQuery,
}) => {
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<SupplierRecord | null>(null);

  // Form Fields
  const [supplierName, setSupplierName] = useState('');
  const [productService, setProductService] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phoneEmail, setPhoneEmail] = useState('');
  const [location, setLocation] = useState('Kathmandu');
  const [leadTimeDays, setLeadTimeDays] = useState('2');
  const [minOrderQty, setMinOrderQty] = useState('10');
  const [unitPrice, setUnitPrice] = useState('500');
  const [paymentTerms, setPaymentTerms] = useState('Cash / eSewa');
  const [rating, setRating] = useState('5');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete State
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filteredList = suppliers.filter((item) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.supplierName.toLowerCase().includes(q) ||
      item.productService.toLowerCase().includes(q) ||
      (item.location || '').toLowerCase().includes(q)
    );
  });

  const handleOpenAdd = () => {
    setEditingRecord(null);
    setSupplierName('');
    setProductService('Epoxy Resin & Hardener');
    setContactPerson('');
    setPhoneEmail('');
    setLocation('New Road, Kathmandu');
    setLeadTimeDays('1');
    setMinOrderQty('1');
    setUnitPrice('2400');
    setPaymentTerms('Cash / eSewa');
    setRating('5');
    setNotes('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: SupplierRecord) => {
    setEditingRecord(item);
    setSupplierName(item.supplierName);
    setProductService(item.productService);
    setContactPerson(item.contactPerson || '');
    setPhoneEmail(item.phoneEmail || '');
    setLocation(item.location || '');
    setLeadTimeDays(item.leadTimeDays?.toString() || '1');
    setMinOrderQty(item.minOrderQty?.toString() || '1');
    setUnitPrice(item.unitPrice?.toString() || '0');
    setPaymentTerms(item.paymentTerms || '');
    setRating(item.rating?.toString() || '5');
    setNotes(item.notes || '');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierName || !productService) return;

    setIsSubmitting(true);
    try {
      const numLead = parseInt(leadTimeDays) || 1;
      const numMin = parseInt(minOrderQty) || 1;
      const numPrice = parseFloat(unitPrice) || 0;
      const numRate = parseInt(rating) || 5;

      if (editingRecord?.id) {
        await onUpdateSupplier(editingRecord.id, {
          supplierName,
          productService,
          contactPerson,
          phoneEmail,
          location,
          leadTimeDays: numLead,
          minOrderQty: numMin,
          unitPrice: numPrice,
          paymentTerms,
          rating: numRate,
          notes,
        });
      } else {
        await onAddSupplier({
          supplierName,
          productService,
          contactPerson,
          phoneEmail,
          location,
          leadTimeDays: numLead,
          minOrderQty: numMin,
          unitPrice: numPrice,
          paymentTerms,
          rating: numRate,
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
      await onDeleteSupplier(deletingId);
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
            <span className="text-2xl">🚚</span>
            <h1 className="text-xl font-extrabold text-stone-900">Supplier Tracker</h1>
          </div>
          <p className="text-xs text-stone-500">
            Material suppliers, resin vendors, dried leaf sources & wholesale prices
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="w-full sm:w-auto px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>+ Add Supplier</span>
        </button>
      </div>

      {/* Cards Grid */}
      {filteredList.length === 0 ? (
        <EmptyState
          icon={<Truck className="w-6 h-6" />}
          title="No Suppliers Found"
          description="Log raw material suppliers for resin, dried leaves, brass lockets, and boxes."
          actionLabel="+ Add Supplier"
          onAction={handleOpenAdd}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredList.map((sup) => (
            <div
              key={sup.id}
              className="p-5 bg-white rounded-3xl border border-stone-200 shadow-xs space-y-3 flex flex-col justify-between hover:border-orange-300 transition-all"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-orange-600 uppercase tracking-wider">
                    {sup.productService}
                  </span>

                  {/* Star Rating */}
                  <div className="flex items-center gap-0.5 text-amber-500">
                    {Array.from({ length: sup.rating || 5 }).map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                    ))}
                  </div>
                </div>

                <h3 className="font-extrabold text-stone-900 text-base">{sup.supplierName}</h3>

                {sup.location && (
                  <p className="text-xs text-stone-500 flex items-center gap-1 font-semibold">
                    <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                    <span>{sup.location}</span>
                  </p>
                )}

                {sup.phoneEmail && (
                  <p className="text-xs text-stone-700 font-mono bg-stone-50 p-2 rounded-xl border border-stone-100">
                    {sup.phoneEmail} {sup.contactPerson ? `(${sup.contactPerson})` : ''}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                  <div>
                    <span className="text-stone-400 block font-bold uppercase">Lead Time</span>
                    <span className="font-bold text-stone-800">{sup.leadTimeDays || 1} Days</span>
                  </div>
                  <div>
                    <span className="text-stone-400 block font-bold uppercase">Unit Price</span>
                    <span className="font-black text-stone-900">{formatNPR(sup.unitPrice)}</span>
                  </div>
                </div>

                {sup.notes && <p className="text-xs italic text-stone-500">{sup.notes}</p>}
              </div>

              {/* Actions */}
              <div className="pt-3 border-t border-stone-100 flex items-center justify-between text-xs">
                <span className="text-[10px] text-stone-400 font-semibold">{sup.paymentTerms || 'Cash'}</span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleOpenEdit(sup)}
                    className="p-1.5 text-stone-500 hover:text-stone-900 hover:bg-stone-100 rounded-lg"
                    title="Edit"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setDeletingId(sup.id!)}
                    className="p-1.5 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingRecord ? 'Edit Supplier Details' : 'Add New Supplier'}
        subtitle="Track vendor contact, lead time, and material pricing"
        icon={<Truck className="w-5 h-5 text-orange-600" />}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Supplier Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. New Road Craft Center"
                value={supplierName}
                onChange={(e) => setSupplierName(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Product / Material Provided *</label>
              <input
                type="text"
                required
                placeholder="e.g. Epoxy Resin & Gold Flakes"
                value={productService}
                onChange={(e) => setProductService(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Contact Person</label>
              <input
                type="text"
                placeholder="e.g. Ramesh Sunar"
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Phone / Email</label>
              <input
                type="text"
                placeholder="e.g. 9841223344"
                value={phoneEmail}
                onChange={(e) => setPhoneEmail(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Location</label>
              <input
                type="text"
                placeholder="e.g. Patan Durbar Square"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Lead Time (Days)</label>
              <input
                type="number"
                min="1"
                value={leadTimeDays}
                onChange={(e) => setLeadTimeDays(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Unit Price (NPR)</label>
              <input
                type="number"
                min="0"
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Payment Terms</label>
              <input
                type="text"
                placeholder="e.g. Cash on Pickup / eSewa"
                value={paymentTerms}
                onChange={(e) => setPaymentTerms(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Rating (1 - 5 Stars)</label>
              <select
                value={rating}
                onChange={(e) => setRating(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              >
                <option value="5">5 Stars (Excellent)</option>
                <option value="4">4 Stars (Good)</option>
                <option value="3">3 Stars (Average)</option>
                <option value="2">2 Stars (Slow)</option>
                <option value="1">1 Star (Poor)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Notes</label>
            <textarea
              rows={2}
              placeholder="e.g. Uniform quality dried skeleton leaves..."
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
            {isSubmitting ? 'Saving...' : editingRecord ? 'Save Changes' : '+ Add Supplier'}
          </button>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deletingId}
        title="Delete Supplier?"
        message="Are you sure you want to remove this supplier record?"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeletingId(null)}
      />
    </div>
  );
};
