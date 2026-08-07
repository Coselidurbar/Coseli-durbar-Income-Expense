export type UserRole = 'Admin' | 'Team Member';

export type ExpenseCategory =
  | 'Raw Materials'
  | 'Packaging'
  | 'Marketing/Ads'
  | 'Delivery/Shipping'
  | 'Tools & Equipment'
  | 'Rent/Utilities'
  | 'Platform/Software Fees'
  | 'Other';

export interface UserProfile {
  uid: string;
  email: string;
  name: string;
  role: UserRole;
  createdAt: string;
}

export interface FinanceRecord {
  id?: string;
  date: string; // YYYY-MM-DD
  description: string;
  amount: number;
  type: 'Income' | 'Expense';
  expenseCategory?: ExpenseCategory | string;
  paymentMethod: 'Cash' | 'Online' | 'Bank Transfer' | string;
  notes?: string;
  orderId?: string;
  customFields?: Record<string, any>;
  createdAt?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface OrderRecord {
  id?: string;
  orderNumber: number;
  orderDate: string; // YYYY-MM-DD
  customerName: string;
  productPackage: string;
  amount: number;
  paymentStatus: 'Paid' | 'Unpaid' | string;
  orderStatus: 'Pending' | 'In Progress' | 'Delivered' | string;
  deliveryDate: string; // YYYY-MM-DD
  notes?: string;
  customFields?: Record<string, any>;
  createdAt?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface ProductRecord {
  id?: string;
  productName: string;
  category: string;
  materialCost: number;
  sellingPrice: number;
  notes?: string;
  customFields?: Record<string, any>;
  createdAt?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface DigitalGiftRecord {
  id?: string;
  giftType: string; // e.g. Birthday Website, Proposal Website, Anniversary Website
  packageTier: 'Basic' | 'Standard' | 'Premium' | string;
  features: string;
  price: number;
  deliveryTime: string;
  demoLink?: string;
  status: 'Ready' | 'Not Started' | 'In Progress' | string;
  customFields?: Record<string, any>;
  createdAt?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface GiftIdeaRecord {
  id?: string;
  name: string;
  category: 'Tangible' | 'Digital' | string;
  targetOccasion?: string;
  targetAudience?: string;
  estimatedCost?: number;
  sellingPrice?: number;
  status: 'Idea' | 'Testing' | 'Launched' | 'Rejected' | string;
  priority: 'High' | 'Medium' | 'Low' | string;
  notes?: string;
  customFields?: Record<string, any>;
  createdAt?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface MarketingOccasionRecord {
  id?: string;
  occasion: string;
  dateNepal: string; // Free text festival date e.g. "Feb 14", "Dashain (Oct)"
  giftIdeasToPromote?: string;
  status: 'Not Started' | 'Planning' | 'Live' | 'Done';
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface ContentPlannerRecord {
  id?: string;
  date: string; // YYYY-MM-DD
  contentType: 'Reel' | 'Post' | 'Story' | 'Ad';
  captionScript: string;
  hashtags?: string;
  productFeatured?: string;
  imageVideoReady: boolean;
  scheduled: boolean;
  posted: boolean;
  engagementNotes?: string;
  createdAt?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface ChecklistItemRecord {
  id?: string;
  priority: 'Low' | 'Medium' | 'High';
  task: string;
  category: string;
  targetTimeline?: string;
  status: 'Not Started' | 'In Progress' | 'Done';
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface CollaboratorRecord {
  id?: string;
  name: string;
  type: 'Influencer' | 'Partner' | 'Vendor' | 'Other' | string;
  contactInfo: string;
  niche?: string;
  collabIdea?: string;
  notes?: string;
  customFields?: Record<string, any>;
  createdAt?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface SupplierRecord {
  id?: string;
  supplierName: string;
  productService: string;
  contactPerson?: string;
  phoneEmail?: string;
  location?: string;
  leadTimeDays?: number;
  minOrderQty?: number;
  unitPrice?: number;
  paymentTerms?: string;
  rating?: number; // 1-5
  notes?: string;
  customFields?: Record<string, any>;
  createdAt?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface CustomerFeedbackRecord {
  id?: string;
  date: string; // YYYY-MM-DD
  customerName: string;
  orderNumber?: string;
  type: 'Return Request' | 'Customer Review' | 'Replacement' | string;
  rating?: number; // 1-5
  comment: string;
  refundAmount?: number;
  actionTaken?: string;
  status: 'Open' | 'In Progress' | 'Resolved' | string;
  customFields?: Record<string, any>;
  createdAt?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export type ReturnFeedbackRecord = CustomerFeedbackRecord;

export interface GoalKPIRecord {
  id?: string;
  metricName: string;
  currentValue: number;
  targetValue: number;
  unit: 'NPR' | 'Count' | '%' | string;
  targetDeadline?: string;
  status: 'On Track' | 'Behind' | 'Achieved' | string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface ActivityRecord {
  id?: string;
  module: string;
  text: string;
  userEmail: string;
  userName?: string;
  userRole?: string;
  action?: string;
  details?: string;
  timestamp: any;
}

export type ActivityLogRecord = ActivityRecord;

export interface InventoryRecord {
  id?: string;
  itemName: string;
  type: 'Raw Material' | 'Finished Product' | string;
  currentStockQty: number;
  unit: string;
  reorderLevel: number;
  linkedSupplierId?: string;
  linkedSupplierName?: string;
  lastRestockedDate?: string;
  notes?: string;
  customFields?: Record<string, any>;
  createdAt?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface CustomerRecord {
  id?: string;
  name: string;
  phone?: string;
  location?: string;
  preferredContactMethod?: 'WhatsApp' | 'Phone Call' | 'Instagram DM' | 'Email' | 'Other' | string;
  tags?: string[];
  notes?: string;
  customFields?: Record<string, any>;
  createdAt?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface TeamMemberConfig {
  email: string;
  name?: string;
  role: UserRole;
  addedAt?: string;
}

export interface TeamInviteRecord {
  id?: string;
  email: string;
  role: 'admin' | 'member';
  invitedAt: any;
  status: 'pending' | 'accepted' | 'revoked';
  invitedBy?: string;
}

export interface TeamMemberDoc {
  uid: string;
  email: string;
  displayName: string;
  role: 'admin' | 'member';
  createdAt: any;
}

export interface AlertThresholds {
  lowStockBuffer: number;
  overdueOrderDays: number;
  unpaidOrderDays: number;
  slowMoverDays: number;
  lowMarginPercent: number;
}

export interface StatusStageItem {
  id: string;
  label: string;
  color: string;
  order: number;
}

export interface DashboardWidgetItem {
  widgetId: string;
  label: string;
  visible: boolean;
  order: number;
}

export interface CustomFieldDef {
  fieldId: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'boolean' | 'select';
  required?: boolean;
  options?: string[];
  order: number;
}

export interface AppSettings {
  id?: string;
  businessName: string;
  tagline?: string;
  logoUrl?: string;
  orderPrefix: string;
  currencySymbol: string;
  phone?: string;
  email?: string;
  address?: string;
  instagramHandle?: string;
  facebookPage?: string;
  whatsAppNumber?: string;
  vatTaxNumber?: string;
  defaultTaxPercent?: number;
  defaultDeliveryFee?: number;
  invoiceTerms?: string;
  productCategories: string[];
  expenseCategories: string[];
  paymentMethods: string[];
  orderStatuses: string[];
  customerTags?: string[];
  taskCategories?: string[];
  unitsList?: string[];
  deliveryLocations?: { name: string; cost: number }[];
  hiddenModules?: string[];
  moduleCustomLabels?: Record<string, string>;
  alertThresholds?: AlertThresholds;
  statusStages?: Record<string, StatusStageItem[]>;
  dashboardWidgets?: DashboardWidgetItem[];
  customFields?: Record<string, CustomFieldDef[]>;
  teamMembers?: TeamMemberConfig[];
  updatedAt?: string;
  updatedBy?: string;
}

export type ModuleTab =
  | 'dashboard'
  | 'finance'
  | 'orders'
  | 'products'
  | 'digitalGifts'
  | 'giftIdeas'
  | 'marketingCalendar'
  | 'contentPlanner'
  | 'checklist'
  | 'collaborators'
  | 'suppliers'
  | 'returnsFeedback'
  | 'goals'
  | 'inventory'
  | 'customers'
  | 'reports'
  | 'settings';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}
