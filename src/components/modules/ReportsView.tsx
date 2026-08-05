import React, { useState, useMemo } from 'react';
import { FinanceRecord, OrderRecord, ProductRecord } from '../../types';
import { formatNPR, formatDate, formatOrderNumber, getTodayDateString } from '../../utils/formatters';
import {
  FileSpreadsheet,
  Download,
  Calendar,
  TrendingUp,
  TrendingDown,
  DollarSign,
  PieChart,
  ShoppingBag,
  Award,
  Filter,
} from 'lucide-react';

interface ReportsViewProps {
  financeRecords: FinanceRecord[];
  orders: OrderRecord[];
  products: ProductRecord[];
}

export function ReportsView({ financeRecords = [], orders = [], products = [] }: ReportsViewProps) {
  // Date Range state
  const today = getTodayDateString();
  const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];

  const [startDate, setStartDate] = useState(firstDayOfMonth);
  const [endDate, setEndDate] = useState(today);
  const [activePreset, setActivePreset] = useState<'This Month' | 'Last 30 Days' | 'This Year' | 'All Time'>('This Month');

  // Handle Date Presets
  const handlePresetChange = (preset: 'This Month' | 'Last 30 Days' | 'This Year' | 'All Time') => {
    setActivePreset(preset);
    const now = new Date();

    if (preset === 'This Month') {
      const start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
      setStartDate(start);
      setEndDate(getTodayDateString());
    } else if (preset === 'Last 30 Days') {
      const past = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      setStartDate(past);
      setEndDate(getTodayDateString());
    } else if (preset === 'This Year') {
      const startYear = new Date(now.getFullYear(), 0, 1).toISOString().split('T')[0];
      setStartDate(startYear);
      setEndDate(getTodayDateString());
    } else if (preset === 'All Time') {
      setStartDate('2020-01-01');
      setEndDate(getTodayDateString());
    }
  };

  // Filter Data by Date Range
  const filteredFinance = useMemo(() => {
    return financeRecords.filter((f) => f.date >= startDate && f.date <= endDate);
  }, [financeRecords, startDate, endDate]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => o.orderDate >= startDate && o.orderDate <= endDate);
  }, [orders, startDate, endDate]);

  // Compute P&L Metrics
  const pnlData = useMemo(() => {
    // Income from Finance entries + Paid Orders
    const directIncome = filteredFinance.filter((f) => f.type === 'Income').reduce((sum, f) => sum + (Number(f.amount) || 0), 0);
    const ordersIncome = filteredOrders.filter((o) => o.paymentStatus === 'Paid').reduce((sum, o) => sum + (Number(o.amount) || 0), 0);
    const totalIncome = Math.max(directIncome, ordersIncome);

    // Expenses by Category
    const categoryTotals: Record<string, number> = {
      'Raw Materials': 0,
      'Packaging': 0,
      'Marketing/Ads': 0,
      'Delivery/Shipping': 0,
      'Tools & Equipment': 0,
      'Rent/Utilities': 0,
      'Platform/Software Fees': 0,
      'Other': 0,
    };

    let totalExpense = 0;
    filteredFinance
      .filter((f) => f.type === 'Expense')
      .forEach((f) => {
        const amt = Number(f.amount) || 0;
        totalExpense += amt;
        const cat = f.expenseCategory || 'Other';
        categoryTotals[cat] = (categoryTotals[cat] || 0) + amt;
      });

    const netProfit = totalIncome - totalExpense;
    const marginPercent = totalIncome > 0 ? (netProfit / totalIncome) * 100 : 0;

    return {
      totalIncome,
      totalExpense,
      categoryTotals,
      netProfit,
      marginPercent,
    };
  }, [filteredFinance, filteredOrders]);

  // Best Sellers Calculations
  const bestSellersData = useMemo(() => {
    const productStats: Record<string, { units: number; revenue: number; cost: number; profit: number }> = {};

    filteredOrders.forEach((ord) => {
      const pkgName = ord.productPackage || 'Custom Package';
      if (!productStats[pkgName]) {
        productStats[pkgName] = { units: 0, revenue: 0, cost: 0, profit: 0 };
      }

      // Find matching product cost
      const matchedProd = products.find(
        (p) => p.productName.toLowerCase().trim() === pkgName.toLowerCase().trim()
      );
      const unitCost = matchedProd ? Number(matchedProd.materialCost) || 0 : 0;

      productStats[pkgName].units += 1;
      productStats[pkgName].revenue += Number(ord.amount) || 0;
      productStats[pkgName].cost += unitCost;
    });

    const totalRev = Object.values(productStats).reduce((sum, p) => sum + p.revenue, 0);

    const list = Object.entries(productStats).map(([name, stat]) => {
      const profit = stat.revenue - stat.cost;
      const share = totalRev > 0 ? (stat.revenue / totalRev) * 100 : 0;
      return {
        productName: name,
        unitsSold: stat.units,
        totalRevenue: stat.revenue,
        totalCost: stat.cost,
        totalProfit: profit,
        revenueShare: share,
      };
    });

    return list.sort((a, b) => b.totalRevenue - a.totalRevenue);
  }, [filteredOrders, products]);

  // --- CSV Export Helper ---
  const downloadCSV = (filename: string, rows: (string | number)[][]) => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      rows.map((row) => row.map((val) => `"${String(val).replace(/"/g, '""')}"`).join(',')).join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export P&L CSV
  const handleExportPnL = () => {
    const rows = [
      ['Coseli Durbar - Profit & Loss Statement'],
      [`Date Range: ${startDate} to ${endDate}`],
      [''],
      ['Metric', 'Amount (NPR)'],
      ['Total Income', pnlData.totalIncome],
      ['Total Expenses', pnlData.totalExpense],
      ['Net Profit', pnlData.netProfit],
      ['Profit Margin %', `${pnlData.marginPercent.toFixed(1)}%`],
      [''],
      ['Expense Category Breakdown', 'Amount (NPR)'],
    ];

    Object.entries(pnlData.categoryTotals).forEach(([cat, val]) => {
      rows.push([cat, val]);
    });

    downloadCSV(`coseli-durbar-pnl-${startDate}-to-${endDate}.csv`, rows);
  };

  // Export Order History CSV
  const handleExportOrders = () => {
    const rows: (string | number)[][] = [
      ['Order #', 'Order Date', 'Customer Name', 'Product Package', 'Amount (NPR)', 'Payment Status', 'Order Status', 'Delivery Date'],
    ];

    filteredOrders.forEach((o) => {
      rows.push([
        formatOrderNumber(o.orderNumber),
        o.orderDate,
        o.customerName,
        o.productPackage,
        o.amount,
        o.paymentStatus,
        o.orderStatus,
        o.deliveryDate,
      ]);
    });

    downloadCSV(`coseli-durbar-orders-${startDate}-to-${endDate}.csv`, rows);
  };

  // Export Best Sellers CSV
  const handleExportBestSellers = () => {
    const rows: (string | number)[][] = [
      ['Rank', 'Product Name', 'Units Sold', 'Total Revenue (NPR)', 'Total Profit (NPR)', '% of Total Sales'],
    ];

    bestSellersData.forEach((item, idx) => {
      rows.push([
        idx + 1,
        item.productName,
        item.unitsSold,
        item.totalRevenue,
        item.totalProfit,
        `${item.revenueShare.toFixed(1)}%`,
      ]);
    });

    downloadCSV(`coseli-durbar-bestsellers-${startDate}-to-${endDate}.csv`, rows);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-stone-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-emerald-100 text-emerald-800 rounded-xl">
              <FileSpreadsheet className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-stone-900">Reports & CSV Export</h1>
          </div>
          <p className="text-xs text-stone-500 mt-1">
            Generate financial P&L statements, order history logs & best-sellers reports
          </p>
        </div>

        {/* Date Presets */}
        <div className="flex flex-wrap items-center gap-1.5 bg-stone-100 p-1.5 rounded-2xl">
          {(['This Month', 'Last 30 Days', 'This Year', 'All Time'] as const).map((preset) => (
            <button
              key={preset}
              onClick={() => handlePresetChange(preset)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                activePreset === preset
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              {preset}
            </button>
          ))}
        </div>
      </div>

      {/* Date Range Selector Strip */}
      <div className="flex flex-col sm:flex-row items-center gap-4 bg-white p-4 rounded-2xl border border-stone-200/80">
        <div className="flex items-center gap-2 text-xs font-bold text-stone-700">
          <Calendar className="w-4 h-4 text-orange-600" />
          <span>Select Date Range:</span>
        </div>

        <div className="flex items-center gap-2 flex-1">
          <input
            type="date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setActivePreset('All Time');
            }}
            className="px-3 py-1.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-orange-500 focus:outline-none"
          />
          <span className="text-stone-400 font-bold text-xs">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setActivePreset('All Time');
            }}
            className="px-3 py-1.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-orange-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Report Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 1. Profit & Loss Summary Card */}
        <div className="bg-white p-6 rounded-3xl border border-stone-200/80 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="p-2.5 bg-emerald-100 text-emerald-800 rounded-2xl">
                <DollarSign className="w-5 h-5" />
              </span>
              <button
                onClick={handleExportPnL}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export P&L CSV</span>
              </button>
            </div>

            <h3 className="text-base font-bold text-stone-900">Profit & Loss Summary</h3>
            <p className="text-xs text-stone-500 mb-4">Net profit margin breakdown across selected dates</p>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between p-2.5 bg-stone-50 rounded-xl">
                <span className="font-semibold text-stone-600">Total Revenue / Income</span>
                <span className="font-extrabold text-stone-900">{formatNPR(pnlData.totalIncome)}</span>
              </div>

              <div className="flex items-center justify-between p-2.5 bg-stone-50 rounded-xl">
                <span className="font-semibold text-stone-600">Total Expenses</span>
                <span className="font-extrabold text-rose-700">{formatNPR(pnlData.totalExpense)}</span>
              </div>

              <div className="flex items-center justify-between p-3 bg-emerald-50 rounded-xl border border-emerald-200">
                <span className="font-extrabold text-emerald-900">Net Profit</span>
                <span className="font-black text-emerald-900 text-sm">{formatNPR(pnlData.netProfit)}</span>
              </div>

              <div className="flex items-center justify-between text-[11px] text-stone-500 pt-1">
                <span>Profit Margin %:</span>
                <span className="font-bold text-stone-800">{pnlData.marginPercent.toFixed(1)}%</span>
              </div>
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-stone-100 text-[10px] text-stone-400">
            Includes all income and categorized expenses between {formatDate(startDate)} & {formatDate(endDate)}.
          </div>
        </div>

        {/* 2. Order History Report Card */}
        <div className="bg-white p-6 rounded-3xl border border-stone-200/80 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="p-2.5 bg-orange-100 text-orange-800 rounded-2xl">
                <ShoppingBag className="w-5 h-5" />
              </span>
              <button
                onClick={handleExportOrders}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Orders CSV</span>
              </button>
            </div>

            <h3 className="text-base font-bold text-stone-900">Order History Log</h3>
            <p className="text-xs text-stone-500 mb-4">Complete detailed record of customer orders</p>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between p-2.5 bg-stone-50 rounded-xl">
                <span className="font-semibold text-stone-600">Total Orders Placed</span>
                <span className="font-extrabold text-stone-900">{filteredOrders.length}</span>
              </div>

              <div className="flex items-center justify-between p-2.5 bg-stone-50 rounded-xl">
                <span className="font-semibold text-stone-600">Delivered Orders</span>
                <span className="font-extrabold text-emerald-700">
                  {filteredOrders.filter((o) => o.orderStatus === 'Delivered').length}
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 bg-stone-50 rounded-xl">
                <span className="font-semibold text-stone-600">Paid Orders Amount</span>
                <span className="font-extrabold text-stone-900">
                  {formatNPR(
                    filteredOrders
                      .filter((o) => o.paymentStatus === 'Paid')
                      .reduce((sum, o) => sum + (Number(o.amount) || 0), 0)
                  )}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-stone-100 text-[10px] text-stone-400">
            Export includes order numbers, delivery statuses, payment states & customer names.
          </div>
        </div>

        {/* 3. Best Sellers Report Card */}
        <div className="bg-white p-6 rounded-3xl border border-stone-200/80 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="p-2.5 bg-amber-100 text-amber-800 rounded-2xl">
                <Award className="w-5 h-5" />
              </span>
              <button
                onClick={handleExportBestSellers}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Best-Sellers</span>
              </button>
            </div>

            <h3 className="text-base font-bold text-stone-900">Best-Sellers Ranking</h3>
            <p className="text-xs text-stone-500 mb-4">Product revenue share and profit volume ranking</p>

            <div className="space-y-2 text-xs">
              {bestSellersData.slice(0, 3).map((item, idx) => (
                <div key={item.productName} className="flex items-center justify-between p-2 bg-stone-50 rounded-xl text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-amber-200 text-amber-950 font-bold text-[10px] flex items-center justify-center">
                      #{idx + 1}
                    </span>
                    <span className="font-bold text-stone-900 truncate max-w-[120px]">{item.productName}</span>
                  </div>
                  <span className="font-extrabold text-stone-900">{formatNPR(item.totalRevenue)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-stone-100 text-[10px] text-stone-400">
            Export includes units sold, gross revenue, material costs & net profit per item.
          </div>
        </div>
      </div>
    </div>
  );
}
