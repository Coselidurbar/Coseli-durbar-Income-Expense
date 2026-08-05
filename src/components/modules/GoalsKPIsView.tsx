import React, { useState } from 'react';
import { GoalKPIRecord } from '../../types';
import { formatNPR } from '../../utils/formatters';
import { Modal } from '../common/Modal';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { EmptyState } from '../common/EmptyState';
import { Target, Plus, TrendingUp, Edit2, Trash2, CheckCircle2, AlertTriangle } from 'lucide-react';

interface GoalsKPIsViewProps {
  kpis: GoalKPIRecord[];
  onAddKPI: (record: Omit<GoalKPIRecord, 'id'>) => Promise<void>;
  onUpdateKPI: (id: string, record: Partial<GoalKPIRecord>) => Promise<void>;
  onDeleteKPI: (id: string) => Promise<void>;
  searchQuery: string;
}

export const GoalsKPIsView: React.FC<GoalsKPIsViewProps> = ({
  kpis = [],
  onAddKPI,
  onUpdateKPI,
  onDeleteKPI,
  searchQuery,
}) => {
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<GoalKPIRecord | null>(null);

  // Form Fields
  const [metricName, setMetricName] = useState('');
  const [currentValue, setCurrentValue] = useState('');
  const [targetValue, setTargetValue] = useState('');
  const [unit, setUnit] = useState<'NPR' | 'Count' | '%'>('NPR');
  const [targetDeadline, setTargetDeadline] = useState('Dec 2026');
  const [status, setStatus] = useState<'On Track' | 'Behind' | 'Achieved'>('On Track');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete State
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filteredList = kpis.filter((item) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return item.metricName.toLowerCase().includes(q) || (item.notes || '').toLowerCase().includes(q);
  });

  const handleOpenAdd = () => {
    setEditingRecord(null);
    setMetricName('Monthly Revenue Target');
    setCurrentValue('120000');
    setTargetValue('300000');
    setUnit('NPR');
    setTargetDeadline('Dec 2026');
    setStatus('On Track');
    setNotes('Scaling Instagram reels and expanding website digital gifts');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: GoalKPIRecord) => {
    setEditingRecord(item);
    setMetricName(item.metricName);
    setCurrentValue(item.currentValue.toString());
    setTargetValue(item.targetValue.toString());
    setUnit(item.unit);
    setTargetDeadline(item.targetDeadline || '');
    setStatus(item.status);
    setNotes(item.notes || '');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numCurrent = parseFloat(currentValue);
    const numTarget = parseFloat(targetValue);
    if (!metricName || isNaN(numCurrent) || isNaN(numTarget) || numTarget <= 0) return;

    setIsSubmitting(true);
    try {
      if (editingRecord?.id) {
        await onUpdateKPI(editingRecord.id, {
          metricName,
          currentValue: numCurrent,
          targetValue: numTarget,
          unit,
          targetDeadline,
          status,
          notes,
        });
      } else {
        await onAddKPI({
          metricName,
          currentValue: numCurrent,
          targetValue: numTarget,
          unit,
          targetDeadline,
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
      await onDeleteKPI(deletingId);
      setDeletingId(null);
    } catch (e) {
      console.error(e);
    }
  };

  const formatValue = (val: number, unitType: 'NPR' | 'Count' | '%') => {
    if (unitType === 'NPR') return formatNPR(val);
    if (unitType === '%') return `${val}%`;
    return val.toLocaleString();
  };

  return (
    <div className="space-y-6 pb-20 md:pb-6 animate-in fade-in duration-200">
      {/* Title & Action Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">🎯</span>
            <h1 className="text-xl font-extrabold text-stone-900">Goals & Target KPIs</h1>
          </div>
          <p className="text-xs text-stone-500">
            Monthly revenue goals, orders milestone tracker, and Instagram growth targets
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="w-full sm:w-auto px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>+ Add Business Goal</span>
        </button>
      </div>

      {/* KPI Cards Grid */}
      {filteredList.length === 0 ? (
        <EmptyState
          icon={<Target className="w-6 h-6" />}
          title="No Goals Logged"
          description="Set monthly targets for sales, order volumes, or social follower milestones."
          actionLabel="+ Add Goal"
          onAction={handleOpenAdd}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredList.map((kpi) => {
            const pct = Math.min(100, Math.round((kpi.currentValue / kpi.targetValue) * 100));

            return (
              <div
                key={kpi.id}
                className="p-5 bg-white rounded-3xl border border-stone-200 shadow-xs space-y-4 flex flex-col justify-between hover:border-orange-300 transition-all"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                        kpi.status === 'Achieved'
                          ? 'bg-emerald-100 text-emerald-800'
                          : kpi.status === 'On Track'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {kpi.status}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleOpenEdit(kpi)}
                        className="p-1.5 text-stone-500 hover:text-stone-900 hover:bg-stone-100 rounded-lg"
                        title="Edit"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setDeletingId(kpi.id!)}
                        className="p-1.5 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-extrabold text-stone-900 text-base">{kpi.metricName}</h3>
                    {kpi.targetDeadline && (
                      <p className="text-xs font-semibold text-stone-400">Target Deadline: {kpi.targetDeadline}</p>
                    )}
                  </div>

                  <div className="flex items-baseline justify-between pt-1">
                    <div>
                      <span className="text-[10px] uppercase font-extrabold text-stone-400 block">Current</span>
                      <span className="text-lg font-black text-stone-900">
                        {formatValue(kpi.currentValue, kpi.unit)}
                      </span>
                    </div>

                    <div className="text-right">
                      <span className="text-[10px] uppercase font-extrabold text-stone-400 block">Target</span>
                      <span className="text-sm font-extrabold text-orange-600">
                        {formatValue(kpi.targetValue, kpi.unit)}
                      </span>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold text-stone-600">
                      <span>Progress</span>
                      <span className="text-orange-600 font-extrabold">{pct}%</span>
                    </div>
                    <div className="w-full bg-stone-100 h-2.5 rounded-full overflow-hidden">
                      <div
                        className="bg-orange-500 h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {kpi.notes && <p className="text-xs italic text-stone-500 pt-1">{kpi.notes}</p>}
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
        title={editingRecord ? 'Edit Business Goal' : 'Add Target KPI'}
        subtitle="Set measurable milestones for revenue, orders, or marketing"
        icon={<Target className="w-5 h-5 text-orange-600" />}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Metric Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Monthly Revenue Goal"
              value={metricName}
              onChange={(e) => setMetricName(e.target.value)}
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Unit *</label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as any)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              >
                <option value="NPR">Rupees (NPR)</option>
                <option value="Count">Count / Quantity</option>
                <option value="%">Percentage (%)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Current Value *</label>
              <input
                type="number"
                required
                placeholder="e.g. 120000"
                value={currentValue}
                onChange={(e) => setCurrentValue(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Target Value *</label>
              <input
                type="number"
                required
                placeholder="e.g. 300000"
                value={targetValue}
                onChange={(e) => setTargetValue(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Target Deadline</label>
              <input
                type="text"
                placeholder="e.g. Dec 2026 or End of Dashain"
                value={targetDeadline}
                onChange={(e) => setTargetDeadline(e.target.value)}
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
                <option value="On Track">On Track</option>
                <option value="Behind">Behind Target</option>
                <option value="Achieved">Achieved 🎉</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Strategy & Action Notes</label>
            <textarea
              rows={2}
              placeholder="e.g. Increase daily ad budget on Instagram during festival season..."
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
            {isSubmitting ? 'Saving...' : editingRecord ? 'Save Changes' : '+ Add Goal'}
          </button>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deletingId}
        title="Delete Business Goal?"
        message="Are you sure you want to delete this target KPI?"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeletingId(null)}
      />
    </div>
  );
};
