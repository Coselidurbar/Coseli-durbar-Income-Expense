import React, { useState } from 'react';
import { GiftIdeaRecord, ProductRecord } from '../../types';
import { formatNPR, calculateProfitMargin } from '../../utils/formatters';
import { Modal } from '../common/Modal';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { EmptyState } from '../common/EmptyState';
import { Lightbulb, Plus, Rocket, Edit2, Trash2, Tag, Percent } from 'lucide-react';

interface GiftIdeasViewProps {
  giftIdeas: GiftIdeaRecord[];
  onAddGiftIdea: (record: Omit<GiftIdeaRecord, 'id'>) => Promise<void>;
  onUpdateGiftIdea: (id: string, record: Partial<GiftIdeaRecord>) => Promise<void>;
  onDeleteGiftIdea: (id: string) => Promise<void>;
  onPromoteToProduct: (product: Omit<ProductRecord, 'id'>) => Promise<void>;
  searchQuery: string;
}

export const GiftIdeasView: React.FC<GiftIdeasViewProps> = ({
  giftIdeas = [],
  onAddGiftIdea,
  onUpdateGiftIdea,
  onDeleteGiftIdea,
  onPromoteToProduct,
  searchQuery,
}) => {
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<GiftIdeaRecord | null>(null);

  // Form Fields
  const [name, setName] = useState('');
  const [category, setCategory] = useState<'Tangible' | 'Digital'>('Tangible');
  const [targetOccasion, setTargetOccasion] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [estimatedCost, setEstimatedCost] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [status, setStatus] = useState<'Idea' | 'Testing' | 'Launched' | 'Rejected'>('Idea');
  const [priority, setPriority] = useState<'High' | 'Medium' | 'Low'>('High');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete State
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filteredIdeas = giftIdeas.filter((item) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.name.toLowerCase().includes(q) ||
      (item.targetOccasion || '').toLowerCase().includes(q) ||
      (item.notes || '').toLowerCase().includes(q)
    );
  });

  const handleOpenQuickAdd = () => {
    setEditingRecord(null);
    setName('');
    setCategory('Tangible');
    setTargetOccasion('');
    setTargetAudience('');
    setEstimatedCost('');
    setSellingPrice('');
    setStatus('Idea');
    setPriority('High');
    setNotes('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: GiftIdeaRecord) => {
    setEditingRecord(item);
    setName(item.name);
    setCategory(item.category);
    setTargetOccasion(item.targetOccasion || '');
    setTargetAudience(item.targetAudience || '');
    setEstimatedCost(item.estimatedCost?.toString() || '');
    setSellingPrice(item.sellingPrice?.toString() || '');
    setStatus(item.status);
    setPriority(item.priority);
    setNotes(item.notes || '');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name) return;

    setIsSubmitting(true);
    try {
      const numCost = parseFloat(estimatedCost) || 0;
      const numSell = parseFloat(sellingPrice) || 0;

      if (editingRecord?.id) {
        await onUpdateGiftIdea(editingRecord.id, {
          name,
          category,
          targetOccasion,
          targetAudience,
          estimatedCost: numCost,
          sellingPrice: numSell,
          status,
          priority,
          notes,
        });
      } else {
        await onAddGiftIdea({
          name,
          category,
          targetOccasion,
          targetAudience,
          estimatedCost: numCost,
          sellingPrice: numSell,
          status,
          priority,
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

  const handlePromote = async (idea: GiftIdeaRecord) => {
    try {
      await onPromoteToProduct({
        productName: idea.name,
        category: idea.category === 'Tangible' ? 'Leaf Art' : 'Digital Gifts',
        materialCost: idea.estimatedCost || 200,
        sellingPrice: idea.sellingPrice || 1000,
        notes: `Promoted from Gift Idea Bank. Target occasion: ${idea.targetOccasion || 'General'}`,
      });

      // Update status to Launched
      if (idea.id) {
        await onUpdateGiftIdea(idea.id, { status: 'Launched' });
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingId) return;
    try {
      await onDeleteGiftIdea(deletingId);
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
            <span className="text-2xl">💡</span>
            <h1 className="text-xl font-extrabold text-stone-900">Gift Ideas Bank</h1>
          </div>
          <p className="text-xs text-stone-500">
            Brainstorm product concepts & click "Promote to Product" when ready to launch
          </p>
        </div>

        <button
          onClick={handleOpenQuickAdd}
          className="w-full sm:w-auto px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>+ Quick Add Idea</span>
        </button>
      </div>

      {/* Ideas Card Grid */}
      {filteredIdeas.length === 0 ? (
        <EmptyState
          icon={<Lightbulb className="w-6 h-6" />}
          title="Gift Idea Bank is Empty"
          description="Log new product ideas or seasonal gift concepts."
          actionLabel="+ Add Idea"
          onAction={handleOpenQuickAdd}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredIdeas.map((idea) => {
            const margin = calculateProfitMargin(idea.sellingPrice || 0, idea.estimatedCost || 0);

            return (
              <div
                key={idea.id}
                className="p-5 bg-white rounded-3xl border border-stone-200 shadow-xs flex flex-col justify-between space-y-4 hover:border-orange-300 transition-all"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                        idea.category === 'Digital'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-orange-100 text-orange-800'
                      }`}
                    >
                      {idea.category}
                    </span>

                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        idea.priority === 'High'
                          ? 'bg-red-100 text-red-800'
                          : idea.priority === 'Medium'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-stone-100 text-stone-600'
                      }`}
                    >
                      {idea.priority} Priority
                    </span>
                  </div>

                  <h3 className="font-extrabold text-stone-900 text-base">{idea.name}</h3>

                  <div className="text-xs text-stone-600 space-y-1 pt-1">
                    {idea.targetOccasion && <p><b>Occasion:</b> {idea.targetOccasion}</p>}
                    {idea.targetAudience && <p><b>Audience:</b> {idea.targetAudience}</p>}
                  </div>

                  {idea.sellingPrice && idea.sellingPrice > 0 ? (
                    <div className="flex items-center gap-3 pt-2 text-xs font-semibold">
                      <span className="text-stone-900">Cost: {formatNPR(idea.estimatedCost)}</span>
                      <span className="text-orange-600">Sell: {formatNPR(idea.sellingPrice)}</span>
                      <span className="text-emerald-600 italic">({margin.toFixed(0)}% margin)</span>
                    </div>
                  ) : null}

                  {idea.notes && <p className="text-xs text-stone-500 italic bg-stone-50 p-2 rounded-xl">{idea.notes}</p>}
                </div>

                {/* Footer Buttons */}
                <div className="pt-3 border-t border-stone-100 flex items-center justify-between">
                  <span
                    className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                      idea.status === 'Launched'
                        ? 'bg-emerald-100 text-emerald-800'
                        : idea.status === 'Testing'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-stone-100 text-stone-700'
                    }`}
                  >
                    {idea.status}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {idea.status !== 'Launched' && (
                      <button
                        onClick={() => handlePromote(idea)}
                        className="px-2.5 py-1 bg-orange-500 hover:bg-orange-600 text-white font-bold text-[11px] rounded-xl transition-all shadow-xs flex items-center gap-1"
                        title="Copy into Products catalog"
                      >
                        <Rocket className="w-3 h-3" />
                        <span>Promote</span>
                      </button>
                    )}

                    <button
                      onClick={() => handleOpenEdit(idea)}
                      className="p-1.5 text-stone-500 hover:text-stone-900 bg-stone-100 rounded-lg"
                      title="Edit"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => setDeletingId(idea.id!)}
                      className="p-1.5 text-stone-400 hover:text-red-600 bg-red-50 rounded-lg"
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
      )}

      {/* Quick Add / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingRecord ? 'Edit Gift Idea' : 'Quick Add Gift Idea'}
        subtitle="Only idea name is required — other details are optional"
        icon={<Lightbulb className="w-5 h-5 text-orange-600" />}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Gift Idea Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Scannable Spotify Wooden Leaf Plaque"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              >
                <option value="Tangible">Tangible Physical Product</option>
                <option value="Digital">Digital Website Gift</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as any)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Target Occasion</label>
              <input
                type="text"
                placeholder="e.g. Valentine / Teej"
                value={targetOccasion}
                onChange={(e) => setTargetOccasion(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Target Audience</label>
              <input
                type="text"
                placeholder="e.g. Couples, Sisters"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Estimated Cost (NPR)</label>
              <input
                type="number"
                placeholder="e.g. 250"
                value={estimatedCost}
                onChange={(e) => setEstimatedCost(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Estimated Selling Price (NPR)</label>
              <input
                type="number"
                placeholder="e.g. 950"
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Notes & Concept</label>
            <textarea
              rows={2}
              placeholder="Describe materials, design ideas, or reference links..."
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
            {isSubmitting ? 'Saving...' : editingRecord ? 'Save Changes' : '+ Add Idea'}
          </button>
        </form>
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        isOpen={!!deletingId}
        title="Delete Gift Idea?"
        message="Are you sure you want to delete this idea from the bank?"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeletingId(null)}
      />
    </div>
  );
};
