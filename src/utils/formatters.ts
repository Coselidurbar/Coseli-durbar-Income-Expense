// Format Order Number with Prefix (e.g. 1 -> CD-001)
export function formatOrderNumber(num: number | string | undefined | null, prefix: string = 'CD-'): string {
  if (num === undefined || num === null || num === '') return `${prefix}000`;
  if (typeof num === 'string' && num.includes('-')) return num; // Already formatted string
  const numVal = typeof num === 'string' ? parseInt(num, 10) : num;
  if (isNaN(numVal)) return `${prefix}${num}`;
  return `${prefix}${String(numVal).padStart(3, '0')}`;
}

// Currency formatter for Nepali Rupee (NPR)
export function formatNPR(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || isNaN(amount)) {
    return 'Rs. 0';
  }
  const isNegative = amount < 0;
  const absVal = Math.abs(amount);
  
  // Format with integer comma separation for NPR or 2 decimal places if needed
  const formattedNumber = absVal.toLocaleString('en-IN', {
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  });

  return `${isNegative ? '-' : ''}Rs. ${formattedNumber}`;
}

// Profit calculation helper
export function calculateProfit(sellingPrice: number, materialCost: number): number {
  return (sellingPrice || 0) - (materialCost || 0);
}

// Profit Margin % calculation helper
export function calculateProfitMargin(sellingPrice: number, materialCost: number): number {
  if (!sellingPrice || sellingPrice <= 0) return 0;
  const profit = calculateProfit(sellingPrice, materialCost);
  return (profit / sellingPrice) * 100;
}

// Format date for display (e.g., 2026-08-04 -> Aug 4, 2026)
export function formatDate(dateVal: any): string {
  if (!dateVal) return '—';
  if (typeof dateVal === 'object') {
    if (typeof dateVal.toDate === 'function') {
      try {
        const d = dateVal.toDate();
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      } catch {
        return '—';
      }
    }
    if (typeof dateVal.seconds === 'number') {
      try {
        const d = new Date(dateVal.seconds * 1000);
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      } catch {
        return '—';
      }
    }
    if (dateVal instanceof Date) {
      return dateVal.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }
    return '—';
  }
  try {
    const date = new Date(dateVal);
    if (isNaN(date.getTime())) return String(dateVal);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return String(dateVal);
  }
}

// Get current YYYY-MM-DD
export function getTodayDateString(): string {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Month names list
export const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];
