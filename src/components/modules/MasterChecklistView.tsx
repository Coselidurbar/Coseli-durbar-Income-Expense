import React, { useState } from 'react';
import { ChecklistItemRecord } from '../../types';
import { Modal } from '../common/Modal';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { EmptyState } from '../common/EmptyState';
import { CheckSquare, Plus, ChevronDown, ChevronRight, Edit2, Trash2, CheckCircle2, AlertCircle } from 'lucide-react';

interface MasterChecklistViewProps {
  checklist: ChecklistItemRecord[];
  onAddChecklist: (record: Omit<ChecklistItemRecord, 'id'>) => Promise<void>;
  onUpdateChecklist: (id: string, record: Partial<ChecklistItemRecord>) => Promise<void>;
  onDeleteChecklist: (id: string) => Promise<void>;
  searchQuery: string;
}

export const MasterChecklistView: React.FC<MasterChecklistViewProps> = ({
  checklist = [],
  onAddChecklist,
  onUpdateChecklist,
  onDeleteChecklist,
  searchQuery,
}) => {
  const [collapsedCategories, setCollapsedCategories] = useState<{ [cat: string]: boolean }>({});

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<ChecklistItemRecord | null>(null);

  // Form Fields
  const [task, setTask] = useState('');
  const [category, setCategory] = useState('Business Identity & Branding');
  const [customCategory, setCustomCategory] = useState('');
  const [priority, setPriority] = useState<'High' | 'Medium' | 'Low'>('Medium');
  const [targetTimeline, setTargetTimeline] = useState('August 2026');
  const [status, setStatus] = useState<'Not Started' | 'In Progress' | 'Done'>('In Progress');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete State
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Filter tasks
  const filteredTasks = checklist.filter((item) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.task.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      (item.notes || '').toLowerCase().includes(q)
    );
  });

  // Calculate Progress %
  const totalTasks = checklist.length;
  const completedTasks = checklist.filter((c) => c.status === 'Done').length;
  const progressPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  // Group by Category
  const groupedTasks: { [cat: string]: ChecklistItemRecord[] } = {};
  filteredTasks.forEach((item) => {
    if (!groupedTasks[item.category]) {
      groupedTasks[item.category] = [];
    }
    groupedTasks[item.category].push(item);
  });

  const toggleCategoryCollapse = (cat: string) => {
    setCollapsedCategories((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  const handleOpenAdd = () => {
    setEditingRecord(null);
    setTask('');
    setCategory('Business Identity & Branding');
    setCustomCategory('');
    setPriority('Medium');
    setTargetTimeline('August 2026');
    setStatus('In Progress');
    setNotes('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: ChecklistItemRecord) => {
    setEditingRecord(item);
    setTask(item.task);
    setCategory(item.category);
    setCustomCategory('');
    setPriority(item.priority);
    setTargetTimeline(item.targetTimeline || '');
    setStatus(item.status);
    setNotes(item.notes || '');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalCategory = category === 'Other' ? customCategory || 'General Operations' : category;
    if (!task || !finalCategory) return;

    setIsSubmitting(true);
    try {
      if (editingRecord?.id) {
        await onUpdateChecklist(editingRecord.id, {
          task,
          category: finalCategory,
          priority,
          targetTimeline,
          status,
          notes,
        });
      } else {
        await onAddChecklist({
          task,
          category: finalCategory,
          priority,
          targetTimeline,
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

  const handleToggleDone = async (item: ChecklistItemRecord) => {
    if (!item.id) return;
    const nextStatus = item.status === 'Done' ? 'In Progress' : 'Done';
    await onUpdateChecklist(item.id, { status: nextStatus });
  };

  const handleDeleteConfirm = async () => {
    if (!deletingId) return;
    try {
      await onDeleteChecklist(deletingId);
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
            <span className="text-2xl">✅</span>
            <h1 className="text-xl font-extrabold text-stone-900">Master Checklist</h1>
          </div>
          <p className="text-xs text-stone-500">
            Categorized operational action items and business milestone tracker
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="w-full sm:w-auto px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>+ Add Checklist Task</span>
        </button>
      </div>

      {/* Progress Bar Card */}
      <div className="p-5 bg-stone-900 text-white rounded-3xl border border-stone-800 shadow-xl space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-extrabold text-white">Overall Workspace Progress</h3>
            <p className="text-xs text-stone-400">
              {completedTasks} of {totalTasks} tasks completed
            </p>
          </div>
          <span className="text-2xl font-black text-orange-400">{progressPct}%</span>
        </div>

        <div className="w-full bg-stone-800 h-3 rounded-full overflow-hidden p-0.5">
          <div
            className="bg-gradient-to-r from-orange-500 to-amber-400 h-full rounded-full transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Collapsible Categorized Checklist */}
      {Object.keys(groupedTasks).length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="w-6 h-6" />}
          title="No Checklist Tasks Logged"
          description="Create operational action items grouped by business category."
          actionLabel="+ Add Task"
          onAction={handleOpenAdd}
        />
      ) : (
        <div className="space-y-4">
          {Object.entries(groupedTasks).map(([cat, tasks]) => {
            const isCollapsed = collapsedCategories[cat];
            const catDone = tasks.filter((t) => t.status === 'Done').length;

            return (
              <div key={cat} className="bg-white rounded-3xl border border-stone-200 shadow-xs overflow-hidden">
                {/* Header */}
                <button
                  onClick={() => toggleCategoryCollapse(cat)}
                  className="w-full p-4 bg-stone-50/80 hover:bg-stone-100/80 flex items-center justify-between border-b border-stone-100 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    {isCollapsed ? (
                      <ChevronRight className="w-4 h-4 text-stone-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-stone-400" />
                    )}
                    <span className="font-black text-stone-900 text-sm">{cat}</span>
                    <span className="text-xs font-bold text-stone-500 bg-stone-200/60 px-2 py-0.5 rounded-full">
                      {catDone}/{tasks.length} Done
                    </span>
                  </div>
                </button>

                {/* Tasks List */}
                {!isCollapsed && (
                  <div className="divide-y divide-stone-100">
                    {tasks.map((chk) => (
                      <div
                        key={chk.id}
                        className={`p-4 flex items-center justify-between gap-3 transition-colors ${
                          chk.status === 'Done' ? 'bg-stone-50/50' : 'hover:bg-stone-50'
                        }`}
                      >
                        <div className="flex items-start gap-3 flex-1">
                          <button
                            type="button"
                            onClick={() => handleToggleDone(chk)}
                            className="mt-0.5 text-orange-500 hover:text-orange-600 shrink-0"
                          >
                            {chk.status === 'Done' ? (
                              <CheckCircle2 className="w-5 h-5 text-emerald-500 fill-emerald-100" />
                            ) : (
                              <div className="w-5 h-5 border-2 border-stone-300 rounded-lg hover:border-orange-500 transition-colors" />
                            )}
                          </button>

                          <div className="space-y-1">
                            <span
                              className={`text-xs font-bold transition-all ${
                                chk.status === 'Done' ? 'line-through text-stone-400' : 'text-stone-900'
                              }`}
                            >
                              {chk.task}
                            </span>

                            {chk.notes && (
                              <p className="text-[11px] text-stone-500 leading-tight">{chk.notes}</p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              chk.priority === 'High'
                                ? 'bg-red-100 text-red-800'
                                : chk.priority === 'Medium'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-stone-100 text-stone-600'
                            }`}
                          >
                            {chk.priority}
                          </span>

                          <div className="flex items-center gap-1 pl-1 border-l border-stone-100">
                            <button
                              onClick={() => handleOpenEdit(chk)}
                              className="p-1.5 text-stone-500 hover:text-stone-900 hover:bg-stone-100 rounded-lg"
                              title="Edit"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setDeletingId(chk.id!)}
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
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingRecord ? 'Edit Checklist Item' : 'Add Checklist Task'}
        subtitle="Organize tasks under operational categories"
        icon={<CheckSquare className="w-5 h-5 text-orange-600" />}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Task / Action Item *</label>
            <input
              type="text"
              required
              placeholder="e.g. Purchase packaging kraft boxes in Asan market"
              value={task}
              onChange={(e) => setTask(e.target.value)}
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              >
                <option value="Business Identity & Branding">Business Identity & Branding</option>
                <option value="Production & Inventory">Production & Inventory</option>
                <option value="Marketing & Sales">Marketing & Sales</option>
                <option value="Operations & Tech">Operations & Tech</option>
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
              <label className="block text-xs font-bold text-stone-700 mb-1">Target Timeline</label>
              <input
                type="text"
                placeholder="e.g. August 2026 or Next Week"
                value={targetTimeline}
                onChange={(e) => setTargetTimeline(e.target.value)}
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
                <option value="Not Started">Not Started</option>
                <option value="In Progress">In Progress</option>
                <option value="Done">Done</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Notes & Tips</label>
            <textarea
              rows={2}
              placeholder="e.g. Vendor contact info, tips, or specs..."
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
            {isSubmitting ? 'Saving...' : editingRecord ? 'Save Changes' : '+ Add Task'}
          </button>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deletingId}
        title="Delete Checklist Item?"
        message="Are you sure you want to remove this item from the master checklist?"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeletingId(null)}
      />
    </div>
  );
};
