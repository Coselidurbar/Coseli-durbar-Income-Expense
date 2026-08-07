import { AlertThresholds, StatusStageItem, DashboardWidgetItem, CustomFieldDef, AppSettings } from '../types';

export const DEFAULT_ALERT_THRESHOLDS: AlertThresholds = {
  lowStockBuffer: 5,
  overdueOrderDays: 0,
  unpaidOrderDays: 3,
  slowMoverDays: 60,
  lowMarginPercent: 20,
};

export const DEFAULT_STATUS_STAGES: Record<string, StatusStageItem[]> = {
  orderStatus: [
    { id: 'Pending', label: 'Pending', color: '#f59e0b', order: 0 },
    { id: 'In Progress', label: 'In Progress', color: '#3b82f6', order: 1 },
    { id: 'Delivered', label: 'Delivered', color: '#10b981', order: 2 },
    { id: 'Cancelled', label: 'Cancelled', color: '#ef4444', order: 3 },
  ],
  paymentStatus: [
    { id: 'Paid', label: 'Paid', color: '#10b981', order: 0 },
    { id: 'Unpaid', label: 'Unpaid', color: '#f59e0b', order: 1 },
    { id: 'Partially Paid', label: 'Partially Paid', color: '#8b5cf6', order: 2 },
    { id: 'Refunded', label: 'Refunded', color: '#6b7280', order: 3 },
  ],
  contentPlannerTypes: [
    { id: 'Reel', label: 'Reel', color: '#ec4899', order: 0 },
    { id: 'Post', label: 'Post', color: '#3b82f6', order: 1 },
    { id: 'Story', label: 'Story', color: '#8b5cf6', order: 2 },
    { id: 'Ad', label: 'Ad', color: '#f59e0b', order: 3 },
  ],
  checklistStatus: [
    { id: 'Not Started', label: 'Not Started', color: '#6b7280', order: 0 },
    { id: 'In Progress', label: 'In Progress', color: '#3b82f6', order: 1 },
    { id: 'Done', label: 'Done', color: '#10b981', order: 2 },
  ],
  digitalGiftTiers: [
    { id: 'Basic', label: 'Basic', color: '#6b7280', order: 0 },
    { id: 'Standard', label: 'Standard', color: '#3b82f6', order: 1 },
    { id: 'Premium', label: 'Premium', color: '#f59e0b', order: 2 },
  ],
  giftIdeaStatus: [
    { id: 'Idea', label: 'Idea', color: '#8b5cf6', order: 0 },
    { id: 'Testing', label: 'Testing', color: '#f59e0b', order: 1 },
    { id: 'Launched', label: 'Launched', color: '#10b981', order: 2 },
    { id: 'Rejected', label: 'Rejected', color: '#ef4444', order: 3 },
  ],
  returnsStatus: [
    { id: 'Open', label: 'Open', color: '#ef4444', order: 0 },
    { id: 'Resolved', label: 'Resolved', color: '#10b981', order: 1 },
  ],
};

export const DEFAULT_DASHBOARD_WIDGETS: DashboardWidgetItem[] = [
  { widgetId: 'alertsStrip', label: 'Alerts & Action Strip', visible: true, order: 0 },
  { widgetId: 'kpiCards', label: 'KPI Summary Cards', visible: true, order: 1 },
  { widgetId: 'incomeExpenseChart', label: 'Income vs Expense Line Chart', visible: true, order: 2 },
  { widgetId: 'revenueCategoryChart', label: 'Revenue by Category Bar Chart', visible: true, order: 3 },
  { widgetId: 'orderStatusChart', label: 'Order Status Distribution', visible: true, order: 4 },
  { widgetId: 'expenseBreakdownChart', label: 'Expense Breakdown Pie Chart', visible: true, order: 5 },
  { widgetId: 'bestSellers', label: 'Best-Sellers Leaderboard', visible: true, order: 6 },
  { widgetId: 'slowMovers', label: 'Slow Movers Watchlist', visible: true, order: 7 },
  { widgetId: 'topCustomers', label: 'Top Customers Leaderboard', visible: true, order: 8 },
  { widgetId: 'quickAdd', label: 'Quick-Add Buttons', visible: true, order: 9 },
  { widgetId: 'recentActivity', label: 'Recent Activity Feed', visible: true, order: 10 },
  { widgetId: 'upcoming', label: 'Upcoming Deliveries & Campaigns', visible: true, order: 11 },
];

export const DEFAULT_CUSTOM_FIELDS: Record<string, CustomFieldDef[]> = {
  orders: [],
  products: [],
  customers: [],
  inventory: [],
  giftIdeas: [],
  digitalGifts: [],
  suppliers: [],
  collaborators: [],
};

export function getAlertThresholds(settings?: AppSettings): AlertThresholds {
  return {
    lowStockBuffer: Number(settings?.alertThresholds?.lowStockBuffer ?? DEFAULT_ALERT_THRESHOLDS.lowStockBuffer),
    overdueOrderDays: Number(settings?.alertThresholds?.overdueOrderDays ?? DEFAULT_ALERT_THRESHOLDS.overdueOrderDays),
    unpaidOrderDays: Number(settings?.alertThresholds?.unpaidOrderDays ?? DEFAULT_ALERT_THRESHOLDS.unpaidOrderDays),
    slowMoverDays: Number(settings?.alertThresholds?.slowMoverDays ?? DEFAULT_ALERT_THRESHOLDS.slowMoverDays),
    lowMarginPercent: Number(settings?.alertThresholds?.lowMarginPercent ?? DEFAULT_ALERT_THRESHOLDS.lowMarginPercent),
  };
}

export function getStatusStages(settings?: AppSettings, key?: string): StatusStageItem[] {
  if (!key) return [];
  const stages = settings?.statusStages?.[key] || DEFAULT_STATUS_STAGES[key] || [];
  return [...stages].sort((a, b) => a.order - b.order);
}

export function getDashboardWidgets(settings?: AppSettings): DashboardWidgetItem[] {
  const customList = settings?.dashboardWidgets;
  if (!customList || customList.length === 0) {
    return DEFAULT_DASHBOARD_WIDGETS;
  }
  
  // Merge missing default widgets if any new widget exists
  const list = [...customList];
  DEFAULT_DASHBOARD_WIDGETS.forEach((dw) => {
    if (!list.some((w) => w.widgetId === dw.widgetId)) {
      list.push(dw);
    }
  });

  return list.sort((a, b) => a.order - b.order);
}

export function getCustomFields(settings?: AppSettings, moduleKey?: string): CustomFieldDef[] {
  if (!moduleKey) return [];
  const fields = settings?.customFields?.[moduleKey] || [];
  return [...fields].sort((a, b) => a.order - b.order);
}
