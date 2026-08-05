import React, { useState } from 'react';
import { ContentPlannerRecord, ProductRecord, DigitalGiftRecord } from '../../types';
import { formatDate, getTodayDateString } from '../../utils/formatters';
import { Modal } from '../common/Modal';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { EmptyState } from '../common/EmptyState';
import { 
  FileText, 
  Plus, 
  List, 
  Calendar, 
  CheckSquare, 
  Square, 
  Edit2, 
  Trash2, 
  Video, 
  Image as ImageIcon,
  Share2
} from 'lucide-react';

interface ContentPlannerViewProps {
  contentList: ContentPlannerRecord[];
  productsList: ProductRecord[];
  digitalGiftsList: DigitalGiftRecord[];
  onAddContent: (record: Omit<ContentPlannerRecord, 'id'>) => Promise<void>;
  onUpdateContent: (id: string, record: Partial<ContentPlannerRecord>) => Promise<void>;
  onDeleteContent: (id: string) => Promise<void>;
  searchQuery: string;
}

export const ContentPlannerView: React.FC<ContentPlannerViewProps> = ({
  contentList = [],
  productsList = [],
  digitalGiftsList = [],
  onAddContent,
  onUpdateContent,
  onDeleteContent,
  searchQuery,
}) => {
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<ContentPlannerRecord | null>(null);

  // Form Fields
  const [date, setDate] = useState(getTodayDateString());
  const [contentType, setContentType] = useState<'Reel' | 'Post' | 'Story' | 'Ad'>('Reel');
  const [captionScript, setCaptionScript] = useState('');
  const [hashtags, setHashtags] = useState('#CoseliDurbar #HandmadeNepal #GiftsNepal');
  const [productFeatured, setProductFeatured] = useState('');
  const [imageVideoReady, setImageVideoReady] = useState(false);
  const [scheduled, setScheduled] = useState(false);
  const [posted, setPosted] = useState(false);
  const [engagementNotes, setEngagementNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete State
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const productOptions = [
    ...productsList.map((p) => p.productName),
    ...digitalGiftsList.map((d) => `${d.giftType} (${d.packageTier})`),
  ];

  const filteredList = contentList.filter((item) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.captionScript.toLowerCase().includes(q) ||
      item.contentType.toLowerCase().includes(q) ||
      (item.productFeatured || '').toLowerCase().includes(q)
    );
  });

  const handleOpenAdd = () => {
    setEditingRecord(null);
    setDate(getTodayDateString());
    setContentType('Reel');
    setCaptionScript('Behind the scenes: Making a customized Bodhi leaf silhouette art piece step-by-step ✨ 🇳🇵');
    setHashtags('#CoseliDurbar #HandmadeNepal #GiftsNepal');
    setProductFeatured(productOptions[0] || 'Handmade Bodhi Leaf Art');
    setImageVideoReady(false);
    setScheduled(false);
    setPosted(false);
    setEngagementNotes('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: ContentPlannerRecord) => {
    setEditingRecord(item);
    setDate(item.date || getTodayDateString());
    setContentType(item.contentType);
    setCaptionScript(item.captionScript);
    setHashtags(item.hashtags || '');
    setProductFeatured(item.productFeatured || '');
    setImageVideoReady(item.imageVideoReady || false);
    setScheduled(item.scheduled || false);
    setPosted(item.posted || false);
    setEngagementNotes(item.engagementNotes || '');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!captionScript) return;

    setIsSubmitting(true);
    try {
      if (editingRecord?.id) {
        await onUpdateContent(editingRecord.id, {
          date,
          contentType,
          captionScript,
          hashtags,
          productFeatured,
          imageVideoReady,
          scheduled,
          posted,
          engagementNotes,
        });
      } else {
        await onAddContent({
          date,
          contentType,
          captionScript,
          hashtags,
          productFeatured,
          imageVideoReady,
          scheduled,
          posted,
          engagementNotes,
        });
      }
      setIsModalOpen(false);
    } catch (e) {
      console.error(e);
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleCheck = async (item: ContentPlannerRecord, field: 'imageVideoReady' | 'scheduled' | 'posted') => {
    if (!item.id) return;
    await onUpdateContent(item.id, { [field]: !item[field] });
  };

  const handleDeleteConfirm = async () => {
    if (!deletingId) return;
    try {
      await onDeleteContent(deletingId);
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
            <span className="text-2xl">📝</span>
            <h1 className="text-xl font-extrabold text-stone-900">Content Planner</h1>
          </div>
          <p className="text-xs text-stone-500">
            Schedule Reels, TikToks, and Instagram posts showcasing Coseli Durbar products
          </p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="inline-flex p-1 bg-white border border-stone-200 rounded-xl text-xs font-bold text-stone-700">
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1 ${
                viewMode === 'list' ? 'bg-stone-900 text-white shadow-xs' : 'text-stone-500 hover:text-stone-900'
              }`}
            >
              <List className="w-4 h-4" />
              <span>List</span>
            </button>
            <button
              onClick={() => setViewMode('calendar')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1 ${
                viewMode === 'calendar' ? 'bg-stone-900 text-white shadow-xs' : 'text-stone-500 hover:text-stone-900'
              }`}
            >
              <Calendar className="w-4 h-4" />
              <span>Grid</span>
            </button>
          </div>

          <button
            onClick={handleOpenAdd}
            className="flex-1 sm:flex-none px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>+ New Content</span>
          </button>
        </div>
      </div>

      {/* List View */}
      {viewMode === 'list' && (
        filteredList.length === 0 ? (
          <EmptyState
            icon={<FileText className="w-6 h-6" />}
            title="No Content Scheduled"
            description="Plan social media reels, captions, and hashtag strategies."
            actionLabel="+ New Content"
            onAction={handleOpenAdd}
          />
        ) : (
          <div className="space-y-3">
            {filteredList.map((cnt) => (
              <div
                key={cnt.id}
                className="p-5 bg-white rounded-3xl border border-stone-200 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4 hover:border-orange-300 transition-all"
              >
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                        cnt.contentType === 'Reel'
                          ? 'bg-rose-100 text-rose-800'
                          : cnt.contentType === 'Ad'
                          ? 'bg-orange-100 text-orange-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}
                    >
                      {cnt.contentType}
                    </span>
                    <span className="text-xs font-bold text-stone-500">{formatDate(cnt.date)}</span>
                    {cnt.productFeatured && (
                      <span className="text-xs text-stone-400 font-medium truncate max-w-xs">
                        • {cnt.productFeatured}
                      </span>
                    )}
                  </div>

                  <p className="text-xs font-semibold text-stone-900 leading-relaxed max-w-2xl">
                    "{cnt.captionScript}"
                  </p>

                  {cnt.hashtags && <p className="text-[11px] font-mono text-stone-400">{cnt.hashtags}</p>}
                </div>

                {/* Status Toggles & Actions */}
                <div className="flex flex-wrap items-center gap-3 shrink-0 self-start md:self-center">
                  <div className="flex items-center gap-2 bg-stone-50 p-2 rounded-2xl border border-stone-100 text-xs font-bold text-stone-700">
                    <button
                      onClick={() => toggleCheck(cnt, 'imageVideoReady')}
                      className={`flex items-center gap-1.5 px-2 py-1 rounded-xl transition-all ${
                        cnt.imageVideoReady ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-200 text-stone-500'
                      }`}
                    >
                      {cnt.imageVideoReady ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
                      <span>Media Ready</span>
                    </button>

                    <button
                      onClick={() => toggleCheck(cnt, 'scheduled')}
                      className={`flex items-center gap-1.5 px-2 py-1 rounded-xl transition-all ${
                        cnt.scheduled ? 'bg-amber-100 text-amber-800' : 'bg-stone-200 text-stone-500'
                      }`}
                    >
                      {cnt.scheduled ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
                      <span>Scheduled</span>
                    </button>

                    <button
                      onClick={() => toggleCheck(cnt, 'posted')}
                      className={`flex items-center gap-1.5 px-2 py-1 rounded-xl transition-all ${
                        cnt.posted ? 'bg-orange-500 text-white' : 'bg-stone-200 text-stone-500'
                      }`}
                    >
                      {cnt.posted ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
                      <span>Posted</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEdit(cnt)}
                      className="p-2 text-stone-500 hover:text-stone-900 hover:bg-stone-100 rounded-xl"
                      title="Edit"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeletingId(cnt.id!)}
                      className="p-2 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-xl"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* Calendar Grid View */}
      {viewMode === 'calendar' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredList.map((cnt) => (
            <div key={cnt.id} className="p-4 bg-white rounded-3xl border border-stone-200 shadow-xs space-y-2 flex flex-col justify-between">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase text-orange-600">{cnt.contentType}</span>
                  <span className="text-[11px] font-bold text-stone-400">{formatDate(cnt.date)}</span>
                </div>
                <p className="text-xs font-semibold text-stone-900 line-clamp-3">"{cnt.captionScript}"</p>
              </div>

              <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-[10px]">
                <span className={`font-bold ${cnt.posted ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {cnt.posted ? '✓ Posted' : cnt.scheduled ? 'Scheduled' : 'Draft'}
                </span>
                <button
                  onClick={() => handleOpenEdit(cnt)}
                  className="font-bold text-stone-600 hover:text-stone-900"
                >
                  Edit
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingRecord ? 'Edit Social Content' : 'Plan New Content'}
        subtitle="Social media reels, caption script, and posting pipeline"
        icon={<FileText className="w-5 h-5 text-orange-600" />}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Target Date *</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Content Type *</label>
              <select
                value={contentType}
                onChange={(e) => setContentType(e.target.value as any)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              >
                <option value="Reel">Reel / TikTok Video</option>
                <option value="Post">Instagram Photo Post</option>
                <option value="Story">Story Update</option>
                <option value="Ad">Paid Promotion Ad</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Caption / Script Text *</label>
            <textarea
              rows={3}
              required
              placeholder="e.g. Behind the scenes making a customized Bodhi leaf silhouette art piece..."
              value={captionScript}
              onChange={(e) => setCaptionScript(e.target.value)}
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:outline-none focus:border-orange-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Hashtags</label>
              <input
                type="text"
                value={hashtags}
                onChange={(e) => setHashtags(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Product Featured</label>
              <select
                value={productFeatured}
                onChange={(e) => setProductFeatured(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-none focus:border-orange-500"
              >
                <option value="">(None / General Brand)</option>
                {productOptions.map((opt, idx) => (
                  <option key={idx} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Progress Checkboxes */}
          <div className="p-3 bg-stone-100 rounded-2xl space-y-2 text-xs font-bold text-stone-700">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={imageVideoReady}
                onChange={(e) => setImageVideoReady(e.target.checked)}
                className="w-4 h-4 text-orange-500 rounded focus:ring-orange-500"
              />
              <span>Image / Video Media File Ready</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={scheduled}
                onChange={(e) => setScheduled(e.target.checked)}
                className="w-4 h-4 text-orange-500 rounded focus:ring-orange-500"
              />
              <span>Scheduled in Meta Business Suite / TikTok</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={posted}
                onChange={(e) => setPosted(e.target.checked)}
                className="w-4 h-4 text-orange-500 rounded focus:ring-orange-500"
              />
              <span>Posted Live</span>
            </label>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Engagement Notes</label>
            <textarea
              rows={2}
              placeholder="e.g. Best time to post: 7:30 PM Nepal time. 1.2k views in 2 hours."
              value={engagementNotes}
              onChange={(e) => setEngagementNotes(e.target.value)}
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-none focus:border-orange-500"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs rounded-xl shadow-sm transition-all"
          >
            {isSubmitting ? 'Saving...' : editingRecord ? 'Save Changes' : '+ Schedule Content'}
          </button>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deletingId}
        title="Delete Content Plan?"
        message="Are you sure you want to delete this scheduled post script?"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeletingId(null)}
      />
    </div>
  );
};
