import React, { useState, useEffect, useMemo } from 'react';
import { FinanceRecord } from '../../types';
import { formatNPR, formatDate, getTodayDateString } from '../../utils/formatters';
import { useAuth } from '../../context/AuthContext';
import { Modal } from '../common/Modal';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { EmptyState } from '../common/EmptyState';
import { 
  DollarSign, 
  Plus, 
  Search, 
  Filter, 
  TrendingUp, 
  TrendingDown, 
  Edit2, 
  Trash2, 
  ShieldAlert,
  ArrowUpDown,
  RefreshCw,
  Calendar,
  ChevronLeft,
  ChevronRight,
  BarChart3,
  ArrowUp,
  ArrowDown,
  Percent,
  CheckCircle2
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  ReferenceLine
} from 'recharts';

interface FinanceViewProps {
  financeList?: FinanceRecord[];
  financeRecords?: FinanceRecord[];
  onAddFinance: (record: Omit<FinanceRecord, 'id'>) => Promise<void>;
  onUpdateFinance: (id: string, record: Partial<FinanceRecord>) => Promise<void>;
  onDeleteFinance: (id: string) => Promise<void>;
  onSyncDeliveredOrders?: () => Promise<number>;
  searchQuery: string;
  autoOpenModal?: boolean;
  onResetAutoOpenModal?: () => void;
}

type PeriodOption = 
  | 'thisMonth' 
  | 'lastMonth' 
  | 'thisYear' 
  | 'lastYear' 
  | 'allTime' 
  | 'selectMonth' 
  | 'selectYear' 
  | 'customRange';

type ChartPeriodOption = 'last6Months' | 'last12Months' | 'currentYear' | 'previousYear';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const MONTH_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

export const FinanceView: React.FC<FinanceViewProps> = ({
  financeList,
  financeRecords,
  onAddFinance,
  onUpdateFinance,
  onDeleteFinance,
  onSyncDeliveredOrders,
  searchQuery,
  autoOpenModal,
  onResetAutoOpenModal,
}) => {
  const { userProfile } = useAuth();
  const isAdmin = userProfile?.role === 'Admin';

  const rawRecords = financeList || financeRecords || [];

  // Date math
  const now = new Date();
  const currentCalendarYear = now.getFullYear();
  const currentCalendarMonth = now.getMonth();

  // Period Selector States
  const [periodOption, setPeriodOption] = useState<PeriodOption>('thisMonth');
  const [selectedMonth, setSelectedMonth] = useState<number>(currentCalendarMonth);
  const [selectedYear, setSelectedYear] = useState<number>(currentCalendarYear);
  const [customStartDate, setCustomStartDate] = useState<string>(
    new Date(currentCalendarYear, currentCalendarMonth, 1).toISOString().split('T')[0]
  );
  const [customEndDate, setCustomEndDate] = useState<string>(getTodayDateString());

  // Performance Table Year Selector
  const [tableYear, setTableYear] = useState<number>(currentCalendarYear);

  // Chart Controls
  const [chartPeriod, setChartPeriod] = useState<ChartPeriodOption>('last12Months');

  // Transaction Table Filters
  const [typeToggle, setTypeToggle] = useState<'All' | 'Income' | 'Expense'>('All');
  const [sortNewest, setSortNewest] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<FinanceRecord | null>(null);

  // Form Fields
  const [date, setDate] = useState(getTodayDateString());
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<'Income' | 'Expense'>('Income');
  const [expenseCategory, setExpenseCategory] = useState<string>('Raw Materials');
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'Online' | 'Bank Transfer' | string>('Online');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete Confirm State
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Parse local date safely from strings, ISO strings, or Firestore timestamps
  const parseLocalDate = (dateVal: any): Date | null => {
    if (!dateVal) return null;
    if (typeof dateVal === 'string') {
      const ymd = dateVal.trim().split('T')[0].split('-');
      if (ymd.length === 3) {
        const y = parseInt(ymd[0], 10);
        const m = parseInt(ymd[1], 10) - 1;
        const d = parseInt(ymd[2], 10);
        if (!isNaN(y) && !isNaN(m) && !isNaN(d)) {
          return new Date(y, m, d);
        }
      }
    }
    if (typeof dateVal === 'object' && dateVal?.seconds) {
      return new Date(dateVal.seconds * 1000);
    }
    const d = new Date(dateVal);
    return isNaN(d.getTime()) ? null : d;
  };

  const getDateParts = (dateVal: any) => {
    const d = parseLocalDate(dateVal);
    if (!d) return null;
    const year = d.getFullYear();
    const month = d.getMonth();
    const day = d.getDate();
    const yStr = String(year);
    const mStr = String(month + 1).padStart(2, '0');
    const dStr = String(day).padStart(2, '0');
    return {
      year,
      month,
      day,
      dateStr: `${yStr}-${mStr}-${dStr}`,
      dateObj: d,
    };
  };

  // Derive available years list from data + current year
  const availableYears = useMemo(() => {
    const years = new Set<number>([currentCalendarYear - 2, currentCalendarYear - 1, currentCalendarYear, currentCalendarYear + 1]);
    rawRecords.forEach((r) => {
      const p = getDateParts(r.date);
      if (p) years.add(p.year);
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [rawRecords, currentCalendarYear]);

  // Keep tableYear in sync with selectedYear when user explicitly picks a year/month
  useEffect(() => {
    if (periodOption === 'selectMonth' || periodOption === 'selectYear') {
      setTableYear(selectedYear);
    } else if (periodOption === 'thisMonth' || periodOption === 'thisYear') {
      setTableYear(currentCalendarYear);
    } else if (periodOption === 'lastMonth' || periodOption === 'lastYear') {
      const prevYear = currentCalendarMonth === 0 ? currentCalendarYear - 1 : currentCalendarYear;
      setTableYear(periodOption === 'lastYear' ? currentCalendarYear - 1 : prevYear);
    }
  }, [periodOption, selectedYear, currentCalendarYear, currentCalendarMonth]);

  // Determine active period filter bounds & descriptive text
  const { periodLabel, isRecordInPeriod, activeComparisonMonth, activeComparisonYear } = useMemo(() => {
    let label = '';
    let compMonth = currentCalendarMonth;
    let compYear = currentCalendarYear;

    const filterFn = (record: FinanceRecord): boolean => {
      if (!record.date) return false;
      const parts = getDateParts(record.date);
      if (!parts) return false;

      switch (periodOption) {
        case 'thisMonth':
          return parts.year === currentCalendarYear && parts.month === currentCalendarMonth;

        case 'lastMonth': {
          const lastM = currentCalendarMonth === 0 ? 11 : currentCalendarMonth - 1;
          const lastY = currentCalendarMonth === 0 ? currentCalendarYear - 1 : currentCalendarYear;
          return parts.year === lastY && parts.month === lastM;
        }

        case 'thisYear':
          return parts.year === currentCalendarYear;

        case 'lastYear':
          return parts.year === currentCalendarYear - 1;

        case 'allTime':
          return true;

        case 'selectMonth':
          return parts.year === selectedYear && parts.month === selectedMonth;

        case 'selectYear':
          return parts.year === selectedYear;

        case 'customRange': {
          const s = customStartDate || '1970-01-01';
          const e = customEndDate || '2099-12-31';
          return parts.dateStr >= s && parts.dateStr <= e;
        }

        default:
          return true;
      }
    };

    switch (periodOption) {
      case 'thisMonth':
        label = `${MONTH_NAMES[currentCalendarMonth]} ${currentCalendarYear}`;
        compMonth = currentCalendarMonth;
        compYear = currentCalendarYear;
        break;
      case 'lastMonth': {
        const lastM = currentCalendarMonth === 0 ? 11 : currentCalendarMonth - 1;
        const lastY = currentCalendarMonth === 0 ? currentCalendarYear - 1 : currentCalendarYear;
        label = `${MONTH_NAMES[lastM]} ${lastY}`;
        compMonth = lastM;
        compYear = lastY;
        break;
      }
      case 'thisYear':
        label = `Year ${currentCalendarYear}`;
        compMonth = currentCalendarMonth;
        compYear = currentCalendarYear;
        break;
      case 'lastYear':
        label = `Year ${currentCalendarYear - 1}`;
        compMonth = 11;
        compYear = currentCalendarYear - 1;
        break;
      case 'allTime':
        label = 'All Time';
        compMonth = currentCalendarMonth;
        compYear = currentCalendarYear;
        break;
      case 'selectMonth':
        label = `${MONTH_NAMES[selectedMonth]} ${selectedYear}`;
        compMonth = selectedMonth;
        compYear = selectedYear;
        break;
      case 'selectYear':
        label = `Year ${selectedYear}`;
        compMonth = selectedYear === currentCalendarYear ? currentCalendarMonth : 11;
        compYear = selectedYear;
        break;
      case 'customRange':
        label = `${formatDate(customStartDate)} – ${formatDate(customEndDate)}`;
        compMonth = currentCalendarMonth;
        compYear = currentCalendarYear;
        break;
    }

    return {
      periodLabel: label,
      isRecordInPeriod: filterFn,
      activeComparisonMonth: compMonth,
      activeComparisonYear: compYear,
    };
  }, [
    periodOption, 
    selectedMonth, 
    selectedYear, 
    currentCalendarMonth, 
    currentCalendarYear, 
    customStartDate, 
    customEndDate
  ]);

  // All records strictly matching the selected financial period
  const periodRecords = useMemo(() => {
    return rawRecords.filter(isRecordInPeriod);
  }, [rawRecords, isRecordInPeriod]);

  // Summary figures for the top cards (calculated exclusively for selected period)
  const totalIncome = useMemo(() => {
    return periodRecords
      .filter((f) => (f.type || '').toLowerCase() === 'income')
      .reduce((sum, f) => sum + (Number(f.amount) || 0), 0);
  }, [periodRecords]);

  const totalExpenses = useMemo(() => {
    return periodRecords
      .filter((f) => (f.type || '').toLowerCase() === 'expense')
      .reduce((sum, f) => sum + (Number(f.amount) || 0), 0);
  }, [periodRecords]);

  const netProfit = totalIncome - totalExpenses;
  const profitMarginPct = totalIncome > 0 ? (netProfit / totalIncome) * 100 : null;

  // Filtered transactions for the list table (applies Search and Type toggle on top of period)
  const filteredList = useMemo(() => {
    return periodRecords.filter((item) => {
      // Type Toggle
      if (typeToggle !== 'All' && (item.type || '').toLowerCase() !== typeToggle.toLowerCase()) {
        return false;
      }

      // Search Filter
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchDesc = (item.description || '').toLowerCase().includes(q);
        const matchMethod = (item.paymentMethod || '').toLowerCase().includes(q);
        const matchCategory = (item.expenseCategory || '').toLowerCase().includes(q);
        const matchNotes = (item.notes || '').toLowerCase().includes(q);
        if (!matchDesc && !matchMethod && !matchCategory && !matchNotes) return false;
      }

      return true;
    });
  }, [periodRecords, typeToggle, searchQuery]);

  // Sorted list for display
  const sortedList = useMemo(() => {
    return [...filteredList].sort((a, b) => {
      const dA = parseLocalDate(a.date);
      const dB = parseLocalDate(b.date);
      const timeA = dA ? dA.getTime() : 0;
      const timeB = dB ? dB.getTime() : 0;
      return sortNewest ? timeB - timeA : timeA - timeB;
    });
  }, [filteredList, sortNewest]);

  // -------------------------------------------------------------
  // PREVIOUS MONTH COMPARISON CALCULATION (Requirement 6)
  // -------------------------------------------------------------
  const monthComparisonData = useMemo(() => {
    const curM = activeComparisonMonth;
    const curY = activeComparisonYear;
    const prevM = curM === 0 ? 11 : curM - 1;
    const prevY = curM === 0 ? curY - 1 : curY;

    let curInc = 0;
    let curExp = 0;
    let prevInc = 0;
    let prevExp = 0;

    rawRecords.forEach((r) => {
      const parts = getDateParts(r.date);
      if (!parts) return;
      const amt = Number(r.amount) || 0;
      const t = (r.type || '').toLowerCase();

      if (parts.year === curY && parts.month === curM) {
        if (t === 'income') curInc += amt;
        else if (t === 'expense') curExp += amt;
      } else if (parts.year === prevY && parts.month === prevM) {
        if (t === 'income') prevInc += amt;
        else if (t === 'expense') prevExp += amt;
      }
    });

    const curProf = curInc - curExp;
    const prevProf = prevInc - prevExp;

    const calcChange = (cur: number, prev: number) => {
      if (prev === 0) {
        if (cur > 0) return { pct: 100, isIncrease: true, text: '+100%' };
        if (cur < 0) return { pct: -100, isIncrease: false, text: '-100%' };
        return { pct: 0, isIncrease: true, text: '0.0%' };
      }
      const diff = cur - prev;
      const pct = (diff / Math.abs(prev)) * 100;
      return {
        pct: Math.abs(pct),
        isIncrease: diff >= 0,
        text: `${Math.abs(pct).toFixed(1)}%`,
        diff,
      };
    };

    return {
      currentMonthName: MONTH_NAMES[curM],
      currentYear: curY,
      prevMonthName: MONTH_NAMES[prevM],
      prevYear: prevY,
      currentIncome: curInc,
      prevIncome: prevInc,
      incomeChange: calcChange(curInc, prevInc),
      currentExpenses: curExp,
      prevExpenses: prevExp,
      expenseChange: calcChange(curExp, prevExp),
      currentProfit: curProf,
      prevProfit: prevProf,
      profitChange: calcChange(curProf, prevProf),
    };
  }, [rawRecords, activeComparisonMonth, activeComparisonYear]);

  // -------------------------------------------------------------
  // MONTHLY FINANCIAL PERFORMANCE TABLE DATA (Requirement 3)
  // -------------------------------------------------------------
  const monthlyPerformanceRows = useMemo(() => {
    return MONTH_NAMES.map((monthName, idx) => {
      let income = 0;
      let expenses = 0;
      let count = 0;

      rawRecords.forEach((rec) => {
        const parts = getDateParts(rec.date);
        if (!parts) return;
        if (parts.year === tableYear && parts.month === idx) {
          count++;
          const amt = Number(rec.amount) || 0;
          if ((rec.type || '').toLowerCase() === 'income') {
            income += amt;
          } else if ((rec.type || '').toLowerCase() === 'expense') {
            expenses += amt;
          }
        }
      });

      const profit = income - expenses;
      const margin = income > 0 ? (profit / income) * 100 : null;

      // Check if this month is currently selected in Finance Tracker
      const isSelected =
        (periodOption === 'selectMonth' && selectedMonth === idx && selectedYear === tableYear) ||
        (periodOption === 'thisMonth' && currentCalendarMonth === idx && currentCalendarYear === tableYear) ||
        (periodOption === 'lastMonth' &&
          (currentCalendarMonth === 0 ? 11 : currentCalendarMonth - 1) === idx &&
          (currentCalendarMonth === 0 ? currentCalendarYear - 1 : currentCalendarYear) === tableYear);

      return {
        monthIndex: idx,
        monthName,
        income,
        expenses,
        netProfit: profit,
        profitMargin: margin,
        count,
        isSelected,
      };
    });
  }, [
    rawRecords, 
    tableYear, 
    periodOption, 
    selectedMonth, 
    selectedYear, 
    currentCalendarMonth, 
    currentCalendarYear
  ]);

  // Annual Totals for Table
  const tableAnnualTotals = useMemo(() => {
    const inc = monthlyPerformanceRows.reduce((acc, r) => acc + r.income, 0);
    const exp = monthlyPerformanceRows.reduce((acc, r) => acc + r.expenses, 0);
    const prof = inc - exp;
    const margin = inc > 0 ? (prof / inc) * 100 : null;
    return { income: inc, expenses: exp, netProfit: prof, profitMargin: margin };
  }, [monthlyPerformanceRows]);

  // Click on a month in table to instantly filter Finance Tracker
  const handleSelectMonthRow = (monthIdx: number) => {
    setPeriodOption('selectMonth');
    setSelectedMonth(monthIdx);
    setSelectedYear(tableYear);
  };

  // Quick month navigation buttons (< Prev, Next >)
  const handleNavigateMonth = (direction: 'prev' | 'next') => {
    let targetM = periodOption === 'selectMonth' ? selectedMonth : activeComparisonMonth;
    let targetY = periodOption === 'selectMonth' ? selectedYear : activeComparisonYear;

    if (direction === 'prev') {
      if (targetM === 0) {
        targetM = 11;
        targetY -= 1;
      } else {
        targetM -= 1;
      }
    } else {
      if (targetM === 11) {
        targetM = 0;
        targetY += 1;
      } else {
        targetM += 1;
      }
    }

    setPeriodOption('selectMonth');
    setSelectedMonth(targetM);
    setSelectedYear(targetY);
  };

  // -------------------------------------------------------------
  // CHARTS DATA: INCOME VS EXPENSES & PROFIT TREND (Req 4 & 5)
  // -------------------------------------------------------------
  const chartData = useMemo(() => {
    const monthsList: { label: string; fullMonth: string; monthIndex: number; year: number }[] = [];

    if (chartPeriod === 'last6Months') {
      for (let i = 5; i >= 0; i--) {
        const d = new Date(currentCalendarYear, currentCalendarMonth - i, 1);
        const y = d.getFullYear();
        const m = d.getMonth();
        monthsList.push({
          label: `${MONTH_SHORT[m]} '${String(y).slice(2)}`,
          fullMonth: `${MONTH_NAMES[m]} ${y}`,
          monthIndex: m,
          year: y,
        });
      }
    } else if (chartPeriod === 'last12Months') {
      for (let i = 11; i >= 0; i--) {
        const d = new Date(currentCalendarYear, currentCalendarMonth - i, 1);
        const y = d.getFullYear();
        const m = d.getMonth();
        monthsList.push({
          label: `${MONTH_SHORT[m]} '${String(y).slice(2)}`,
          fullMonth: `${MONTH_NAMES[m]} ${y}`,
          monthIndex: m,
          year: y,
        });
      }
    } else if (chartPeriod === 'currentYear') {
      for (let m = 0; m < 12; m++) {
        monthsList.push({
          label: MONTH_SHORT[m],
          fullMonth: `${MONTH_NAMES[m]} ${currentCalendarYear}`,
          monthIndex: m,
          year: currentCalendarYear,
        });
      }
    } else if (chartPeriod === 'previousYear') {
      const prevYear = currentCalendarYear - 1;
      for (let m = 0; m < 12; m++) {
        monthsList.push({
          label: MONTH_SHORT[m],
          fullMonth: `${MONTH_NAMES[m]} ${prevYear}`,
          monthIndex: m,
          year: prevYear,
        });
      }
    }

    return monthsList.map((mObj) => {
      let income = 0;
      let expenses = 0;

      rawRecords.forEach((rec) => {
        const parts = getDateParts(rec.date);
        if (!parts) return;
        if (parts.year === mObj.year && parts.month === mObj.monthIndex) {
          const amt = Number(rec.amount) || 0;
          if ((rec.type || '').toLowerCase() === 'income') {
            income += amt;
          } else if ((rec.type || '').toLowerCase() === 'expense') {
            expenses += amt;
          }
        }
      });

      const net = income - expenses;
      return {
        month: mObj.label,
        fullName: mObj.fullMonth,
        Income: income,
        Expenses: expenses,
        'Net Profit': net,
      };
    });
  }, [rawRecords, chartPeriod, currentCalendarYear, currentCalendarMonth]);

  // Modal Handlers
  const handleOpenAddModal = () => {
    setEditingRecord(null);
    setDate(getTodayDateString());
    setDescription('');
    setAmount('');
    setType('Income');
    setExpenseCategory('Raw Materials');
    setPaymentMethod('Online');
    setNotes('');
    setIsModalOpen(true);
  };

  useEffect(() => {
    if (autoOpenModal) {
      handleOpenAddModal();
      if (onResetAutoOpenModal) onResetAutoOpenModal();
    }
  }, [autoOpenModal]);

  const handleOpenEditModal = (rec: FinanceRecord) => {
    setEditingRecord(rec);
    setDate(rec.date || getTodayDateString());
    setDescription(rec.description);
    setAmount(rec.amount.toString());
    setType(rec.type);
    setExpenseCategory(rec.expenseCategory || 'Raw Materials');
    setPaymentMethod(rec.paymentMethod);
    setNotes(rec.notes || '');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    if (!description || isNaN(numAmount) || numAmount <= 0) return;

    setIsSubmitting(true);
    try {
      const payload: Partial<FinanceRecord> = {
        date,
        description,
        amount: numAmount,
        type,
        paymentMethod,
        notes,
        ...(type === 'Expense' ? { expenseCategory } : {}),
      };

      if (editingRecord?.id) {
        await onUpdateFinance(editingRecord.id, payload);
      } else {
        await onAddFinance(payload as Omit<FinanceRecord, 'id'>);
      }
      setIsModalOpen(false);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingId) return;
    try {
      await onDeleteFinance(deletingId);
      setDeletingId(null);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6 pb-20 md:pb-6 animate-in fade-in duration-200">
      {/* ------------------------------------------------------- */}
      {/* 1. TITLE & ACTION BAR                                   */}
      {/* ------------------------------------------------------- */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">💰</span>
            <h1 className="text-xl font-extrabold text-stone-900">Finance Tracker</h1>
          </div>
          <p className="text-xs text-stone-500">
            Historical accounting, revenues, expenses, profit trends, and margin analytics for Coseli Durbar
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {onSyncDeliveredOrders && (
            <button
              onClick={async () => {
                setIsSyncing(true);
                try {
                  await onSyncDeliveredOrders();
                } finally {
                  setIsSyncing(false);
                }
              }}
              disabled={isSyncing}
              className="px-3.5 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50"
              title="Sync income from all done or delivered orders"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>Sync Delivered Orders</span>
            </button>
          )}

          <button
            onClick={handleOpenAddModal}
            className="px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>+ Add Income/Expense</span>
          </button>
        </div>
      </div>

      {/* ------------------------------------------------------- */}
      {/* 2. FINANCIAL PERIOD SELECTOR (Requirement 1)            */}
      {/* ------------------------------------------------------- */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-orange-50 text-orange-600 rounded-lg">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-extrabold text-stone-900 uppercase tracking-wider">
                Financial Period
              </span>
              <p className="text-[11px] text-stone-500">
                Filter all finance calculations, summaries, and records
              </p>
            </div>
          </div>

          {/* Quick Month Stepper (when viewing single month) */}
          {(periodOption === 'selectMonth' || periodOption === 'thisMonth' || periodOption === 'lastMonth') && (
            <div className="flex items-center gap-1.5 self-stretch sm:self-auto justify-between bg-stone-50 p-1 rounded-xl border border-stone-200">
              <button
                onClick={() => handleNavigateMonth('prev')}
                className="p-1.5 hover:bg-white text-stone-600 hover:text-stone-900 rounded-lg transition-colors flex items-center gap-1 text-[11px] font-bold"
                title="Previous Month"
              >
                <ChevronLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Prev Month</span>
              </button>
              <div className="px-2 text-xs font-extrabold text-stone-900 whitespace-nowrap">
                {periodLabel}
              </div>
              <button
                onClick={() => handleNavigateMonth('next')}
                className="p-1.5 hover:bg-white text-stone-600 hover:text-stone-900 rounded-lg transition-colors flex items-center gap-1 text-[11px] font-bold"
                title="Next Month"
              >
                <span className="hidden sm:inline">Next Month</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Period Selector Controls */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-stone-100">
          {/* Main Mode Dropdown */}
          <div className="relative">
            <select
              value={periodOption}
              onChange={(e) => setPeriodOption(e.target.value as PeriodOption)}
              className="px-3 py-2 bg-stone-100 hover:bg-stone-200/80 border border-stone-300/80 rounded-xl text-xs font-bold text-stone-900 focus:outline-none focus:ring-2 focus:ring-orange-500/30 transition-all cursor-pointer"
            >
              <option value="thisMonth">This Month</option>
              <option value="lastMonth">Last Month</option>
              <option value="thisYear">This Year</option>
              <option value="lastYear">Last Year</option>
              <option value="allTime">All Time</option>
              <option value="selectMonth">Select Month...</option>
              <option value="selectYear">Select Year...</option>
              <option value="customRange">Custom Date Range...</option>
            </select>
          </div>

          {/* If "Select Month" is picked, show Month & Year Dropdowns */}
          {periodOption === 'selectMonth' && (
            <div className="flex flex-wrap items-center gap-2 animate-in fade-in duration-150">
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(parseInt(e.target.value, 10))}
                className="px-3 py-2 bg-orange-50 border border-orange-200 rounded-xl text-xs font-bold text-orange-950 focus:outline-none focus:border-orange-500 cursor-pointer"
              >
                {MONTH_NAMES.map((name, idx) => (
                  <option key={name} value={idx}>
                    {name}
                  </option>
                ))}
              </select>

              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(parseInt(e.target.value, 10))}
                className="px-3 py-2 bg-orange-50 border border-orange-200 rounded-xl text-xs font-bold text-orange-950 focus:outline-none focus:border-orange-500 cursor-pointer"
              >
                {availableYears.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* If "Select Year" is picked, show Year Dropdown */}
          {periodOption === 'selectYear' && (
            <div className="flex items-center gap-2 animate-in fade-in duration-150">
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(parseInt(e.target.value, 10))}
                className="px-3 py-2 bg-orange-50 border border-orange-200 rounded-xl text-xs font-bold text-orange-950 focus:outline-none focus:border-orange-500 cursor-pointer"
              >
                {availableYears.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* If "Custom Date Range" is picked, show Start & End inputs */}
          {periodOption === 'customRange' && (
            <div className="flex flex-wrap items-center gap-2 animate-in fade-in duration-150">
              <div className="flex items-center gap-1 bg-stone-50 px-2.5 py-1.5 rounded-xl border border-stone-200">
                <span className="text-[10px] uppercase font-bold text-stone-500">From:</span>
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="bg-transparent text-xs font-bold text-stone-800 focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-1 bg-stone-50 px-2.5 py-1.5 rounded-xl border border-stone-200">
                <span className="text-[10px] uppercase font-bold text-stone-500">To:</span>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="bg-transparent text-xs font-bold text-stone-800 focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* Quick preset buttons for instant 1-click switching */}
          <div className="hidden sm:flex items-center gap-1 ml-auto">
            <button
              onClick={() => setPeriodOption('thisMonth')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                periodOption === 'thisMonth'
                  ? 'bg-stone-900 text-white'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
              }`}
            >
              This Month
            </button>
            <button
              onClick={() => setPeriodOption('lastMonth')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                periodOption === 'lastMonth'
                  ? 'bg-stone-900 text-white'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
              }`}
            >
              Last Month
            </button>
            <button
              onClick={() => setPeriodOption('thisYear')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                periodOption === 'thisYear'
                  ? 'bg-stone-900 text-white'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
              }`}
            >
              This Year
            </button>
            <button
              onClick={() => setPeriodOption('allTime')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                periodOption === 'allTime'
                  ? 'bg-stone-900 text-white'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
              }`}
            >
              All Time
            </button>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------- */}
      {/* 3. DYNAMIC TOP SUMMARY CARDS (Requirement 2)            */}
      {/* ------------------------------------------------------- */}
      <div className="space-y-2">
        <div className="bg-stone-900 text-white rounded-3xl p-5 border border-stone-800 shadow-xl grid grid-cols-2 md:grid-cols-4 gap-4 divide-y md:divide-y-0 md:divide-x divide-stone-800">
          <div className="space-y-1">
            <p className="text-[10px] uppercase font-bold text-emerald-400 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" /> Total Income
            </p>
            <p className="text-xl md:text-2xl font-black text-white tracking-tight">
              {formatNPR(totalIncome)}
            </p>
          </div>

          <div className="space-y-1 pt-2 md:pt-0 md:pl-4">
            <p className="text-[10px] uppercase font-bold text-rose-400 flex items-center gap-1">
              <TrendingDown className="w-3.5 h-3.5" /> Total Expenses
            </p>
            <p className="text-xl md:text-2xl font-black text-white tracking-tight">
              {formatNPR(totalExpenses)}
            </p>
          </div>

          <div className="space-y-1 pt-2 md:pt-0 md:pl-4">
            <p className="text-[10px] uppercase font-bold text-orange-400 flex items-center gap-1">
              <DollarSign className="w-3.5 h-3.5" /> Net Profit
            </p>
            <p
              className={`text-xl md:text-2xl font-black tracking-tight ${
                netProfit >= 0 ? 'text-orange-400' : 'text-rose-400'
              }`}
            >
              {formatNPR(netProfit)}
            </p>
          </div>

          <div className="space-y-1 pt-2 md:pt-0 md:pl-4">
            <p className="text-[10px] uppercase font-bold text-stone-400 flex items-center gap-1">
              <Percent className="w-3.5 h-3.5" /> Profit Margin %
            </p>
            <p className="text-xl md:text-2xl font-black text-white tracking-tight">
              {profitMarginPct !== null ? `${profitMarginPct.toFixed(1)}%` : '—'}
            </p>
          </div>
        </div>

        {/* Dynamic Period Label Caption under Cards (Requirement 2) */}
        <div className="flex items-center justify-between px-2 text-xs text-stone-500 font-medium">
          <div className="flex items-center gap-1.5">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>
              Showing financial performance for <strong className="text-stone-800">{periodLabel}</strong>
            </span>
          </div>
          <span className="text-[11px] text-stone-400 hidden sm:inline">
            {periodRecords.length} recorded transaction{periodRecords.length === 1 ? '' : 's'} in this period
          </span>
        </div>
      </div>

      {/* ------------------------------------------------------- */}
      {/* 4. PREVIOUS MONTH COMPARISON CARDS (Requirement 6)     */}
      {/* ------------------------------------------------------- */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-sm font-extrabold text-stone-900 uppercase tracking-wider">
              Previous Month Comparison
            </span>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-stone-100 text-stone-600 font-semibold">
              {monthComparisonData.currentMonthName} {monthComparisonData.currentYear} vs{' '}
              {monthComparisonData.prevMonthName} {monthComparisonData.prevYear}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Income Comparison */}
          <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">
                Income Comparison
              </span>
              <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-baseline justify-between text-xs">
                <span className="text-stone-600 font-semibold">
                  {monthComparisonData.currentMonthName} Income:
                </span>
                <span className="font-extrabold text-stone-900">
                  {formatNPR(monthComparisonData.currentIncome)}
                </span>
              </div>
              <div className="flex items-baseline justify-between text-xs">
                <span className="text-stone-400 font-medium">
                  {monthComparisonData.prevMonthName} Income:
                </span>
                <span className="font-bold text-stone-500">
                  {formatNPR(monthComparisonData.prevIncome)}
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-stone-100 flex items-center justify-between">
              <span className="text-[11px] text-stone-500 font-medium">Monthly Change</span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-extrabold ${
                  monthComparisonData.incomeChange.isIncrease
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-rose-100 text-rose-800'
                }`}
              >
                {monthComparisonData.incomeChange.isIncrease ? (
                  <ArrowUp className="w-3 h-3" />
                ) : (
                  <ArrowDown className="w-3 h-3" />
                )}
                {monthComparisonData.incomeChange.text}{' '}
                {monthComparisonData.incomeChange.isIncrease ? 'increase' : 'decrease'}
              </span>
            </div>
          </div>

          {/* Expenses Comparison */}
          <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">
                Expense Comparison
              </span>
              <div className="p-1.5 rounded-lg bg-rose-50 text-rose-600">
                <TrendingDown className="w-4 h-4" />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-baseline justify-between text-xs">
                <span className="text-stone-600 font-semibold">
                  {monthComparisonData.currentMonthName} Expenses:
                </span>
                <span className="font-extrabold text-stone-900">
                  {formatNPR(monthComparisonData.currentExpenses)}
                </span>
              </div>
              <div className="flex items-baseline justify-between text-xs">
                <span className="text-stone-400 font-medium">
                  {monthComparisonData.prevMonthName} Expenses:
                </span>
                <span className="font-bold text-stone-500">
                  {formatNPR(monthComparisonData.prevExpenses)}
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-stone-100 flex items-center justify-between">
              <span className="text-[11px] text-stone-500 font-medium">Monthly Change</span>
              {/* Note: Lower expense is favorable (green), higher expense is warning */}
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-extrabold ${
                  !monthComparisonData.expenseChange.isIncrease
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {monthComparisonData.expenseChange.isIncrease ? (
                  <ArrowUp className="w-3 h-3" />
                ) : (
                  <ArrowDown className="w-3 h-3" />
                )}
                {monthComparisonData.expenseChange.text}{' '}
                {monthComparisonData.expenseChange.isIncrease ? 'increase' : 'decrease'}
              </span>
            </div>
          </div>

          {/* Net Profit Comparison */}
          <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">
                Net Profit Comparison
              </span>
              <div className="p-1.5 rounded-lg bg-orange-50 text-orange-600">
                <DollarSign className="w-4 h-4" />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-baseline justify-between text-xs">
                <span className="text-stone-600 font-semibold">
                  {monthComparisonData.currentMonthName} Profit:
                </span>
                <span
                  className={`font-extrabold ${
                    monthComparisonData.currentProfit >= 0 ? 'text-orange-600' : 'text-rose-600'
                  }`}
                >
                  {formatNPR(monthComparisonData.currentProfit)}
                </span>
              </div>
              <div className="flex items-baseline justify-between text-xs">
                <span className="text-stone-400 font-medium">
                  {monthComparisonData.prevMonthName} Profit:
                </span>
                <span className="font-bold text-stone-500">
                  {formatNPR(monthComparisonData.prevProfit)}
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-stone-100 flex items-center justify-between">
              <span className="text-[11px] text-stone-500 font-medium">Monthly Change</span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-extrabold ${
                  monthComparisonData.profitChange.isIncrease
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-rose-100 text-rose-800'
                }`}
              >
                {monthComparisonData.profitChange.isIncrease ? (
                  <ArrowUp className="w-3 h-3" />
                ) : (
                  <ArrowDown className="w-3 h-3" />
                )}
                {monthComparisonData.profitChange.text}{' '}
                {monthComparisonData.profitChange.isIncrease ? 'increase' : 'decrease'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------- */}
      {/* 5. CHARTS: INCOME VS EXPENSES & PROFIT TREND (Req 4 & 5)*/}
      {/* ------------------------------------------------------- */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Income vs Expenses Chart */}
        <div className="bg-white rounded-3xl border border-stone-200 p-5 shadow-xs flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 mb-4">
            <div>
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-orange-500" />
                <h3 className="text-sm font-extrabold text-stone-900">Income vs Expenses</h3>
              </div>
              <p className="text-[11px] text-stone-500">
                Monthly revenue comparison and net earnings in NPR
              </p>
            </div>

            {/* Chart Period Toggle */}
            <div className="inline-flex p-1 bg-stone-100 rounded-xl text-[10px] font-bold text-stone-700">
              {(
                [
                  { id: 'last6Months', label: '6M' },
                  { id: 'last12Months', label: '12M' },
                  { id: 'currentYear', label: 'This Year' },
                  { id: 'previousYear', label: 'Last Year' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setChartPeriod(opt.id)}
                  className={`px-2 py-1 rounded-lg transition-all ${
                    chartPeriod === opt.id
                      ? 'bg-white text-stone-900 shadow-xs'
                      : 'text-stone-500 hover:text-stone-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="w-full h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f5f5f4" />
                <XAxis 
                  dataKey="month" 
                  tick={{ fontSize: 11, fill: '#78716c' }} 
                  axisLine={{ stroke: '#e7e5e4' }}
                  tickLine={false}
                />
                <YAxis 
                  tick={{ fontSize: 11, fill: '#78716c' }} 
                  axisLine={false} 
                  tickLine={false}
                  tickFormatter={(val) => `Rs.${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`}
                />
                <Tooltip
                  formatter={(value: any) => [formatNPR(Number(value) || 0)]}
                  contentStyle={{
                    backgroundColor: '#1c1917',
                    borderRadius: '12px',
                    color: '#fff',
                    fontSize: '12px',
                    border: 'none',
                    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.3)',
                  }}
                  itemStyle={{ color: '#fff' }}
                  labelStyle={{ fontWeight: 'bold', color: '#ea580c', marginBottom: '4px' }}
                />
                <Legend 
                  verticalAlign="top" 
                  height={32}
                  wrapperStyle={{ fontSize: '11px', fontWeight: 'bold' }}
                />
                <Bar dataKey="Income" fill="#10B981" radius={[4, 4, 0, 0]} maxBarSize={28} />
                <Bar dataKey="Expenses" fill="#F43F5E" radius={[4, 4, 0, 0]} maxBarSize={28} />
                <Bar dataKey="Net Profit" fill="#EA580C" radius={[4, 4, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Profit Trend Chart */}
        <div className="bg-white rounded-3xl border border-stone-200 p-5 shadow-xs flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 mb-4">
            <div>
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-500" />
                <h3 className="text-sm font-extrabold text-stone-900">Profit Trend</h3>
              </div>
              <p className="text-[11px] text-stone-500">
                Tracking monthly net profit growth or decline over time
              </p>
            </div>

            <span className="text-[11px] font-bold text-stone-600 bg-stone-100 px-2.5 py-1 rounded-lg">
              {chartPeriod === 'last6Months'
                ? 'Last 6 Months'
                : chartPeriod === 'last12Months'
                ? 'Last 12 Months'
                : chartPeriod === 'currentYear'
                ? `Year ${currentCalendarYear}`
                : `Year ${currentCalendarYear - 1}`}
            </span>
          </div>

          <div className="w-full h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="profitAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#EA580C" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#EA580C" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f5f5f4" />
                <XAxis 
                  dataKey="month" 
                  tick={{ fontSize: 11, fill: '#78716c' }} 
                  axisLine={{ stroke: '#e7e5e4' }}
                  tickLine={false}
                />
                <YAxis 
                  tick={{ fontSize: 11, fill: '#78716c' }} 
                  axisLine={false} 
                  tickLine={false}
                  tickFormatter={(val) => `Rs.${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`}
                />
                <ReferenceLine y={0} stroke="#a8a29e" strokeDasharray="3 3" />
                <Tooltip
                  formatter={(value: any) => [formatNPR(Number(value) || 0), 'Net Profit']}
                  contentStyle={{
                    backgroundColor: '#1c1917',
                    borderRadius: '12px',
                    color: '#fff',
                    fontSize: '12px',
                    border: 'none',
                    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.3)',
                  }}
                  itemStyle={{ color: '#fff' }}
                  labelStyle={{ fontWeight: 'bold', color: '#ea580c', marginBottom: '4px' }}
                />
                <Area 
                  type="monotone" 
                  dataKey="Net Profit" 
                  stroke="#EA580C" 
                  strokeWidth={2.5}
                  fill="url(#profitAreaGrad)"
                  dot={{ r: 3, fill: '#EA580C', strokeWidth: 1 }}
                  activeDot={{ r: 6, fill: '#EA580C', stroke: '#fff', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------- */}
      {/* 6. MONTHLY FINANCIAL PERFORMANCE TABLE (Requirement 3)  */}
      {/* ------------------------------------------------------- */}
      <div className="bg-white rounded-3xl border border-stone-200 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-stone-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base">📅</span>
              <h3 className="text-sm font-extrabold text-stone-900">Monthly Performance</h3>
              <span className="text-[11px] px-2 py-0.5 bg-orange-100 text-orange-800 rounded-full font-bold">
                Year {tableYear}
              </span>
            </div>
            <p className="text-[11px] text-stone-500">
              Click any month to instantly filter the entire Finance Tracker to that month
            </p>
          </div>

          {/* Year Switcher for Table */}
          <div className="flex items-center gap-1 bg-stone-50 p-1 rounded-xl border border-stone-200">
            <button
              onClick={() => setTableYear((prev) => prev - 1)}
              className="p-1.5 hover:bg-white text-stone-600 hover:text-stone-900 rounded-lg transition-colors"
              title="Previous Year"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <select
              value={tableYear}
              onChange={(e) => setTableYear(parseInt(e.target.value, 10))}
              className="bg-transparent text-xs font-black text-stone-900 px-2 py-0.5 focus:outline-none cursor-pointer"
            >
              {availableYears.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
            <button
              onClick={() => setTableYear((prev) => prev + 1)}
              className="p-1.5 hover:bg-white text-stone-600 hover:text-stone-900 rounded-lg transition-colors"
              title="Next Year"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-stone-50 text-[11px] font-bold uppercase tracking-wider text-stone-400 border-b border-stone-100">
                <th className="p-4">Month</th>
                <th className="p-4 text-right">Income</th>
                <th className="p-4 text-right">Expenses</th>
                <th className="p-4 text-right">Net Profit</th>
                <th className="p-4 text-right">Profit Margin</th>
                <th className="p-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-xs text-stone-800">
              {monthlyPerformanceRows.map((row) => (
                <tr
                  key={row.monthName}
                  onClick={() => handleSelectMonthRow(row.monthIndex)}
                  className={`cursor-pointer transition-colors group ${
                    row.isSelected
                      ? 'bg-orange-50/80 hover:bg-orange-100/70 border-l-4 border-l-orange-500 font-semibold'
                      : 'hover:bg-stone-50/80'
                  }`}
                  title={`Click to filter tracker to ${row.monthName} ${tableYear}`}
                >
                  <td className="p-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-stone-900 group-hover:text-orange-600 transition-colors">
                        {row.monthName}
                      </span>
                      {row.isSelected && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 bg-orange-500 text-white rounded-full">
                          <CheckCircle2 className="w-2.5 h-2.5" /> Viewing
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="p-4 text-right whitespace-nowrap font-bold text-emerald-600">
                    {formatNPR(row.income)}
                  </td>
                  <td className="p-4 text-right whitespace-nowrap font-bold text-stone-700">
                    {formatNPR(row.expenses)}
                  </td>
                  <td
                    className={`p-4 text-right whitespace-nowrap font-extrabold ${
                      row.netProfit >= 0 ? 'text-orange-600' : 'text-rose-600'
                    }`}
                  >
                    {formatNPR(row.netProfit)}
                  </td>
                  <td className="p-4 text-right whitespace-nowrap font-semibold text-stone-600">
                    {row.profitMargin !== null ? `${row.profitMargin.toFixed(1)}%` : '—'}
                  </td>
                  <td className="p-4 text-center whitespace-nowrap">
                    <span className="text-[11px] font-semibold text-stone-400 group-hover:text-orange-600 group-hover:underline transition-colors">
                      {row.isSelected ? 'Active Filter' : 'Click to View →'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-stone-100/80 text-xs font-black text-stone-900 border-t-2 border-stone-200">
                <td className="p-4 uppercase tracking-wider text-stone-600">Total / Annual</td>
                <td className="p-4 text-right text-emerald-700">
                  {formatNPR(tableAnnualTotals.income)}
                </td>
                <td className="p-4 text-right text-stone-800">
                  {formatNPR(tableAnnualTotals.expenses)}
                </td>
                <td
                  className={`p-4 text-right ${
                    tableAnnualTotals.netProfit >= 0 ? 'text-orange-600' : 'text-rose-600'
                  }`}
                >
                  {formatNPR(tableAnnualTotals.netProfit)}
                </td>
                <td className="p-4 text-right text-stone-900">
                  {tableAnnualTotals.profitMargin !== null
                    ? `${tableAnnualTotals.profitMargin.toFixed(1)}%`
                    : '—'}
                </td>
                <td className="p-4 text-center text-stone-400 font-bold text-[11px]">
                  {tableYear} Summary
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* ------------------------------------------------------- */}
      {/* 7. TRANSACTIONS SECTION & FILTERS                       */}
      {/* ------------------------------------------------------- */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-stone-900">
              Transactions ({sortedList.length})
            </h3>
            <p className="text-[11px] text-stone-500">
              Individual revenue and expense entries recorded for {periodLabel}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {/* Type Toggle Buttons */}
            <div className="inline-flex p-1 bg-stone-100 rounded-xl text-xs font-bold text-stone-700 w-full sm:w-auto justify-center">
              {(['All', 'Income', 'Expense'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTypeToggle(t)}
                  className={`px-3 py-1 rounded-lg transition-all ${
                    typeToggle === t ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-500 hover:text-stone-900'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {/* Sort Toggle */}
            <button
              onClick={() => setSortNewest(!sortNewest)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-stone-600 bg-stone-100 hover:bg-stone-200 rounded-xl transition-colors shrink-0"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>{sortNewest ? 'Newest First' : 'Oldest First'}</span>
            </button>
          </div>
        </div>

        {/* Transaction Table */}
        {sortedList.length === 0 ? (
          <EmptyState
            icon={<DollarSign className="w-6 h-6" />}
            title={`No Finance Records for ${periodLabel}`}
            description="There are no transactions matching this financial period and filter. Click below to add an entry."
            actionLabel="+ Add Entry"
            onAction={handleOpenAddModal}
          />
        ) : (
          <div className="bg-white rounded-3xl border border-stone-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-stone-50 text-[11px] font-bold uppercase tracking-wider text-stone-400 border-b border-stone-100">
                    <th className="p-4">Date</th>
                    <th className="p-4">Description</th>
                    <th className="p-4">Type</th>
                    <th className="p-4">Payment Method</th>
                    <th className="p-4 text-right">Amount (NPR)</th>
                    <th className="p-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-xs text-stone-800">
                  {sortedList.map((rec) => (
                    <tr key={rec.id} className="hover:bg-stone-50/80 transition-colors">
                      <td className="p-4 whitespace-nowrap font-medium text-stone-600">
                        {formatDate(rec.date)}
                      </td>
                      <td className="p-4 font-bold text-stone-900 max-w-xs">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span>{rec.description}</span>
                          {rec.orderId && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-orange-50 text-orange-700 border border-orange-200/80 rounded text-[10px] font-bold shrink-0">
                              📦 Order Sale
                            </span>
                          )}
                        </div>
                        {rec.type === 'Expense' && rec.expenseCategory && (
                          <span className="inline-block mt-0.5 px-2 py-0.5 bg-stone-100 text-stone-600 rounded text-[10px] font-semibold">
                            🏷️ {rec.expenseCategory}
                          </span>
                        )}
                        {rec.notes && (
                          <p className="text-[11px] font-normal text-stone-400 truncate mt-0.5">
                            {rec.notes}
                          </p>
                        )}
                      </td>
                      <td className="p-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            rec.type === 'Income'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : 'bg-rose-100 text-rose-800 border border-rose-200'
                          }`}
                        >
                          {rec.type === 'Income' ? '+' : '-'} {rec.type}
                        </span>
                      </td>
                      <td className="p-4 whitespace-nowrap font-semibold text-stone-600">
                        {rec.paymentMethod}
                      </td>
                      <td
                        className={`p-4 text-right font-black whitespace-nowrap text-sm ${
                          rec.type === 'Income' ? 'text-emerald-600' : 'text-stone-900'
                        }`}
                      >
                        {rec.type === 'Expense' ? `- ` : ''}
                        {formatNPR(rec.amount)}
                      </td>
                      <td className="p-4 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => handleOpenEditModal(rec)}
                            className="p-1.5 text-stone-500 hover:text-stone-900 hover:bg-stone-100 rounded-lg transition-colors"
                            title="Edit"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          {/* Restricted Delete for Team Members */}
                          {isAdmin ? (
                            <button
                              onClick={() => setDeletingId(rec.id!)}
                              className="p-1.5 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              title="Delete Record (Admin)"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <span
                              title="Deleting finance records requires Admin role"
                              className="p-1.5 text-stone-300 cursor-not-allowed"
                            >
                              <ShieldAlert className="w-3.5 h-3.5" />
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* ------------------------------------------------------- */}
      {/* 8. CREATE / EDIT TRANSACTION MODAL                     */}
      {/* ------------------------------------------------------- */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingRecord ? 'Edit Finance Entry' : 'Log New Finance Entry'}
        subtitle="Income or Expense record"
        icon={<DollarSign className="w-5 h-5 text-orange-600" />}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Type *</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as any)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              >
                <option value="Income">Income (+)</option>
                <option value="Expense">Expense (-)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Transaction Date *</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>

          {type === 'Expense' && (
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Expense Category *</label>
              <select
                value={expenseCategory}
                onChange={(e) => setExpenseCategory(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              >
                <option value="Raw Materials">Raw Materials</option>
                <option value="Packaging">Packaging</option>
                <option value="Marketing/Ads">Marketing/Ads</option>
                <option value="Delivery/Shipping">Delivery/Shipping</option>
                <option value="Tools & Equipment">Tools & Equipment</option>
                <option value="Rent/Utilities">Rent/Utilities</option>
                <option value="Platform/Software Fees">Platform/Software Fees</option>
                <option value="Other">Other</option>
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Description *</label>
            <input
              type="text"
              required
              placeholder="e.g. Order #1005 Payment or Resin Craft Materials"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Amount (NPR) *</label>
              <input
                type="number"
                min="1"
                step="any"
                required
                placeholder="e.g. 1500"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Payment Method</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as any)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-orange-500"
              >
                <option value="Online">Online (eSewa / Khalti / ConnectIPS)</option>
                <option value="Cash">Cash on Delivery</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Notes</label>
            <textarea
              rows={2}
              placeholder="Optional payment reference or transaction details..."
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
            {isSubmitting ? 'Saving...' : editingRecord ? 'Save Changes' : '+ Add Entry'}
          </button>
        </form>
      </Modal>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={!!deletingId}
        title="Delete Finance Record?"
        message="Are you sure you want to delete this finance entry? This will adjust computed profit totals."
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeletingId(null)}
      />
    </div>
  );
};

