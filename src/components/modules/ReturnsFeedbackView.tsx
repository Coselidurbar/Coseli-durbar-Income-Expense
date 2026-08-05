import React, { useState } from 'react';
import { CustomerFeedbackRecord } from '../../types';
import { formatNPR, formatDate, getTodayDateString } from '../../utils/formatters';
import { Modal } from '../common/Modal';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { EmptyState } from '../common/EmptyState';
import { MessageSquare, Plus, Star, Edit2, Trash2, HeartHandshake, AlertCircle } from 'lucide-react';

interface ReturnsFeedbackViewProps {
  feedbackList: CustomerFeedbackRecord[];
  onAddFeedback: (record: Omit<CustomerFeedbackRecord, 'id'>) => Promise<void>;
  onUpdateFeedback: (id: string, record: Partial<CustomerFeedbackRecord>) => Promise<void>;
  onDeleteFeedback: (id: string) => Promise<void>;
  searchQuery: string;
}

export const ReturnsFeedbackView: React.FC<ReturnsFeedbackViewProps> = ({
  feedbackList = [],
  onAddFeedback,
  onUpdateFeedback,
  onDeleteFeedback,
  searchQuery,
}) => {
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<CustomerFeedbackRecord | null>(null);

  // Form Fields
  const [date, setDate] = useState(getTodayDateString());
  const [customerName, setCustomerName] = useState('');
  const [orderNumber, setOrderNumber] = useState('');
  const [type, setType] = useState<'Return Request' | 'Customer Review' | 'Replacement'>('Customer Review');
  const [rating, setRating] = useState('5');
  const [comment, setComment] = useState('');
  const [refundAmount, setRefundAmount] = useState('0');
  const [actionTaken, setActionTaken] = useState('');
  const [status, setStatus] = useState<'Open' | 'In Progress' | 'Resolved'>('Resolved');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete State
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filteredList = feedbackList.filter((item) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.customerName.toLowerCase().includes(q) ||
      (item.orderNumber || '').toLowerCase().includes(q) ||
      item.comment.toLowerCase().includes(q)
    );
  });

  // Calculate Avg Rating
  const totalReviews = feedbackList.filter((f) => f.rating).length;
  const avgRating =
    totalReviews > 0
      ? (feedbackList.reduce((acc, curr) => acc + (curr.rating || 5), 0) / totalReviews).toFixed(1)
      : '5.0';

  const handleOpenAdd = () => {
    setEditingRecord(null);
    setDate(getTodayDateString());
    setCustomerName('');
    setOrderNumber('CD-1002');
    setType('Customer Review');
    setRating('5');
    setComment('The leaf art frame arrived perfectly packaged and made my boyfriend cry happy tears!');
    setRefundAmount('0');
    setActionTaken('Shared review screenshot on IG story with client tag');
    setStatus('Resolved');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: CustomerFeedbackRecord) => {
    setEditingRecord(item);
    setDate(item.date || getTodayDateString());
    setCustomerName(item.customerName);
    setOrderNumber(item.orderNumber || '');
    setType(item.type);
    setRating(item.rating?.toString() || '5');
    setComment(item.comment);
    setRefundAmount(item.refundAmount?.toString() || '0');
    setActionTaken(item.actionTaken || '');
    setStatus(item.status);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName || !comment) return;

    setIsSubmitting(true);
    try {
      const numRate = parseInt(rating) || 5;
      const numRefund = parseFloat(refundAmount) || 0;

      if (editingRecord?.id) {
        await onUpdateFeedback(editingRecord.id, {
          date,
          customerName,
          orderNumber,
          type,
          rating: numRate,
          comment,
          refundAmount: numRefund,
          actionTaken,
          status,
        });
      } else {
        await onAddFeedback({
          date,
          customerName,
          orderNumber,
          type,
          rating: numRate,
          comment,
          refundAmount: numRefund,
          actionTaken,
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
      await onDeleteFeedback(deletingId);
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
            <span className="text-2xl">💬</span>
            <h1 className="text-xl font-extrabold text-stone-900">Returns & Customer Feedback</h1>
          </div>
          <p className="text-xs text-stone-500">
            Track customer satisfaction, Instagram feedback reviews, replacements, and refunds
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="w-full sm:w-auto px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>+ Add Feedback / Return</span>
        </button>
      </div>

      {/* Rating Summary Card */}
      <div className="p-5 bg-white rounded-3xl border border-stone-200 shadow-xs flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-amber-100 rounded-2xl text-amber-700">
            <Star className="w-6 h-6 fill-amber-400 text-amber-500" />
          </div>
          <div>
            <span className="text-xs font-bold text-stone-400 uppercase tracking-wider">Average Customer Rating</span>
            <h3 className="text-2xl font-black text-stone-900">{avgRating} / 5.0 Stars</h3>
          </div>
        </div>

        <span className="text-xs font-bold text-stone-500 bg-stone-100 px-3 py-1.5 rounded-xl">
          {feedbackList.length} Entries Logged
        </span>
      </div>

      {/* Cards Grid */}
      {filteredList.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="w-6 h-6" />}
          title="No Feedback Logged"
          description="Record client praise, Instagram reviews, or damage replacement requests."
          actionLabel="+ Log Feedback"
          onAction={handleOpenAdd}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredList.map((fb) => (
            <div
              key={fb.id}
              className="p-5 bg-white rounded-3xl border border-stone-200 shadow-xs space-y-3 flex flex-col justify-between hover:border-orange-300 transition-all"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                        fb.type === 'Customer Review'
                          ? 'bg-emerald-100 text-emerald-800'
                          : fb.type === 'Replacement'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {fb.type}
                    </span>
                    {fb.orderNumber && <span className="text-xs font-mono font-bold text-stone-400">{fb.orderNumber}</span>}
                  </div>

                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      fb.status === 'Resolved'
                        ? 'bg-stone-100 text-stone-700'
                        : 'bg-orange-100 text-orange-800'
                    }`}
                  >
                    {fb.status}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <h3 className="font-extrabold text-stone-900 text-base">{fb.customerName}</h3>
                  <div className="flex items-center gap-0.5 text-amber-500">
                    {Array.from({ length: fb.rating || 5 }).map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                    ))}
                  </div>
                </div>

                <p className="text-xs text-stone-700 italic bg-stone-50 p-3 rounded-2xl border border-stone-100 leading-relaxed">
                  "{fb.comment}"
                </p>

                {fb.refundAmount && fb.refundAmount > 0 ? (
                  <p className="text-xs font-bold text-red-600">Refund Amount: {formatNPR(fb.refundAmount)}</p>
                ) : null}

                {fb.actionTaken && (
                  <p className="text-xs text-stone-500">
                    <b>Action Taken:</b> {fb.actionTaken}
                  </p>
                )}
              </div>

              {/* Actions */}
              <div className="pt-3 border-t border-stone-100 flex items-center justify-between text-xs text-stone-400">
                <span>{formatDate(fb.date)}</span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleOpenEdit(fb)}
                    className="p-1.5 text-stone-500 hover:text-stone-900 hover:bg-stone-100 rounded-lg"
                    title="Edit"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setDeletingId(fb.id!)}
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
        title={editingRecord ? 'Edit Feedback Entry' : 'Add Customer Feedback / Return'}
        subtitle="Log client testimonials, rating stars, or replacements"
        icon={<MessageSquare className="w-5 h-5 text-orange-600" />}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Customer Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Anusha Gurung"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Order #</label>
              <input
                type="text"
                placeholder="e.g. CD-1002"
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Type *</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as any)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              >
                <option value="Customer Review">Customer Review / Testimonial</option>
                <option value="Replacement">Replacement Item Sent</option>
                <option value="Return Request">Return & Refund Request</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Rating</label>
              <select
                value={rating}
                onChange={(e) => setRating(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              >
                <option value="5">5 Stars (Excellent)</option>
                <option value="4">4 Stars (Good)</option>
                <option value="3">3 Stars (Average)</option>
                <option value="2">2 Stars (Dissatisfied)</option>
                <option value="1">1 Star (Poor)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Feedback Comment / Details *</label>
            <textarea
              rows={3}
              required
              placeholder="e.g. Frame arrived safely and made boyfriend happy!"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:outline-none focus:border-orange-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Refund Amount (NPR)</label>
              <input
                type="number"
                min="0"
                value={refundAmount}
                onChange={(e) => setRefundAmount(e.target.value)}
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
                <option value="Resolved">Resolved</option>
                <option value="In Progress">In Progress</option>
                <option value="Open">Open</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Action Taken</label>
            <textarea
              rows={2}
              placeholder="e.g. Sent replacement frame via courier / shared IG review..."
              value={actionTaken}
              onChange={(e) => setActionTaken(e.target.value)}
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-none focus:border-orange-500"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs rounded-xl shadow-sm transition-all"
          >
            {isSubmitting ? 'Saving...' : editingRecord ? 'Save Changes' : '+ Save Entry'}
          </button>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deletingId}
        title="Delete Record?"
        message="Are you sure you want to delete this feedback entry?"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeletingId(null)}
      />
    </div>
  );
};
