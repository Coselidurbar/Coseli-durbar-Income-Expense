import React, { useState } from 'react';
import { 
  FinanceRecord, 
  OrderRecord, 
  ProductRecord, 
  DigitalGiftRecord, 
  GiftIdeaRecord, 
  MarketingOccasionRecord, 
  ActivityRecord,
  ReturnFeedbackRecord,
  GoalKPIRecord,
  ContentPlannerRecord,
  AppSettings,
  DashboardWidgetItem
} from '../../types';
import { getDashboardWidgets, getAlertThresholds } from '../../utils/settingsDefaults';
import { formatNPR, formatDate } from '../../utils/formatters';
import { 
  Plus, 
  Activity, 
  Calendar, 
  ChevronRight, 
  Sparkles, 
  Package,
  TrendingUp,
  TrendingDown,
  DollarSign,
  ShoppingBag,
  Clock,
  ArrowUpRight,
  AlertTriangle,
  Crown,
  Boxes,
  Award,
  Users
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  BarChart, 
  Bar, 
  PieChart, 
  Pie, 
  Cell, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend 
} from 'recharts';

interface DashboardViewProps {
  settings?: AppSettings;
  dashboardWidgets?: DashboardWidgetItem[];
  orders?: OrderRecord[];
  ordersList?: OrderRecord[];
  financeRecords?: FinanceRecord[];
  financeList?: FinanceRecord[];
  products?: ProductRecord[];
  productsList?: ProductRecord[];
  digitalGifts?: DigitalGiftRecord[];
  digitalGiftsList?: DigitalGiftRecord[];
  marketingOccasions?: MarketingOccasionRecord[];
  marketingList?: MarketingOccasionRecord[];
  activitiesList?: ActivityRecord[];
  activities?: ActivityRecord[];
  returnsList?: ReturnFeedbackRecord[];
  goalsKPIs?: GoalKPIRecord[];
  contentPlanner?: ContentPlannerRecord[];
  inventoryList?: any[];
  onOpenQuickAddOrder?: () => void;
  onOpenQuickAddFinance?: () => void;
  onOpenQuickAddGiftIdea?: () => void;
  onNavigate?: (tab: any, filter?: string) => void;
  onNavigateToTab?: (tab: any, filter?: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  settings,
  dashboardWidgets,
  orders = [],
  ordersList = [],
  financeRecords = [],
  financeList = [],
  products = [],
  productsList = [],
  digitalGifts = [],
  digitalGiftsList = [],
  marketingOccasions = [],
  marketingList = [],
  activitiesList = [],
  activities = [],
  returnsList = [],
  goalsKPIs = [],
  contentPlanner = [],
  inventoryList = [],
  onOpenQuickAddOrder,
  onOpenQuickAddFinance,
  onOpenQuickAddGiftIdea,
  onNavigate,
  onNavigateToTab,
}) => {
  const [timeFilter, setTimeFilter] = useState<'thisMonth' | 'allTime'>('thisMonth');
  const [leaderboardTime, setLeaderboardTime] = useState<'thisMonth' | 'thisYear' | 'allTime'>('thisMonth');
  const [leaderboardSort, setLeaderboardSort] = useState<'units' | 'revenue' | 'profit'>('revenue');

  // Load configured widgets & alert thresholds
  const alertThresholds = getAlertThresholds(settings);
  const widgetItems = (dashboardWidgets && dashboardWidgets.length > 0)
    ? [...dashboardWidgets].sort((a, b) => a.order - b.order)
    : getDashboardWidgets(settings);

  const visibleWidgets = widgetItems.filter((w) => w.visible !== false);

  const allOrders = (orders && orders.length > 0) ? orders : (ordersList || []);
  const allFinance = (financeRecords && financeRecords.length > 0) ? financeRecords : (financeList || []);
  const allProducts = (products && products.length > 0) ? products : (productsList || []);
  const allDigital = (digitalGifts && digitalGifts.length > 0) ? digitalGifts : (digitalGiftsList || []);
  const allMarketing = (marketingOccasions && marketingOccasions.length > 0) ? marketingOccasions : (marketingList || []);
  const allActivities = (activities && activities.length > 0) ? activities : (activitiesList || []);
  const safeReturns = returnsList || [];

  const navigate = (tab: string, filter?: string) => {
    if (onNavigate) onNavigate(tab, filter);
    if (onNavigateToTab) onNavigateToTab(tab, filter);
  };

  // Date math
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  const todayStr = new Date().toISOString().split('T')[0];

  // --- ALERTS STRIP COMPUTATION ---
  const overdueOrders = allOrders.filter(
    (o) => o.orderStatus !== 'Delivered' && o.deliveryDate && o.deliveryDate < todayStr
  );
  const lowStockItems = (inventoryList || []).filter(
    (i: any) => Number(i.currentStockQty) <= (Number(i.reorderLevel) || alertThresholds.lowStockBuffer)
  );
  const unpaidOrders = allOrders.filter((o) => o.paymentStatus === 'Unpaid');
  const totalUnpaidVal = unpaidOrders.reduce((sum, o) => sum + (Number(o.amount) || 0), 0);

  // --- EXPENSE BREAKDOWN BY CATEGORY PIE CHART ---
  const expenseCategoryTotals: Record<string, number> = {};
  allFinance
    .filter((f) => f.type === 'Expense')
    .forEach((f) => {
      const cat = f.expenseCategory || 'Other';
      const amt = Number(f.amount) || 0;
      expenseCategoryTotals[cat] = (expenseCategoryTotals[cat] || 0) + amt;
    });

  const expensePieColors: Record<string, string> = {
    'Raw Materials': '#EA580C',
    'Packaging': '#D97706',
    'Marketing/Ads': '#2563EB',
    'Delivery/Shipping': '#059669',
    'Tools & Equipment': '#7C3AED',
    'Rent/Utilities': '#DC2626',
    'Platform/Software Fees': '#0891B2',
    'Other': '#6B7280',
  };

  const expensePieData = Object.entries(expenseCategoryTotals)
    .map(([cat, val]) => ({
      name: cat,
      value: val,
      color: expensePieColors[cat] || '#6B7280',
    }))
    .filter((item) => item.value > 0);

  // --- BEST-SELLERS LEADERBOARD & SLOW MOVERS ---
  const filteredOrdersForLeaderboard = allOrders.filter((ord) => {
    if (!ord.orderDate) return false;
    const d = new Date(ord.orderDate);
    if (leaderboardTime === 'thisMonth') {
      return d.getFullYear() === currentYear && d.getMonth() === currentMonth;
    } else if (leaderboardTime === 'thisYear') {
      return d.getFullYear() === currentYear;
    }
    return true; // allTime
  });

  const leaderboardMap: Record<string, { units: number; revenue: number; cost: number; profit: number }> = {};

  filteredOrdersForLeaderboard.forEach((ord) => {
    const pkg = ord.productPackage || 'Custom Package';
    if (!leaderboardMap[pkg]) {
      leaderboardMap[pkg] = { units: 0, revenue: 0, cost: 0, profit: 0 };
    }

    const matchedProd = allProducts.find(
      (p) => p.productName.toLowerCase().trim() === pkg.toLowerCase().trim()
    );
    const unitCost = matchedProd ? Number(matchedProd.materialCost) || 0 : 0;

    leaderboardMap[pkg].units += 1;
    leaderboardMap[pkg].revenue += Number(ord.amount) || 0;
    leaderboardMap[pkg].cost += unitCost;
  });

  const totalLeaderboardRev = Object.values(leaderboardMap).reduce((sum, item) => sum + item.revenue, 0);

  const leaderboardList = Object.entries(leaderboardMap).map(([name, stat]) => {
    const profit = stat.revenue - stat.cost;
    const revPercent = totalLeaderboardRev > 0 ? (stat.revenue / totalLeaderboardRev) * 100 : 0;
    return {
      productName: name,
      unitsSold: stat.units,
      totalRevenue: stat.revenue,
      totalProfit: profit,
      revenueShare: revPercent,
    };
  });

  leaderboardList.sort((a, b) => {
    if (leaderboardSort === 'units') return b.unitsSold - a.unitsSold;
    if (leaderboardSort === 'profit') return b.totalProfit - a.totalProfit;
    return b.totalRevenue - a.totalRevenue;
  });

  // Slow Movers (Products with low/zero sales in last X days from alertThresholds)
  const slowMoverDaysLimit = alertThresholds.slowMoverDays || 60;
  const slowMoverCutoff = new Date(now.getTime() - slowMoverDaysLimit * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const recentOrdersForSlowMovers = allOrders.filter((o) => o.orderDate >= slowMoverCutoff);

  const slowMoversList = allProducts.filter((p) => {
    const count = recentOrdersForSlowMovers.filter(
      (o) => o.productPackage?.toLowerCase().trim() === p.productName.toLowerCase().trim()
    ).length;
    return count <= 1;
  });

  // Top Customers computation
  const customerMap: Record<string, { count: number; spend: number }> = {};
  allOrders.forEach((o) => {
    if (!o.customerName) return;
    const name = o.customerName.trim();
    if (!customerMap[name]) customerMap[name] = { count: 0, spend: 0 };
    customerMap[name].count += 1;
    customerMap[name].spend += Number(o.amount) || 0;
  });
  const topCustomersList = Object.entries(customerMap)
    .map(([name, data]) => ({ name, ...data }))
    .sort((a, b) => b.spend - a.spend)
    .slice(0, 6);

  // Filter finance records by timeframe
  const filteredFinance = allFinance.filter((item) => {
    if (timeFilter === 'allTime') return true;
    if (!item.date) return false;
    const d = new Date(item.date);
    return d.getFullYear() === currentYear && d.getMonth() === currentMonth;
  });

  // Calculate totals
  const totalIncome = filteredFinance
    .filter((f) => f.type === 'Income')
    .reduce((sum, f) => sum + (f.amount || 0), 0);

  const totalExpenses = filteredFinance
    .filter((f) => f.type === 'Expense')
    .reduce((sum, f) => sum + (f.amount || 0), 0);

  const totalRefunds = safeReturns.reduce((sum, r) => sum + (r.refundAmount || 0), 0);
  const netProfit = totalIncome - totalExpenses - totalRefunds;
  const profitMarginPct = totalIncome > 0 ? Math.min(100, Math.max(0, (netProfit / totalIncome) * 100)) : 0;

  // Monthly orders count
  const ordersThisMonth = allOrders.filter((o) => {
    if (!o.orderDate) return false;
    const d = new Date(o.orderDate);
    return d.getFullYear() === currentYear && d.getMonth() === currentMonth;
  }).length;

  // Pending / In-progress orders
  const pendingOrders = allOrders.filter((o) => o.orderStatus !== 'Delivered');

  // Upcoming undelivered
  const upcomingUndelivered = [...pendingOrders]
    .sort((a, b) => new Date(a.deliveryDate || '9999').getTime() - new Date(b.deliveryDate || '9999').getTime())
    .slice(0, 4);

  // Upcoming marketing
  const upcomingMarketing = [...allMarketing]
    .filter((m) => m.status !== 'Done')
    .slice(0, 3);

  // Monthly Trend Data
  const monthLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const lastMonthsData = [];

  for (let i = 3; i >= 0; i--) {
    const d = new Date(currentYear, currentMonth - i, 1);
    const yr = d.getFullYear();
    const mo = d.getMonth();
    const label = `${monthLabels[mo]}`;

    const inc = allFinance
      .filter((f) => {
        if (!f.date || f.type !== 'Income') return false;
        const fd = new Date(f.date);
        return fd.getFullYear() === yr && fd.getMonth() === mo;
      })
      .reduce((sum, f) => sum + (f.amount || 0), 0);

    const exp = allFinance
      .filter((f) => {
        if (!f.date || f.type !== 'Expense') return false;
        const fd = new Date(f.date);
        return fd.getFullYear() === yr && fd.getMonth() === mo;
      })
      .reduce((sum, f) => sum + (f.amount || 0), 0);

    lastMonthsData.push({
      month: label,
      Income: inc,
      Expenses: exp,
      NetProfit: inc - exp,
    });
  }

  // Revenue by Category / Item
  const categoryRevenueMap: { [cat: string]: number } = {};
  allOrders.forEach((ord) => {
    const pName = ord.productPackage || 'Custom Gifts';
    categoryRevenueMap[pName] = (categoryRevenueMap[pName] || 0) + (ord.amount || 0);
  });

  const categoryRevenueData = Object.entries(categoryRevenueMap)
    .map(([name, value]) => ({ name: name.length > 16 ? name.slice(0, 16) + '...' : name, Revenue: value }))
    .sort((a, b) => b.Revenue - a.Revenue)
    .slice(0, 5);

  const pendingStatusCount = allOrders.filter((o) => o.orderStatus === 'Pending').length;
  const inProgressStatusCount = allOrders.filter((o) => o.orderStatus === 'In Progress').length;
  const deliveredStatusCount = allOrders.filter((o) => o.orderStatus === 'Delivered').length;

  const orderStatusPieData = [
    { name: 'Delivered', value: deliveredStatusCount || 1, color: '#10b981' },
    { name: 'In Progress', value: inProgressStatusCount || 1, color: '#FF6D00' },
    { name: 'Pending', value: pendingStatusCount || 1, color: '#f59e0b' },
  ];

  // Helper function to render a specific widget by widgetId
  const renderWidgetContent = (widgetId: string) => {
    switch (widgetId) {
      case 'alertsStrip':
        if (overdueOrders.length === 0 && lowStockItems.length === 0 && unpaidOrders.length === 0) {
          return null;
        }
        return (
          <div key="alertsStrip" className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {overdueOrders.length > 0 && (
              <div
                onClick={() => navigate('orders', 'active')}
                className="bg-rose-50 border border-rose-200 p-3.5 rounded-2xl flex items-center justify-between cursor-pointer hover:bg-rose-100/80 transition"
              >
                <div className="flex items-center gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-rose-900">{overdueOrders.length} Overdue Order{overdueOrders.length > 1 ? 's' : ''}</p>
                    <p className="text-[10px] text-rose-700">Passed scheduled delivery date</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-rose-500" />
              </div>
            )}

            {lowStockItems.length > 0 && (
              <div
                onClick={() => navigate('inventory', 'lowStock')}
                className="bg-amber-50 border border-amber-200 p-3.5 rounded-2xl flex items-center justify-between cursor-pointer hover:bg-amber-100/80 transition"
              >
                <div className="flex items-center gap-2.5">
                  <Boxes className="w-4 h-4 text-amber-700 shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-amber-900">{lowStockItems.length} Low Stock Item{lowStockItems.length > 1 ? 's' : ''}</p>
                    <p className="text-[10px] text-amber-700">Reached reorder threshold ({alertThresholds.lowStockBuffer} units)</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-amber-600" />
              </div>
            )}

            {unpaidOrders.length > 0 && (
              <div
                onClick={() => navigate('orders')}
                className="bg-stone-900 border border-stone-800 p-3.5 rounded-2xl flex items-center justify-between cursor-pointer text-white hover:bg-black transition"
              >
                <div className="flex items-center gap-2.5">
                  <DollarSign className="w-4 h-4 text-amber-400 shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-white">{formatNPR(totalUnpaidVal)} Unpaid</p>
                    <p className="text-[10px] text-stone-400">{unpaidOrders.length} order{unpaidOrders.length > 1 ? 's' : ''} pending payment</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-amber-400" />
              </div>
            )}
          </div>
        );

      case 'kpiCards':
        return (
          <div key="kpiCards" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white p-5 rounded-3xl border border-stone-100 card-shadow flex flex-col justify-between">
              <div>
                <p className="text-stone-400 text-xs font-bold uppercase tracking-wider mb-1">Net Profit</p>
                <h3 className="text-2xl font-bold text-emerald-600">
                  <span className="npr-symbol">Rs.</span>{netProfit.toLocaleString('en-IN')}
                </h3>
              </div>
              <p className="text-[10px] text-stone-500 mt-2 font-medium">
                ↑ {profitMarginPct.toFixed(0)}% margin from revenue
              </p>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-stone-100 card-shadow flex flex-col justify-between">
              <div>
                <p className="text-stone-400 text-xs font-bold uppercase tracking-wider mb-1">Total Income</p>
                <h3 className="text-2xl font-bold text-stone-900">
                  <span className="npr-symbol">Rs.</span>{totalIncome.toLocaleString('en-IN')}
                </h3>
              </div>
              <p className="text-[10px] text-stone-500 mt-2 font-medium">
                Expenses: <span className="text-rose-600 font-bold">Rs. {totalExpenses.toLocaleString('en-IN')}</span>
              </p>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-stone-100 card-shadow flex flex-col justify-between">
              <div>
                <p className="text-stone-400 text-xs font-bold uppercase tracking-wider mb-1">Profit Margin</p>
                <h3 className="text-2xl font-bold text-stone-900">{profitMarginPct.toFixed(1)}%</h3>
              </div>
              <div className="w-full h-1.5 bg-stone-100 rounded-full mt-3 overflow-hidden">
                <div className="bg-[#FF6D00] h-full transition-all duration-500" style={{ width: `${Math.min(100, profitMarginPct)}%` }} />
              </div>
            </div>

            <div
              onClick={() => navigate('orders')}
              className="bg-white p-5 rounded-3xl border border-stone-100 card-shadow cursor-pointer hover:border-orange-200 transition-all flex flex-col justify-between"
            >
              <div>
                <p className="text-stone-400 text-xs font-bold uppercase tracking-wider mb-1">Active Orders</p>
                <h3 className="text-2xl font-bold text-stone-900">
                  {pendingOrders.length}{' '}
                  <span className="text-xs text-stone-400 font-semibold ml-1">In progress</span>
                </h3>
              </div>
              <p className="text-[10px] text-[#FF6D00] mt-2 font-bold flex items-center justify-between">
                <span>{ordersThisMonth} Orders Logged</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </p>
            </div>
          </div>
        );

      case 'incomeExpenseChart':
        return (
          <div key="incomeExpenseChart" className="bg-white rounded-3xl border border-stone-100 card-shadow flex flex-col overflow-hidden">
            <div className="p-6 border-b border-stone-100 flex items-center justify-between">
              <h4 className="font-bold text-stone-900 text-sm">Revenue vs Expense Trend</h4>
              <div className="flex gap-4 text-xs font-semibold">
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#FF6D00]" />
                  <span className="text-stone-700">Income</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-stone-300" />
                  <span className="text-stone-500">Expense</span>
                </div>
              </div>
            </div>

            <div className="p-6 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={lastMonthsData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#A8A29E' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#A8A29E' }} />
                  <Tooltip formatter={(val: any) => [`Rs. ${Number(val).toLocaleString('en-IN')}`, '']} />
                  <Bar dataKey="Expenses" fill="#E7E5E4" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Income" fill="#FF6D00" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        );

      case 'revenueCategoryChart':
        return (
          <div key="revenueCategoryChart" className="bg-white rounded-3xl border border-stone-100 card-shadow flex flex-col overflow-hidden p-6">
            <div className="pb-3 border-b border-stone-100 flex items-center justify-between">
              <h4 className="font-bold text-stone-900 text-sm">Revenue by Category / Package</h4>
              <span className="text-[10px] font-bold text-stone-500 bg-stone-100 px-2 py-0.5 rounded-full">Top Packages</span>
            </div>
            {categoryRevenueData.length === 0 ? (
              <p className="text-xs text-stone-400 italic py-12 text-center">No revenue logged yet.</p>
            ) : (
              <div className="h-60 w-full mt-3">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryRevenueData} layout="vertical" margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                    <XAxis type="number" tick={{ fontSize: 10, fill: '#A8A29E' }} />
                    <YAxis dataKey="name" type="category" tick={{ fontSize: 11, fill: '#44403C' }} width={120} />
                    <Tooltip formatter={(val: any) => [`Rs. ${Number(val).toLocaleString('en-IN')}`, 'Revenue']} />
                    <Bar dataKey="Revenue" fill="#FF6D00" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        );

      case 'orderStatusChart':
        return (
          <div key="orderStatusChart" className="bg-white rounded-3xl border border-stone-100 card-shadow flex flex-col overflow-hidden p-6">
            <div className="pb-3 border-b border-stone-100 flex items-center justify-between">
              <h4 className="font-bold text-stone-900 text-sm">Order Status Distribution</h4>
              <span className="text-[10px] font-bold text-stone-500 bg-stone-100 px-2 py-0.5 rounded-full">Pipeline</span>
            </div>
            <div className="h-52 w-full mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={orderStatusPieData} cx="50%" cy="50%" innerRadius={40} outerRadius={70} paddingAngle={3} dataKey="value">
                    {orderStatusPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val: any) => [`${val} Orders`, 'Count']} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-center gap-4 text-xs mt-2">
              {orderStatusPieData.map((item) => (
                <div key={item.name} className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="text-stone-700 font-medium">{item.name} ({item.value})</span>
                </div>
              ))}
            </div>
          </div>
        );

      case 'expenseBreakdownChart':
        return (
          <div key="expenseBreakdownChart" className="bg-white rounded-3xl border border-stone-200/80 p-6 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-stone-100">
                <h3 className="text-base font-bold text-stone-900">Expense Breakdown</h3>
                <span className="text-[10px] font-bold text-stone-500 bg-stone-100 px-2 py-0.5 rounded-full">By Category</span>
              </div>

              {expensePieData.length === 0 ? (
                <p className="text-xs text-stone-400 italic py-12 text-center">No expense entries logged yet.</p>
              ) : (
                <div className="h-56 w-full mt-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={expensePieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={40}
                        outerRadius={75}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {expensePieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val: any) => [`Rs. ${Number(val).toLocaleString('en-IN')}`, 'Amount']} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}

              <div className="space-y-1.5 mt-2">
                {expensePieData.map((item) => (
                  <div key={item.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="text-stone-700 font-medium">{item.name}</span>
                    </div>
                    <span className="font-bold text-stone-900">{formatNPR(item.value)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      case 'bestSellers':
        return (
          <div key="bestSellers" className="bg-white rounded-3xl border border-stone-200/80 p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <Crown className="w-5 h-5 text-amber-500" />
                <div>
                  <h3 className="text-base font-bold text-stone-900">Best-Sellers Leaderboard</h3>
                  <p className="text-[11px] text-stone-500">Ranked by revenue, volume & net profit generated</p>
                </div>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
                <div className="flex bg-stone-100 p-1 rounded-xl text-[11px]">
                  {(['thisMonth', 'thisYear', 'allTime'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setLeaderboardTime(t)}
                      className={`px-2.5 py-1 rounded-lg font-semibold transition cursor-pointer ${
                        leaderboardTime === t ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-500'
                      }`}
                    >
                      {t === 'thisMonth' ? 'This Month' : t === 'thisYear' ? 'This Year' : 'All Time'}
                    </button>
                  ))}
                </div>

                <select
                  value={leaderboardSort}
                  onChange={(e) => setLeaderboardSort(e.target.value as any)}
                  className="px-2.5 py-1 bg-stone-100 border border-stone-200 rounded-xl text-[11px] font-bold text-stone-700 focus:outline-none"
                >
                  <option value="revenue">Sort: Revenue</option>
                  <option value="units">Sort: Units Sold</option>
                  <option value="profit">Sort: Net Profit</option>
                </select>
              </div>
            </div>

            {leaderboardList.length === 0 ? (
              <p className="text-xs text-stone-400 italic py-6 text-center">No orders recorded in this timeframe.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="text-[10px] font-bold text-stone-400 uppercase tracking-wider border-b border-stone-100 pb-2">
                      <th className="py-2 px-3">Rank & Product</th>
                      <th className="py-2 px-3 text-center">Units Sold</th>
                      <th className="py-2 px-3 text-right">Total Revenue</th>
                      <th className="py-2 px-3 text-right">Net Profit</th>
                      <th className="py-2 px-3 text-right">% Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 text-xs">
                    {leaderboardList.map((item, idx) => {
                      const isTop1 = idx === 0;
                      return (
                        <tr
                          key={item.productName}
                          className={`transition ${
                            isTop1 ? 'bg-amber-50/70 font-bold' : 'hover:bg-stone-50'
                          }`}
                        >
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-2">
                              <span
                                className={`w-6 h-6 rounded-full flex items-center justify-center font-black text-[10px] ${
                                  isTop1
                                    ? 'bg-amber-400 text-amber-950 shadow-xs ring-2 ring-amber-300'
                                    : idx === 1
                                    ? 'bg-stone-200 text-stone-800'
                                    : 'bg-stone-100 text-stone-600'
                                }`}
                              >
                                #{idx + 1}
                              </span>
                              <span className="text-stone-900 truncate max-w-[160px]">
                                {item.productName}
                              </span>
                              {isTop1 && <Award className="w-3.5 h-3.5 text-amber-600 inline" />}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-center font-bold text-stone-800">{item.unitsSold}</td>
                          <td className="py-3 px-3 text-right font-extrabold text-stone-900">
                            {formatNPR(item.totalRevenue)}
                          </td>
                          <td className="py-3 px-3 text-right font-extrabold text-emerald-700">
                            {formatNPR(item.totalProfit)}
                          </td>
                          <td className="py-3 px-3 text-right text-stone-500 font-semibold">
                            {item.revenueShare.toFixed(1)}%
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );

      case 'slowMovers':
        return (
          <div key="slowMovers" className="bg-white rounded-3xl border border-stone-200/80 p-6 shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-amber-600" />
                <div>
                  <h3 className="text-base font-bold text-stone-900">Slow Movers Watchlist</h3>
                  <p className="text-[11px] text-stone-500">Low/Zero sales in last {alertThresholds.slowMoverDays || 60} days</p>
                </div>
              </div>
              <span className="text-xs font-bold px-2.5 py-1 bg-amber-100 text-amber-800 rounded-full">
                {slowMoversList.length} Product{slowMoversList.length === 1 ? '' : 's'}
              </span>
            </div>

            {slowMoversList.length === 0 ? (
              <p className="text-xs text-stone-400 italic py-4 text-center">All products have active recent sales!</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-1">
                {slowMoversList.map((p) => (
                  <div key={p.id} className="p-3 bg-amber-50/80 border border-amber-200/80 rounded-2xl flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-amber-950">{p.productName}</p>
                      <p className="text-[10px] text-amber-700 font-medium">Category: {p.category || 'General'}</p>
                    </div>
                    <span className="text-[10px] font-extrabold px-2 py-0.5 bg-amber-200 text-amber-900 rounded-lg">
                      Needs Promo
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      case 'topCustomers':
        return (
          <div key="topCustomers" className="bg-white rounded-3xl border border-stone-200/80 p-6 shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-orange-500" />
                <div>
                  <h3 className="text-base font-bold text-stone-900">Top Customers Leaderboard</h3>
                  <p className="text-[11px] text-stone-500">Highest spending clientele & repeat buyers</p>
                </div>
              </div>
            </div>

            {topCustomersList.length === 0 ? (
              <p className="text-xs text-stone-400 italic py-4 text-center">No customer order data logged yet.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
                {topCustomersList.map((c, idx) => (
                  <div key={c.name} className="flex items-center justify-between p-3.5 bg-stone-50 border border-stone-100 rounded-2xl">
                    <div className="flex items-center gap-3">
                      <span className="w-7 h-7 rounded-full bg-orange-100 text-[#FF6D00] font-black text-xs flex items-center justify-center shrink-0">
                        #{idx + 1}
                      </span>
                      <div>
                        <p className="text-xs font-bold text-stone-900">{c.name}</p>
                        <p className="text-[10px] text-stone-500">{c.count} Order{c.count > 1 ? 's' : ''}</p>
                      </div>
                    </div>
                    <p className="text-xs font-extrabold text-stone-900">{formatNPR(c.spend)}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      case 'quickAdd':
        return (
          <div key="quickAdd" className="bg-white rounded-3xl border border-stone-200/80 p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-stone-900">Quick Actions</h3>
              <p className="text-xs text-stone-500">Shortcuts to quickly create orders, log income/expenses & ideas</p>
            </div>
            <div className="flex flex-wrap gap-2.5 w-full sm:w-auto">
              {onOpenQuickAddOrder && (
                <button
                  onClick={onOpenQuickAddOrder}
                  className="flex-1 sm:flex-none bg-[#FF6D00] hover:bg-[#E66200] text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>New Order</span>
                </button>
              )}
              {onOpenQuickAddFinance && (
                <button
                  onClick={onOpenQuickAddFinance}
                  className="flex-1 sm:flex-none bg-stone-900 hover:bg-black text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Log Entry</span>
                </button>
              )}
              {onOpenQuickAddGiftIdea && (
                <button
                  onClick={onOpenQuickAddGiftIdea}
                  className="flex-1 sm:flex-none bg-stone-100 hover:bg-stone-200 text-stone-800 px-4 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-[#FF6D00]" />
                  <span>New Idea</span>
                </button>
              )}
            </div>
          </div>
        );

      case 'recentActivity':
        return (
          <div key="recentActivity" className="bg-white rounded-3xl border border-stone-100 card-shadow flex flex-col overflow-hidden">
            <div className="p-6 border-b border-stone-100 flex items-center justify-between">
              <h4 className="font-bold text-stone-900 text-sm">Recent Activity</h4>
              <span className="text-[10px] font-bold text-orange-600 bg-orange-50 px-2 py-0.5 rounded-full">
                Live Feed
              </span>
            </div>

            <div className="p-4 space-y-4 max-h-[280px] overflow-y-auto">
              {allActivities.length === 0 ? (
                <div className="space-y-3 py-2">
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center text-xs shrink-0">📦</div>
                    <div>
                      <p className="text-xs font-bold text-stone-900">Workspace Ready</p>
                      <p className="text-[10px] text-stone-500">Coseli Durbar system live • Just now</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-xs shrink-0">💰</div>
                    <div>
                      <p className="text-xs font-bold text-stone-900">Order Logs Synced</p>
                      <p className="text-[10px] text-stone-500">Realtime Firestore listener online</p>
                    </div>
                  </div>
                </div>
              ) : (
                allActivities.slice(0, 5).map((act, idx) => (
                  <div key={act.id || idx} className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-orange-50 text-[#FF6D00] flex items-center justify-center text-xs font-bold shrink-0">
                      {act.module?.[0] || '⚡'}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-stone-900">{act.text}</p>
                      <p className="text-[10px] text-stone-500">{act.userEmail} • {formatDate(act.timestamp || act.createdAt)}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        );

      case 'upcoming':
        return (
          <div key="upcoming" className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-3xl border border-stone-100 p-6 card-shadow space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase text-stone-400 tracking-wider">Upcoming Delivery</h4>
                <button onClick={() => navigate('orders')} className="text-xs text-[#FF6D00] font-bold">
                  View All
                </button>
              </div>

              {upcomingUndelivered.length === 0 ? (
                <p className="text-xs text-stone-400 italic py-2">No pending deliveries for today!</p>
              ) : (
                <div className="flex items-center justify-between bg-stone-50 p-3.5 rounded-2xl border border-stone-100">
                  <div className="flex gap-3 items-center">
                    <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-xs text-lg shrink-0">
                      📦
                    </div>
                    <div>
                      <p className="text-sm font-bold text-stone-900">{upcomingUndelivered[0].customerName}</p>
                      <p className="text-xs text-stone-500 truncate max-w-[180px]">
                        {upcomingUndelivered[0].productPackage}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-bold text-[#FF6D00]">Due Soon</p>
                    <p className="text-[10px] uppercase text-stone-400">{formatDate(upcomingUndelivered[0].deliveryDate)}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="bg-white rounded-3xl border border-stone-100 p-6 card-shadow space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase text-stone-400 tracking-wider">Marketing Campaign Focus</h4>
                <button onClick={() => navigate('marketingCalendar')} className="text-xs text-[#FF6D00] font-bold">
                  Calendar
                </button>
              </div>

              {upcomingMarketing.length === 0 ? (
                <div className="flex items-center justify-between bg-stone-50 p-3.5 rounded-2xl border border-stone-100">
                  <div className="flex gap-3 items-center">
                    <div className="w-10 h-10 bg-orange-50 rounded-xl flex items-center justify-center text-xl shrink-0">
                      💖
                    </div>
                    <div>
                      <p className="text-sm font-bold text-stone-900">Festival & Gift Campaigns</p>
                      <p className="text-xs text-stone-500">Promote: Personalized Bodhi Leaf Art</p>
                    </div>
                  </div>
                  <div className="bg-orange-100 text-[#FF6D00] text-[10px] font-bold px-3 py-1 rounded-full">
                    ACTIVE NOW
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between bg-stone-50 p-3.5 rounded-2xl border border-stone-100">
                  <div className="flex gap-3 items-center">
                    <div className="w-10 h-10 bg-orange-50 rounded-xl flex items-center justify-center text-xl shrink-0">
                      🎉
                    </div>
                    <div>
                      <p className="text-sm font-bold text-stone-900">{upcomingMarketing[0].occasion}</p>
                      <p className="text-xs text-stone-500">{upcomingMarketing[0].giftIdeasToPromote || 'Festive Hampers'}</p>
                    </div>
                  </div>
                  <div className="bg-orange-100 text-[#FF6D00] text-[10px] font-bold px-3 py-1 rounded-full">
                    {upcomingMarketing[0].dateNepal}
                  </div>
                </div>
              )}
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-6 pb-16 animate-in fade-in duration-200">
      {/* Top Header Row with Action Buttons */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-stone-900 tracking-tight">Command Center</h2>
          <p className="text-xs text-stone-500">Overview of Coseli Durbar sales, production & campaign pipeline</p>
        </div>

        <div className="flex gap-3 w-full sm:w-auto">
          {onOpenQuickAddOrder && (
            <button
              onClick={onOpenQuickAddOrder}
              className="flex-1 sm:flex-none bg-[#FF6D00] hover:bg-[#E66200] text-white px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>New Order</span>
            </button>
          )}

          {onOpenQuickAddFinance && (
            <button
              onClick={onOpenQuickAddFinance}
              className="flex-1 sm:flex-none bg-stone-900 hover:bg-stone-800 text-white px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Entry</span>
            </button>
          )}

          {onOpenQuickAddGiftIdea && (
            <button
              onClick={onOpenQuickAddGiftIdea}
              className="hidden md:flex bg-stone-100 hover:bg-stone-200 text-stone-800 px-4 py-2.5 rounded-xl text-xs font-bold items-center gap-1.5 transition-all"
            >
              <Sparkles className="w-4 h-4 text-[#FF6D00]" />
              <span>Idea</span>
            </button>
          )}
        </div>
      </div>

      {/* Render Configured Visible Widgets in Order */}
      {visibleWidgets.map((w) => renderWidgetContent(w.widgetId))}
    </div>
  );
};
