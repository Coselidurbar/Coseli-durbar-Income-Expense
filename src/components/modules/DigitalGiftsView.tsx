import React, { useState } from 'react';
import { DigitalGiftRecord } from '../../types';
import { formatNPR } from '../../utils/formatters';
import { Modal } from '../common/Modal';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { EmptyState } from '../common/EmptyState';
import { Laptop, Plus, ExternalLink, Edit2, Trash2, CheckCircle2, Clock, Sparkles } from 'lucide-react';

interface DigitalGiftsViewProps {
  digitalGiftsList: DigitalGiftRecord[];
  onAddDigitalGift: (record: Omit<DigitalGiftRecord, 'id'>) => Promise<void>;
  onUpdateDigitalGift: (id: string, record: Partial<DigitalGiftRecord>) => Promise<void>;
  onDeleteDigitalGift: (id: string) => Promise<void>;
  searchQuery: string;
}

export const DigitalGiftsView: React.FC<DigitalGiftsViewProps> = ({
  digitalGiftsList = [],
  onAddDigitalGift,
  onUpdateDigitalGift,
  onDeleteDigitalGift,
  searchQuery,
}) => {
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<DigitalGiftRecord | null>(null);

  // Form Fields
  const [giftType, setGiftType] = useState('Birthday Website');
  const [packageTier, setPackageTier] = useState<'Basic' | 'Standard' | 'Premium'>('Standard');
  const [features, setFeatures] = useState('');
  const [price, setPrice] = useState('');
  const [deliveryTime, setDeliveryTime] = useState('48 Hours');
  const [demoLink, setDemoLink] = useState('');
  const [status, setStatus] = useState<'Ready' | 'Not Started' | 'In Progress'>('Ready');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete State
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Filter & Group by Gift Type
  const filteredList = digitalGiftsList.filter((item) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.giftType.toLowerCase().includes(q) ||
      item.features.toLowerCase().includes(q) ||
      item.packageTier.toLowerCase().includes(q)
    );
  });

  // Group by Gift Type (e.g., Birthday Website, Proposal Website, Anniversary Website)
  const groupedGifts: { [type: string]: DigitalGiftRecord[] } = {};
  filteredList.forEach((item) => {
    if (!groupedGifts[item.giftType]) {
      groupedGifts[item.giftType] = [];
    }
    groupedGifts[item.giftType].push(item);
  });

  const handleOpenAddModal = () => {
    setEditingRecord(null);
    setGiftType('Birthday Website');
    setPackageTier('Standard');
    setFeatures('Interactive timeline, 15 photos + video embed, custom background song, countdown clock');
    setPrice('1899');
    setDeliveryTime('48 Hours');
    setDemoLink('https://coselidurbar.com/demo/birthday-standard');
    setStatus('Ready');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (item: DigitalGiftRecord) => {
    setEditingRecord(item);
    setGiftType(item.giftType);
    setPackageTier(item.packageTier);
    setFeatures(item.features);
    setPrice(item.price.toString());
    setDeliveryTime(item.deliveryTime);
    setDemoLink(item.demoLink || '');
    setStatus(item.status);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numPrice = parseFloat(price);
    if (!giftType || !features || isNaN(numPrice) || numPrice <= 0) return;

    setIsSubmitting(true);
    try {
      if (editingRecord?.id) {
        await onUpdateDigitalGift(editingRecord.id, {
          giftType,
          packageTier,
          features,
          price: numPrice,
          deliveryTime,
          demoLink,
          status,
        });
      } else {
        await onAddDigitalGift({
          giftType,
          packageTier,
          features,
          price: numPrice,
          deliveryTime,
          demoLink,
          status,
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
      await onDeleteDigitalGift(deletingId);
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
            <span className="text-2xl">💻</span>
            <h1 className="text-xl font-extrabold text-stone-900">Digital Website Gifts Catalog</h1>
          </div>
          <p className="text-xs text-stone-500">
            Interactive tier pricing cards (Basic, Standard, Premium) formatted for quick client screenshots
          </p>
        </div>

        <button
          onClick={handleOpenAddModal}
          className="w-full sm:w-auto px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>+ Add Gift Tier</span>
        </button>
      </div>

      {/* Card Grid grouped by Website Gift Type */}
      {Object.keys(groupedGifts).length === 0 ? (
        <EmptyState
          icon={<Laptop className="w-6 h-6" />}
          title="No Digital Gift Packages Found"
          description="Create website gift packages like Birthday, Anniversary, or Proposal websites."
          actionLabel="+ Add Package"
          onAction={handleOpenAddModal}
        />
      ) : (
        <div className="space-y-8">
          {Object.entries(groupedGifts).map(([type, tiers]) => (
            <div key={type} className="space-y-4">
              <div className="flex items-center gap-2 border-b border-stone-200 pb-2">
                <span className="text-lg">✨</span>
                <h2 className="text-base font-extrabold text-stone-900">{type} Packages</h2>
                <span className="text-xs font-bold text-stone-400 bg-stone-100 px-2 py-0.5 rounded-full">
                  {tiers.length} Tiers
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {tiers.map((tier) => {
                  const isPremium = tier.packageTier === 'Premium';
                  const isStandard = tier.packageTier === 'Standard';

                  return (
                    <div
                      key={tier.id}
                      className={`relative bg-white rounded-3xl p-6 border shadow-sm flex flex-col justify-between transition-all duration-200 hover:shadow-md ${
                        isPremium
                          ? 'border-orange-500 ring-2 ring-orange-500/20'
                          : isStandard
                          ? 'border-stone-300'
                          : 'border-stone-200'
                      }`}
                    >
                      {/* Popular / Recommended Badge */}
                      {isPremium && (
                        <div className="absolute -top-3 right-6 bg-orange-500 text-white text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full shadow-sm">
                          Most Popular
                        </div>
                      )}

                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
                              {tier.giftType}
                            </span>
                            <h3 className="text-lg font-black text-stone-900">{tier.packageTier} Tier</h3>
                          </div>
                          <span
                            className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                              tier.status === 'Ready'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {tier.status}
                          </span>
                        </div>

                        <div>
                          <div className="text-2xl font-black text-orange-600 tracking-tight">
                            {formatNPR(tier.price)}
                          </div>
                          <p className="text-xs font-semibold text-stone-500 flex items-center gap-1 mt-0.5">
                            <Clock className="w-3.5 h-3.5 text-stone-400" />
                            <span>Delivery Time: {tier.deliveryTime}</span>
                          </p>
                        </div>

                        {/* Feature List */}
                        <div className="pt-3 border-t border-stone-100 space-y-2">
                          <p className="text-[11px] font-bold uppercase text-stone-400 tracking-wider">Features Included:</p>
                          <ul className="space-y-1.5 text-xs text-stone-700 font-medium">
                            {tier.features.split(',').map((ft, i) => (
                              <li key={i} className="flex items-start gap-2">
                                <CheckCircle2 className="w-3.5 h-3.5 text-orange-500 shrink-0 mt-0.5" />
                                <span>{ft.trim()}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      {/* Footer Link & Actions */}
                      <div className="pt-5 border-t border-stone-100 mt-4 flex items-center justify-between">
                        {tier.demoLink ? (
                          <a
                            href={tier.demoLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-bold text-orange-600 hover:text-orange-700"
                          >
                            <span>Live Demo</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        ) : (
                          <span className="text-xs text-stone-400 italic">No Demo Link</span>
                        )}

                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleOpenEditModal(tier)}
                            className="p-1.5 text-stone-500 hover:text-stone-900 hover:bg-stone-100 rounded-lg transition-colors"
                            title="Edit"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDeletingId(tier.id!)}
                            className="p-1.5 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingRecord ? 'Edit Digital Gift Tier' : 'Add Digital Gift Tier'}
        subtitle="Formatted for pricing table screenshot reference"
        icon={<Laptop className="w-5 h-5 text-orange-600" />}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Website Gift Type *</label>
              <input
                type="text"
                required
                placeholder="e.g. Birthday Website, Proposal Website"
                value={giftType}
                onChange={(e) => setGiftType(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Package Tier *</label>
              <select
                value={packageTier}
                onChange={(e) => setPackageTier(e.target.value as any)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              >
                <option value="Basic">Basic</option>
                <option value="Standard">Standard</option>
                <option value="Premium">Premium</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Price (NPR) *</label>
              <input
                type="number"
                min="1"
                required
                placeholder="e.g. 1899"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Delivery Time *</label>
              <input
                type="text"
                required
                placeholder="e.g. 24 Hours or 2 Days"
                value={deliveryTime}
                onChange={(e) => setDeliveryTime(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Features Included (comma-separated) *</label>
            <textarea
              rows={3}
              required
              placeholder="e.g. 15 photos + video embed, custom song choices, birthday countdown, password protection"
              value={features}
              onChange={(e) => setFeatures(e.target.value)}
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Demo Link URL</label>
              <input
                type="url"
                placeholder="https://coselidurbar.com/demo/birthday"
                value={demoLink}
                onChange={(e) => setDemoLink(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              >
                <option value="Ready">Ready</option>
                <option value="In Progress">In Progress</option>
                <option value="Not Started">Not Started</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs rounded-xl shadow-sm transition-all"
          >
            {isSubmitting ? 'Saving...' : editingRecord ? 'Save Changes' : '+ Add Tier'}
          </button>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deletingId}
        title="Delete Package Tier?"
        message="Are you sure you want to remove this digital gift package tier?"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeletingId(null)}
      />
    </div>
  );
};
