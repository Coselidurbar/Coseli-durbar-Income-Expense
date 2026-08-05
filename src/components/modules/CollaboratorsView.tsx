import React, { useState } from 'react';
import { CollaboratorRecord } from '../../types';
import { Modal } from '../common/Modal';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { EmptyState } from '../common/EmptyState';
import { Users, Plus, Edit2, Trash2, Phone, Mail, ChevronDown, ChevronUp } from 'lucide-react';

interface CollaboratorsViewProps {
  collaborators: CollaboratorRecord[];
  onAddCollaborator: (record: Omit<CollaboratorRecord, 'id'>) => Promise<void>;
  onUpdateCollaborator: (id: string, record: Partial<CollaboratorRecord>) => Promise<void>;
  onDeleteCollaborator: (id: string) => Promise<void>;
  searchQuery: string;
}

export const CollaboratorsView: React.FC<CollaboratorsViewProps> = ({
  collaborators = [],
  onAddCollaborator,
  onUpdateCollaborator,
  onDeleteCollaborator,
  searchQuery,
}) => {
  const [expandedIds, setExpandedIds] = useState<{ [id: string]: boolean }>({});

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<CollaboratorRecord | null>(null);

  // Form Fields
  const [name, setName] = useState('');
  const [type, setType] = useState<'Influencer' | 'Partner' | 'Vendor' | 'Other'>('Influencer');
  const [contactInfo, setContactInfo] = useState('');
  const [niche, setNiche] = useState('');
  const [collabIdea, setCollabIdea] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete State
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filteredList = collaborators.filter((item) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.name.toLowerCase().includes(q) ||
      item.type.toLowerCase().includes(q) ||
      item.contactInfo.toLowerCase().includes(q) ||
      (item.niche || '').toLowerCase().includes(q)
    );
  });

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleOpenAdd = () => {
    setEditingRecord(null);
    setName('');
    setType('Influencer');
    setContactInfo('');
    setNiche('Lifestyle & Gifting');
    setCollabIdea('');
    setNotes('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: CollaboratorRecord) => {
    setEditingRecord(item);
    setName(item.name);
    setType(item.type);
    setContactInfo(item.contactInfo);
    setNiche(item.niche || '');
    setCollabIdea(item.collabIdea || '');
    setNotes(item.notes || '');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !contactInfo) return;

    setIsSubmitting(true);
    try {
      if (editingRecord?.id) {
        await onUpdateCollaborator(editingRecord.id, {
          name,
          type,
          contactInfo,
          niche,
          collabIdea,
          notes,
        });
      } else {
        await onAddCollaborator({
          name,
          type,
          contactInfo,
          niche,
          collabIdea,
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
      await onDeleteCollaborator(deletingId);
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
            <span className="text-2xl">🤝</span>
            <h1 className="text-xl font-extrabold text-stone-900">Collaborators</h1>
          </div>
          <p className="text-xs text-stone-500">
            Directory of influencers, brand partners, delivery vendors, and creators
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="w-full sm:w-auto px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>+ Add Collaborator</span>
        </button>
      </div>

      {/* Contact Cards Grid */}
      {filteredList.length === 0 ? (
        <EmptyState
          icon={<Users className="w-6 h-6" />}
          title="No Collaborators Saved"
          description="Track social media influencers, partners, or logistics delivery contacts."
          actionLabel="+ Add Contact"
          onAction={handleOpenAdd}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredList.map((col) => {
            const isExpanded = expandedIds[col.id!] ?? true;

            return (
              <div
                key={col.id}
                className="p-5 bg-white rounded-3xl border border-stone-200 shadow-xs space-y-3 flex flex-col justify-between hover:border-orange-300 transition-all"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                        col.type === 'Influencer'
                          ? 'bg-purple-100 text-purple-800'
                          : col.type === 'Partner'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-orange-100 text-orange-800'
                      }`}
                    >
                      {col.type}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleOpenEdit(col)}
                        className="p-1.5 text-stone-500 hover:text-stone-900 hover:bg-stone-100 rounded-lg"
                        title="Edit"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setDeletingId(col.id!)}
                        className="p-1.5 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-extrabold text-stone-900 text-base">{col.name}</h3>
                    {col.niche && <p className="text-xs text-orange-600 font-bold">{col.niche}</p>}
                  </div>

                  <div className="p-3 bg-stone-50 rounded-2xl border border-stone-100 text-xs font-semibold text-stone-700">
                    <p className="font-mono text-stone-900">{col.contactInfo}</p>
                  </div>

                  {isExpanded && (
                    <div className="space-y-2 text-xs text-stone-600 pt-1 border-t border-stone-100">
                      {col.collabIdea && (
                        <p>
                          <b>Collab Concept:</b> {col.collabIdea}
                        </p>
                      )}
                      {col.notes && (
                        <p className="italic text-stone-500 bg-stone-50 p-2 rounded-xl">
                          Note: {col.notes}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <button
                  onClick={() => toggleExpand(col.id!)}
                  className="w-full py-1.5 bg-stone-50 hover:bg-stone-100 rounded-xl text-[11px] font-bold text-stone-500 flex items-center justify-center gap-1 transition-colors"
                >
                  <span>{isExpanded ? 'Collapse' : 'Tap to expand'}</span>
                  {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingRecord ? 'Edit Collaborator' : 'Add Collaborator'}
        subtitle="Keep influencer and partner contacts organized"
        icon={<Users className="w-5 h-5 text-orange-600" />}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Name / Handle *</label>
              <input
                type="text"
                required
                placeholder="e.g. Pranisha Thapa (@pranisha_vlogs)"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Type *</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as any)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              >
                <option value="Influencer">Influencer / Content Creator</option>
                <option value="Partner">Brand Partner</option>
                <option value="Vendor">Logistics / Delivery Vendor</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Contact Info (Phone / Email / Social) *</label>
            <input
              type="text"
              required
              placeholder="e.g. 9841223344 / pranisha@gmail.com"
              value={contactInfo}
              onChange={(e) => setContactInfo(e.target.value)}
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Niche / Category</label>
            <input
              type="text"
              placeholder="e.g. Lifestyle & Gifting / Couple Vlogs"
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Collaboration Idea</label>
            <textarea
              rows={2}
              placeholder="e.g. Unboxing reel of Bodhi Leaf Art frame for anniversary campaign..."
              value={collabIdea}
              onChange={(e) => setCollabIdea(e.target.value)}
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Notes</label>
            <textarea
              rows={2}
              placeholder="Optional notes or agreement terms..."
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
            {isSubmitting ? 'Saving...' : editingRecord ? 'Save Changes' : '+ Add Contact'}
          </button>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deletingId}
        title="Delete Collaborator?"
        message="Are you sure you want to remove this contact?"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeletingId(null)}
      />
    </div>
  );
};
