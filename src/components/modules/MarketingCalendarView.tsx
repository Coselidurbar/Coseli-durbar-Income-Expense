import React, { useState } from 'react';
import { MarketingOccasionRecord } from '../../types';
import { Modal } from '../common/Modal';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { EmptyState } from '../common/EmptyState';
import { Calendar, Plus, Edit2, Trash2, Sparkles, CheckCircle2 } from 'lucide-react';

interface MarketingCalendarViewProps {
  marketingList: MarketingOccasionRecord[];
  onAddMarketing: (record: Omit<MarketingOccasionRecord, 'id'>) => Promise<void>;
  onUpdateMarketing: (id: string, record: Partial<MarketingOccasionRecord>) => Promise<void>;
  onDeleteMarketing: (id: string) => Promise<void>;
  searchQuery: string;
}

export const MarketingCalendarView: React.FC<MarketingCalendarViewProps> = ({
  marketingList = [],
  onAddMarketing,
  onUpdateMarketing,
  onDeleteMarketing,
  searchQuery,
}) => {
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<MarketingOccasionRecord | null>(null);

  // Form Fields
  const [occasion, setOccasion] = useState('');
  const [dateNepal, setDateNepal] = useState('');
  const [giftIdeasToPromote, setGiftIdeasToPromote] = useState('');
  const [status, setStatus] = useState<'Not Started' | 'Planning' | 'Live' | 'Done'>('Planning');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete State
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filteredList = marketingList.filter((item) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.occasion.toLowerCase().includes(q) ||
      item.dateNepal.toLowerCase().includes(q) ||
      (item.giftIdeasToPromote || '').toLowerCase().includes(q)
    );
  });

  const handleOpenAdd = () => {
    setEditingRecord(null);
    setOccasion('');
    setDateNepal('Aug 28 (Bhadra)');
    setGiftIdeasToPromote('Handmade Bodhi Leaf Art, Custom Lockets');
    setStatus('Planning');
    setNotes('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: MarketingOccasionRecord) => {
    setEditingRecord(item);
    setOccasion(item.occasion);
    setDateNepal(item.dateNepal);
    setGiftIdeasToPromote(item.giftIdeasToPromote || '');
    setStatus(item.status);
    setNotes(item.notes || '');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!occasion || !dateNepal) return;

    setIsSubmitting(true);
    try {
      if (editingRecord?.id) {
        await onUpdateMarketing(editingRecord.id, {
          occasion,
          dateNepal,
          giftIdeasToPromote,
          status,
          notes,
        });
      } else {
        await onAddMarketing({
          occasion,
          dateNepal,
          giftIdeasToPromote,
          status,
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
      await onDeleteMarketing(deletingId);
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
            <span className="text-2xl">📅</span>
            <h1 className="text-xl font-extrabold text-stone-900">Marketing & Festival Calendar</h1>
          </div>
          <p className="text-xs text-stone-500">
            Plan gift promotion campaigns around Nepal festival dates (Dashain, Tihar, Teej, Father's Day, etc.)
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="w-full sm:w-auto px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>+ Add Occasion</span>
        </button>
      </div>

      {/* Occasion Cards */}
      {filteredList.length === 0 ? (
        <EmptyState
          icon={<Calendar className="w-6 h-6" />}
          title="No Marketing Occasions Logged"
          description="Add upcoming festivals or promotional events to prepare campaign materials."
          actionLabel="+ Add Occasion"
          onAction={handleOpenAdd}
        />
      ) : (
        <div className="space-y-3">
          {filteredList.map((mkt, idx) => {
            const isFirstUpcoming = idx === 0 && mkt.status !== 'Done';

            return (
              <div
                key={mkt.id}
                className={`p-5 rounded-3xl border transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${
                  isFirstUpcoming
                    ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white border-orange-600 shadow-md shadow-orange-500/20'
                    : 'bg-white text-stone-900 border-stone-200 shadow-xs'
                }`}
              >
                <div className="space-y-1.5 max-w-2xl">
                  <div className="flex items-center gap-2">
                    {isFirstUpcoming && (
                      <span className="text-[10px] bg-white text-orange-600 font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full">
                        🔥 Next Upcoming Campaign
                      </span>
                    )}
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                        isFirstUpcoming
                          ? 'bg-orange-600 text-white'
                          : mkt.status === 'Live'
                          ? 'bg-emerald-100 text-emerald-800'
                          : mkt.status === 'Planning'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-stone-100 text-stone-700'
                      }`}
                    >
                      {mkt.status}
                    </span>
                  </div>

                  <h3 className={`text-base font-black ${isFirstUpcoming ? 'text-white' : 'text-stone-900'}`}>
                    {mkt.occasion}
                  </h3>

                  <p className={`text-xs ${isFirstUpcoming ? 'text-orange-100' : 'text-stone-600'}`}>
                    <b>Promote:</b> {mkt.giftIdeasToPromote || 'All Gift Packages'}
                  </p>

                  {mkt.notes && (
                    <p className={`text-xs italic ${isFirstUpcoming ? 'text-orange-100' : 'text-stone-400'}`}>
                      Note: {mkt.notes}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-3 shrink-0 self-end md:self-center">
                  <div className="text-right">
                    <p className={`text-xs uppercase font-bold ${isFirstUpcoming ? 'text-orange-100' : 'text-stone-400'}`}>
                      Nepal Date
                    </p>
                    <p className={`text-sm font-black ${isFirstUpcoming ? 'text-white' : 'text-orange-600'}`}>
                      {mkt.dateNepal}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 pl-2 border-l border-stone-200/40">
                    <button
                      onClick={() => handleOpenEdit(mkt)}
                      className={`p-2 rounded-xl transition-colors ${
                        isFirstUpcoming ? 'text-white hover:bg-orange-600' : 'text-stone-500 hover:bg-stone-100'
                      }`}
                      title="Edit"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeletingId(mkt.id!)}
                      className={`p-2 rounded-xl transition-colors ${
                        isFirstUpcoming ? 'text-orange-200 hover:bg-orange-600' : 'text-stone-400 hover:bg-red-50 hover:text-red-600'
                      }`}
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingRecord ? 'Edit Festival Campaign' : 'Add Marketing Occasion'}
        subtitle="Free text Nepal festival dates accommodate lunar shifting"
        icon={<Calendar className="w-5 h-5 text-orange-600" />}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Occasion / Festival Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Teej Festival / Dashain / Father's Day"
              value={occasion}
              onChange={(e) => setOccasion(e.target.value)}
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Nepal Date (Free Text) *</label>
              <input
                type="text"
                required
                placeholder="e.g. Aug 28 (Bhadra)"
                value={dateNepal}
                onChange={(e) => setDateNepal(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Campaign Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              >
                <option value="Not Started">Not Started</option>
                <option value="Planning">Planning</option>
                <option value="Live">Live Campaign</option>
                <option value="Done">Done</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Gift Packages to Promote</label>
            <input
              type="text"
              placeholder="e.g. Handmade Bodhi Leaf Art, Proposal Website"
              value={giftIdeasToPromote}
              onChange={(e) => setGiftIdeasToPromote(e.target.value)}
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Campaign Notes & Strategy</label>
            <textarea
              rows={2}
              placeholder="e.g. Launch promo code TEEJ10, post reels 7 days in advance..."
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
            {isSubmitting ? 'Saving...' : editingRecord ? 'Save Changes' : '+ Add Occasion'}
          </button>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deletingId}
        title="Delete Occasion?"
        message="Are you sure you want to delete this festival campaign from the marketing calendar?"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeletingId(null)}
      />
    </div>
  );
};
