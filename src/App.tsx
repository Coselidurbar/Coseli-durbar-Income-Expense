import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { db, logActivity, DEFAULT_BUSINESS_ID, handleFirestoreError, OperationType } from './lib/firebase';
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, serverTimestamp, query, orderBy, limit, setDoc } from 'firebase/firestore';
import { useAuth } from './context/AuthContext';
import { seedDatabaseIfEmpty } from './utils/seedData';
import { formatDate } from './utils/formatters';
import {
  FinanceRecord,
  OrderRecord,
  ProductRecord,
  DigitalGiftRecord,
  GiftIdeaRecord,
  MarketingOccasionRecord,
  ContentPlannerRecord,
  ChecklistItemRecord,
  CollaboratorRecord,
  SupplierRecord,
  CustomerFeedbackRecord,
  GoalKPIRecord,
  ActivityRecord,
} from './types';

// UI Components
import { AuthScreen } from './components/common/AuthScreen';
import { AccessDenied } from './components/common/AccessDenied';
import { Navbar } from './components/common/Navbar';
import { Sidebar } from './components/common/Sidebar';
import { MobileNav } from './components/common/MobileNav';
import { MobileQuickAdd } from './components/common/MobileQuickAdd';
import { Toast } from './components/common/Toast';
import { Modal } from './components/common/Modal';

// Module Views
import { DashboardView } from './components/modules/DashboardView';
import { FinanceView } from './components/modules/FinanceView';
import { OrderLogView } from './components/modules/OrderLogView';
import { ProductsView } from './components/modules/ProductsView';
import { DigitalGiftsView } from './components/modules/DigitalGiftsView';
import { GiftIdeasView } from './components/modules/GiftIdeasView';
import { MarketingCalendarView } from './components/modules/MarketingCalendarView';
import { ContentPlannerView } from './components/modules/ContentPlannerView';
import { MasterChecklistView } from './components/modules/MasterChecklistView';
import { CollaboratorsView } from './components/modules/CollaboratorsView';
import { SupplierTrackerView } from './components/modules/SupplierTrackerView';
import { ReturnsFeedbackView } from './components/modules/ReturnsFeedbackView';
import { GoalsKPIsView } from './components/modules/GoalsKPIsView';
import { InventoryView } from './components/modules/InventoryView';
import { CustomersView } from './components/modules/CustomersView';
import { ReportsView } from './components/modules/ReportsView';
import { SettingsView } from './components/modules/SettingsView';
import { Activity, Clock } from 'lucide-react';

export default function App() {
  const { currentUser: user, userProfile, hasTeamAccess, loading: authLoading } = useAuth();

  // Navigation State
  const [activeTab, setActiveTab] = useState('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [autoOpenModalTab, setAutoOpenModalTab] = useState<string | null>(null);

  // Left Sidebar Open/Hide State (persisted in localStorage)
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      if (window.innerWidth < 768) {
        return false;
      }
      try {
        const saved = localStorage.getItem('coseli_sidebar_open');
        if (saved !== null) {
          return saved === 'true';
        }
      } catch (e) {
        // ignore
      }
      return true;
    }
    return true;
  });

  const toggleSidebar = useCallback(() => {
    setIsSidebarOpen((prev) => {
      const next = !prev;
      setTimeout(() => {
        try {
          localStorage.setItem('coseli_sidebar_open', String(next));
        } catch (e) {
          // ignore
        }
      }, 0);
      return next;
    });
  }, []);

  const closeSidebar = useCallback(() => {
    setIsSidebarOpen(false);
  }, []);

  const handleTabChange = useCallback((tab: string) => {
    setActiveTab(tab);
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
  }, []);

  const handleQuickAddAction = (tabId: string) => {
    setActiveTab(tabId);
    setAutoOpenModalTab(tabId);
  };

  // Toast Notification State
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Modals
  const [isActivityDrawerOpen, setIsActivityDrawerOpen] = useState(false);

  // Firestore Data Collections State
  const [financeRecords, setFinanceRecords] = useState<FinanceRecord[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [digitalGifts, setDigitalGifts] = useState<DigitalGiftRecord[]>([]);
  const [giftIdeas, setGiftIdeas] = useState<GiftIdeaRecord[]>([]);
  const [marketingOccasions, setMarketingOccasions] = useState<MarketingOccasionRecord[]>([]);
  const [contentPlanner, setContentPlanner] = useState<ContentPlannerRecord[]>([]);
  const [checklist, setChecklist] = useState<ChecklistItemRecord[]>([]);
  const [collaborators, setCollaborators] = useState<CollaboratorRecord[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierRecord[]>([]);
  const [customerFeedback, setCustomerFeedback] = useState<CustomerFeedbackRecord[]>([]);
  const [goalsKPIs, setGoalsKPIs] = useState<GoalKPIRecord[]>([]);
  const [activities, setActivities] = useState<ActivityRecord[]>([]);
  const [inventory, setInventory] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [appSettings, setAppSettings] = useState<any>({
    businessName: 'Coseli Durbar',
    orderPrefix: 'CD-',
    currencySymbol: 'Rs.',
    productCategories: ['Gift Boxes', 'Website Gifts', 'Traditional Crafts', 'Custom Combos', 'Leaf Art', 'Keychains', 'Lockets'],
    expenseCategories: ['Raw Materials', 'Packaging', 'Marketing/Ads', 'Delivery/Shipping', 'Tools & Equipment', 'Rent/Utilities', 'Platform/Software Fees', 'Other'],
    paymentMethods: ['eSewa', 'Khalti', 'Bank Transfer', 'Cash on Delivery'],
    orderStatuses: ['Pending', 'In Progress', 'Delivered'],
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  // Seed database once user is authenticated
  useEffect(() => {
    if (db && user) {
      seedDatabaseIfEmpty(user.email || 'coselidurbar@gmail.com');
    }
  }, [user]);

  // Real-time Firestore Subscriptions for Shared Team Workspace
  useEffect(() => {
    if (!db || !user || !hasTeamAccess) return;

    const bizId = DEFAULT_BUSINESS_ID;

    // Helper for real-time listener on subcollections under businesses/{bizId}/
    const subscribeSubcollection = (colName: string, setter: (data: any[]) => void) => {
      const subPath = `businesses/${bizId}/${colName}`;
      return onSnapshot(
        collection(db, subPath),
        (snapshot) => {
          const list = snapshot.docs.map((docSnap) => ({
            id: docSnap.id,
            ...docSnap.data(),
          }));
          setter(list);
        },
        (error) => {
          console.warn(`Error subscribing to ${subPath}:`, error?.message || error);
          try {
            handleFirestoreError(error, OperationType.LIST, subPath);
          } catch (e) {
            // Log error silently to preserve UI rendering
          }
        }
      );
    };

    const unsubFinance = subscribeSubcollection('finance', setFinanceRecords);
    const unsubOrders = subscribeSubcollection('orders', setOrders);
    const unsubProducts = subscribeSubcollection('products', setProducts);
    const unsubDigitalGifts = subscribeSubcollection('digitalGifts', setDigitalGifts);
    const unsubGiftIdeas = subscribeSubcollection('giftIdeas', setGiftIdeas);
    const unsubMarketing = subscribeSubcollection('marketingCalendar', setMarketingOccasions);
    const unsubContent = subscribeSubcollection('contentPlanner', setContentPlanner);
    const unsubChecklist = subscribeSubcollection('checklist', setChecklist);
    const unsubCollabs = subscribeSubcollection('collaborators', setCollaborators);
    const unsubSuppliers = subscribeSubcollection('suppliers', setSuppliers);
    const unsubFeedback = subscribeSubcollection('returnsFeedback', setCustomerFeedback);
    const unsubKPIs = subscribeSubcollection('goals', setGoalsKPIs);
    const unsubInventory = subscribeSubcollection('inventory', setInventory);
    const unsubCustomers = subscribeSubcollection('customers', setCustomers);

    // Settings config document listener
    const unsubSettings = onSnapshot(
      doc(db, `businesses/${bizId}/settings`, 'config'),
      (docSnap) => {
        if (docSnap.exists()) {
          setAppSettings((prev: any) => ({ ...prev, ...docSnap.data() }));
        }
      },
      (err) => console.warn('Error fetching settings config:', err?.message || err)
    );

    // Business Root doc listener (for logoUrl, businessName, etc.)
    const unsubBizDoc = onSnapshot(
      doc(db, 'businesses', bizId),
      (docSnap) => {
        if (docSnap.exists()) {
          setAppSettings((prev: any) => ({ ...prev, ...docSnap.data() }));
        }
      },
      (err) => console.warn('Error fetching business root doc:', err?.message || err)
    );

    // Activity Logs listener (limit last 30)
    const logsQuery = query(
      collection(db, `businesses/${bizId}/activities`),
      orderBy('createdAt', 'desc'),
      limit(30)
    );
    const unsubLogs = onSnapshot(
      logsQuery,
      (snapshot) => {
        const logs = snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        }));
        setActivities(logs as any);
      },
      (err) => console.warn('Error listening to activities:', err?.message || err)
    );

    return () => {
      unsubFinance();
      unsubOrders();
      unsubProducts();
      unsubDigitalGifts();
      unsubGiftIdeas();
      unsubMarketing();
      unsubContent();
      unsubChecklist();
      unsubCollabs();
      unsubSuppliers();
      unsubFeedback();
      unsubKPIs();
      unsubInventory();
      unsubCustomers();
      unsubSettings();
      unsubLogs();
    };
  }, [user, hasTeamAccess]);

  const unpaidOrdersCount = useMemo(() => {
    return orders.filter((o) => (o.paymentStatus || '').toLowerCase() === 'unpaid').length;
  }, [orders]);

  const openChecklistTasksCount = useMemo(() => {
    return checklist.filter((c) => !c.completed && (c.status || '').toLowerCase() !== 'completed').length;
  }, [checklist]);

  // If Auth is loading, render smooth spinner
  if (authLoading) {
    return (
      <div className="min-h-screen bg-stone-100 flex flex-col items-center justify-center text-stone-900 space-y-4">
        <div className="w-12 h-12 border-4 border-orange-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-bold tracking-widest uppercase text-stone-500">Loading Coseli Durbar Workspace...</p>
      </div>
    );
  }

  // If not authenticated, render Login / Register screen
  if (!user) {
    return <AuthScreen onShowToast={showToast} />;
  }

  // If user does not have team access permission
  if (hasTeamAccess === false) {
    return <AccessDenied />;
  }

  const userName = userProfile?.name || user?.email?.split('@')[0] || 'Team Member';
  const userRole = userProfile?.role || 'Admin';
  const bizId = DEFAULT_BUSINESS_ID;

  // --- CRUD Handlers for Shared Business Workspace ---

  // Finance Handlers
  const handleAddFinance = async (rec: Omit<FinanceRecord, 'id'>) => {
    try {
      const colPath = `businesses/${bizId}/finance`;
      await addDoc(collection(db, colPath), {
        ...rec,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        updatedBy: userName
      });
      await logActivity('Finance', `Added ${rec.type}: NPR ${rec.amount} (${rec.description})`, userName, bizId);
      showToast(`Added ${rec.type} record: NPR ${rec.amount}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `businesses/${bizId}/finance`);
    }
  };

  const handleUpdateFinance = async (id: string, rec: Partial<FinanceRecord>) => {
    try {
      const docPath = `businesses/${bizId}/finance/${id}`;
      await updateDoc(doc(db, `businesses/${bizId}/finance`, id), {
        ...rec,
        updatedAt: serverTimestamp(),
        updatedBy: userName
      });
      await logActivity('Finance', `Updated finance entry #${id.substring(0, 5)}`, userName, bizId);
      showToast('Finance record updated');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `businesses/${bizId}/finance/${id}`);
    }
  };

  const handleDeleteFinance = async (id: string) => {
    if (userRole !== 'Admin') {
      showToast('Error: Only Admins can delete finance records');
      return;
    }
    try {
      const docPath = `businesses/${bizId}/finance/${id}`;
      await deleteDoc(doc(db, `businesses/${bizId}/finance`, id));
      await logActivity('Finance', `Deleted finance entry`, userName, bizId);
      showToast('Finance record deleted');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `businesses/${bizId}/finance/${id}`);
    }
  };

  // Orders Handlers
  const handleAddOrder = async (rec: Omit<OrderRecord, 'id'>) => {
    try {
      const colPath = `businesses/${bizId}/orders`;
      const docRef = await addDoc(collection(db, colPath), {
        ...rec,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        updatedBy: userName
      });
      await logActivity('Orders', `Created Order #${rec.orderNumber} for ${rec.customerName}`, userName, bizId);
      showToast(`Order #${rec.orderNumber} created successfully!`);

      // Auto Income Entry in Finance Tracker if order is Done/Delivered
      const isDeliveredOrDone = rec.orderStatus && ['delivered', 'done', 'completed'].includes(rec.orderStatus.toLowerCase().trim());
      if (isDeliveredOrDone && (Number(rec.amount) || 0) > 0) {
        try {
          await addDoc(collection(db, `businesses/${bizId}/finance`), {
            date: rec.deliveryDate || rec.orderDate || new Date().toISOString().split('T')[0],
            description: `Order #${rec.orderNumber} - ${rec.customerName} (${rec.productPackage || 'Gift Package'})`,
            amount: Number(rec.amount) || 0,
            type: 'Income',
            expenseCategory: 'Order Sale',
            paymentMethod: 'Cash',
            notes: `Auto-created from Order #${rec.orderNumber} (${rec.orderStatus})`,
            orderId: docRef.id,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
            updatedBy: userName
          });
          await logActivity('Finance', `Auto-added income NPR ${rec.amount} for Order #${rec.orderNumber}`, userName, bizId);
          showToast(`Recorded NPR ${rec.amount} income in Finance Tracker`);
        } catch (fErr) {
          console.error('Error auto-creating finance income record:', fErr);
        }
      }

      // Auto CRM Customer Sync
      try {
        const existingCust = customers.find(
          (c) => (c.name || c.customerName)?.toLowerCase().trim() === rec.customerName?.toLowerCase().trim()
        );
        if (existingCust) {
          await updateDoc(doc(db, `businesses/${bizId}/customers`, existingCust.id), {
            totalOrdersCount: (existingCust.totalOrdersCount || 0) + 1,
            totalSpentNPR: (existingCust.totalSpentNPR || 0) + (Number(rec.amount) || 0),
            lastOrderDate: rec.orderDate,
            updatedAt: serverTimestamp(),
            updatedBy: userName
          });
        } else {
          await addDoc(collection(db, `businesses/${bizId}/customers`), {
            name: rec.customerName,
            customerName: rec.customerName,
            phone: '',
            phoneWhatsApp: '',
            location: 'Kathmandu',
            preferredContact: 'WhatsApp',
            tags: ['New Customer'],
            totalOrdersCount: 1,
            totalSpentNPR: Number(rec.amount) || 0,
            firstOrderDate: rec.orderDate,
            lastOrderDate: rec.orderDate,
            notes: 'Auto-added from Order Log',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
            updatedBy: userName
          });
        }
      } catch (e) {
        console.error('Auto CRM sync error:', e);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `businesses/${bizId}/orders`);
    }
  };

  const handleUpdateOrder = async (id: string, rec: Partial<OrderRecord>) => {
    try {
      const docPath = `businesses/${bizId}/orders/${id}`;
      await updateDoc(doc(db, `businesses/${bizId}/orders`, id), {
        ...rec,
        updatedAt: serverTimestamp(),
        updatedBy: userName
      });
      await logActivity('Orders', `Updated order`, userName, bizId);
      showToast('Order details updated');

      const existingOrder = orders.find((o) => o.id === id);
      const newStatus = rec.orderStatus ?? existingOrder?.orderStatus ?? '';
      const isDeliveredOrDone = ['delivered', 'done', 'completed'].includes(newStatus.toLowerCase().trim());

      // If order status delivered, auto decrease inventory stock by 1
      if (isDeliveredOrDone && existingOrder?.orderStatus !== 'Delivered' && existingOrder?.orderStatus !== 'Done' && existingOrder?.orderStatus !== 'Completed') {
        const pkgName = rec.productPackage || existingOrder?.productPackage;
        if (pkgName) {
          const matchedItem = inventory.find(
            (i) => (i.itemName || i.name)?.toLowerCase().trim() === pkgName.toLowerCase().trim()
          );
          if (matchedItem && (matchedItem.currentStockQty || matchedItem.currentStock || 0) > 0) {
            const currentQty = matchedItem.currentStockQty || matchedItem.currentStock || 0;
            const newQty = currentQty - 1;
            await updateDoc(doc(db, `businesses/${bizId}/inventory`, matchedItem.id), {
              currentStockQty: newQty,
              currentStock: newQty,
              updatedAt: serverTimestamp(),
              updatedBy: userName
            });
            await logActivity('Inventory', `Auto-decreased stock for ${matchedItem.itemName || pkgName} to ${newQty}`, 'System', bizId);
          }
        }
      }

      // Auto Income Entry in Finance Tracker when order is done/delivered
      const existingFinance = financeRecords.find((f) => f.orderId === id);
      const amount = Number(rec.amount ?? existingOrder?.amount ?? 0);
      const orderNumber = rec.orderNumber ?? existingOrder?.orderNumber ?? '';
      const customerName = rec.customerName ?? existingOrder?.customerName ?? 'Customer';
      const productPackage = rec.productPackage ?? existingOrder?.productPackage ?? 'Gift Package';
      const date = rec.deliveryDate || existingOrder?.deliveryDate || rec.orderDate || existingOrder?.orderDate || new Date().toISOString().split('T')[0];

      if (isDeliveredOrDone) {
        if (!existingFinance && amount > 0) {
          await addDoc(collection(db, `businesses/${bizId}/finance`), {
            date: date,
            description: `Order #${orderNumber} - ${customerName} (${productPackage})`,
            amount: amount,
            type: 'Income',
            expenseCategory: 'Order Sale',
            paymentMethod: 'Cash',
            notes: `Auto-recorded from Order #${orderNumber} (${newStatus})`,
            orderId: id,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
            updatedBy: userName
          });
          await logActivity('Finance', `Auto-added income NPR ${amount} for Order #${orderNumber}`, userName, bizId);
          showToast(`Recorded NPR ${amount} income in Finance Tracker!`);
        } else if (existingFinance && existingFinance.id) {
          // Update the auto-created finance record if amount/date/details changed
          await updateDoc(doc(db, `businesses/${bizId}/finance`, existingFinance.id), {
            amount: amount,
            date: date,
            description: `Order #${orderNumber} - ${customerName} (${productPackage})`,
            notes: `Auto-updated from Order #${orderNumber} (${newStatus})`,
            updatedAt: serverTimestamp(),
            updatedBy: userName
          });
        }
      } else if (existingFinance && existingFinance.id) {
        // If order status was changed away from delivered/done/completed, remove the auto-created income
        await deleteDoc(doc(db, `businesses/${bizId}/finance`, existingFinance.id));
        await logActivity('Finance', `Removed auto-income for Order #${orderNumber} (Status changed to ${newStatus})`, userName, bizId);
        showToast(`Income record for Order #${orderNumber} removed from Finance`);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `businesses/${bizId}/orders/${id}`);
    }
  };

  const handleDeleteOrder = async (id: string) => {
    try {
      await deleteDoc(doc(db, `businesses/${bizId}/orders`, id));
      const existingFinance = financeRecords.find((f) => f.orderId === id);
      if (existingFinance && existingFinance.id) {
        await deleteDoc(doc(db, `businesses/${bizId}/finance`, existingFinance.id));
      }
      await logActivity('Orders', `Deleted order`, userName, bizId);
      showToast('Order removed');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `businesses/${bizId}/orders/${id}`);
    }
  };

  const handleSyncDeliveredOrdersToFinance = async (): Promise<number> => {
    let syncedCount = 0;
    try {
      const deliveredOrders = orders.filter((o) => {
        const st = (o.orderStatus || '').toLowerCase().trim();
        return ['delivered', 'done', 'completed'].includes(st);
      });

      for (const ord of deliveredOrders) {
        if (!ord.id) continue;
        const exists = financeRecords.some((f) => f.orderId === ord.id);
        if (!exists && (Number(ord.amount) || 0) > 0) {
          const date = ord.deliveryDate || ord.orderDate || new Date().toISOString().split('T')[0];
          await addDoc(collection(db, `businesses/${bizId}/finance`), {
            date: date,
            description: `Order #${ord.orderNumber} - ${ord.customerName} (${ord.productPackage || 'Gift Package'})`,
            amount: Number(ord.amount) || 0,
            type: 'Income',
            expenseCategory: 'Order Sale',
            paymentMethod: 'Cash',
            notes: `Auto-synced from Order #${ord.orderNumber} (${ord.orderStatus})`,
            orderId: ord.id,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
            updatedBy: userName
          });
          syncedCount++;
        }
      }

      if (syncedCount > 0) {
        showToast(`Successfully synced ${syncedCount} delivered order(s) to Finance!`);
        await logActivity('Finance', `Synced ${syncedCount} delivered order income records`, userName, bizId);
      } else {
        showToast('All delivered orders are already synced to Finance Tracker.');
      }
    } catch (err) {
      console.error('Error syncing delivered orders:', err);
      showToast('Error syncing delivered orders to Finance');
    }
    return syncedCount;
  };

  // Inventory Handlers
  const handleAddInventory = async (item: any) => {
    try {
      await addDoc(collection(db, `businesses/${bizId}/inventory`), {
        ...item,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        updatedBy: userName
      });
      await logActivity('Inventory', `Added stock item ${item.itemName}`, userName, bizId);
      showToast(`Added inventory item: ${item.itemName}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `businesses/${bizId}/inventory`);
    }
  };

  const handleUpdateInventory = async (id: string, item: Partial<any>) => {
    try {
      await updateDoc(doc(db, `businesses/${bizId}/inventory`, id), {
        ...item,
        updatedAt: serverTimestamp(),
        updatedBy: userName
      });
      await logActivity('Inventory', `Updated stock item`, userName, bizId);
      showToast('Inventory updated');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `businesses/${bizId}/inventory/${id}`);
    }
  };

  const handleDeleteInventory = async (id: string) => {
    try {
      await deleteDoc(doc(db, `businesses/${bizId}/inventory`, id));
      await logActivity('Inventory', `Deleted stock item`, userName, bizId);
      showToast('Inventory item deleted');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `businesses/${bizId}/inventory/${id}`);
    }
  };

  // Customers Handlers
  const handleAddCustomer = async (cust: any) => {
    try {
      await addDoc(collection(db, `businesses/${bizId}/customers`), {
        ...cust,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        updatedBy: userName
      });
      await logActivity('Customers', `Added customer ${cust.customerName || cust.name}`, userName, bizId);
      showToast(`Added customer: ${cust.customerName || cust.name}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `businesses/${bizId}/customers`);
    }
  };

  const handleUpdateCustomer = async (id: string, cust: Partial<any>) => {
    try {
      await updateDoc(doc(db, `businesses/${bizId}/customers`, id), {
        ...cust,
        updatedAt: serverTimestamp(),
        updatedBy: userName
      });
      await logActivity('Customers', `Updated customer ${cust.customerName || cust.name || ''}`, userName, bizId);
      showToast('Customer record updated');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `businesses/${bizId}/customers/${id}`);
    }
  };

  const handleDeleteCustomer = async (id: string) => {
    try {
      await deleteDoc(doc(db, `businesses/${bizId}/customers`, id));
      await logActivity('Customers', `Deleted customer record`, userName, bizId);
      showToast('Customer record deleted');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `businesses/${bizId}/customers/${id}`);
    }
  };

  const handleSyncCustomersFromOrders = async () => {
    let syncedCount = 0;
    for (const ord of orders) {
      if (!ord.customerName) continue;
      const nameTrim = ord.customerName.trim().toLowerCase();
      const existing = customers.find((c) => (c.name || c.customerName || '').trim().toLowerCase() === nameTrim);
      if (!existing) {
        await addDoc(collection(db, `businesses/${bizId}/customers`), {
          name: ord.customerName,
          customerName: ord.customerName,
          phone: '',
          location: 'Kathmandu',
          preferredContact: 'WhatsApp',
          tags: ['New'],
          notes: `Auto-synced from Order #${ord.orderNumber}`,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          updatedBy: userName
        });
        syncedCount++;
      }
    }
    await logActivity('Customers', `Synced ${syncedCount} new customers from Order Log`, userName, bizId);
    showToast(syncedCount > 0 ? `Synced ${syncedCount} new customer profiles!` : 'All order customers are already synced!');
  };

  // Settings Handlers
  const handleUpdateSettings = async (newSettings: Partial<any>) => {
    setAppSettings((prev: any) => ({ ...prev, ...newSettings }));
    try {
      await setDoc(doc(db, `businesses/${bizId}/settings`, 'config'), {
        ...newSettings,
        updatedAt: serverTimestamp(),
        updatedBy: userName
      }, { merge: true });
      await setDoc(doc(db, 'businesses', bizId), {
        ...newSettings,
        updatedAt: serverTimestamp(),
        updatedBy: userName
      }, { merge: true });
      await logActivity('Settings', 'Updated system preferences & business logo', userName, bizId);
      showToast('Settings saved successfully!');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `businesses/${bizId}/settings/config`);
    }
  };

  // Export Full JSON Backup
  const handleExportBackup = async () => {
    const backupData = {
      timestamp: new Date().toISOString(),
      business: appSettings,
      orders,
      financeRecords,
      products,
      digitalGifts,
      inventory,
      customers,
      marketingOccasions,
      suppliers,
      collaborators,
      customerFeedback,
      goalsKPIs,
    };

    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `coseli-durbar-backup-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);

    await logActivity('Backup', 'Exported full JSON data backup', userName, bizId);
    showToast('Full JSON backup downloaded successfully!');
  };

  // Products Handlers
  const handleAddProduct = async (rec: Omit<ProductRecord, 'id'>) => {
    try {
      await addDoc(collection(db, `businesses/${bizId}/products`), {
        ...rec,
        name: rec.productName || (rec as any).name,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        updatedBy: userName
      });
      await logActivity('Products', `Added product ${rec.productName} (${rec.category})`, userName, bizId);
      showToast(`Added product: ${rec.productName}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `businesses/${bizId}/products`);
    }
  };

  const handleUpdateProduct = async (id: string, rec: Partial<ProductRecord>) => {
    try {
      await updateDoc(doc(db, `businesses/${bizId}/products`, id), {
        ...rec,
        updatedAt: serverTimestamp(),
        updatedBy: userName
      });
      await logActivity('Products', `Updated product`, userName, bizId);
      showToast('Product updated');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `businesses/${bizId}/products/${id}`);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    try {
      await deleteDoc(doc(db, `businesses/${bizId}/products`, id));
      await logActivity('Products', `Deleted product catalog item`, userName, bizId);
      showToast('Product deleted');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `businesses/${bizId}/products/${id}`);
    }
  };

  // Digital Gifts Handlers
  const handleAddDigitalGift = async (rec: Omit<DigitalGiftRecord, 'id'>) => {
    try {
      await addDoc(collection(db, `businesses/${bizId}/digitalGifts`), {
        ...rec,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        updatedBy: userName
      });
      await logActivity('Digital Gifts', `Added package ${rec.giftType} (${rec.packageTier})`, userName, bizId);
      showToast(`Added ${rec.giftType} (${rec.packageTier})`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `businesses/${bizId}/digitalGifts`);
    }
  };

  const handleUpdateDigitalGift = async (id: string, rec: Partial<DigitalGiftRecord>) => {
    try {
      await updateDoc(doc(db, `businesses/${bizId}/digitalGifts`, id), {
        ...rec,
        updatedAt: serverTimestamp(),
        updatedBy: userName
      });
      await logActivity('Digital Gifts', `Updated package`, userName, bizId);
      showToast('Digital package updated');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `businesses/${bizId}/digitalGifts/${id}`);
    }
  };

  const handleDeleteDigitalGift = async (id: string) => {
    try {
      await deleteDoc(doc(db, `businesses/${bizId}/digitalGifts`, id));
      await logActivity('Digital Gifts', `Deleted package tier`, userName, bizId);
      showToast('Package tier deleted');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `businesses/${bizId}/digitalGifts/${id}`);
    }
  };

  // Gift Ideas Handlers
  const handleAddGiftIdea = async (rec: Omit<GiftIdeaRecord, 'id'>) => {
    try {
      await addDoc(collection(db, `businesses/${bizId}/giftIdeas`), {
        ...rec,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        updatedBy: userName
      });
      await logActivity('Gift Ideas', `Logged idea: ${rec.name}`, userName, bizId);
      showToast(`Logged idea: ${rec.name}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `businesses/${bizId}/giftIdeas`);
    }
  };

  const handleUpdateGiftIdea = async (id: string, rec: Partial<GiftIdeaRecord>) => {
    try {
      await updateDoc(doc(db, `businesses/${bizId}/giftIdeas`, id), {
        ...rec,
        updatedAt: serverTimestamp(),
        updatedBy: userName
      });
      await logActivity('Gift Ideas', `Updated idea`, userName, bizId);
      showToast('Gift idea updated');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `businesses/${bizId}/giftIdeas/${id}`);
    }
  };

  const handleDeleteGiftIdea = async (id: string) => {
    try {
      await deleteDoc(doc(db, `businesses/${bizId}/giftIdeas`, id));
      await logActivity('Gift Ideas', `Deleted idea from bank`, userName, bizId);
      showToast('Gift idea deleted');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `businesses/${bizId}/giftIdeas/${id}`);
    }
  };

  const handlePromoteToProduct = async (product: Omit<ProductRecord, 'id'>) => {
    await handleAddProduct(product);
    showToast(`🚀 Promoted "${product.productName}" to Products Catalog!`);
  };

  // Marketing Handlers
  const handleAddMarketing = async (rec: Omit<MarketingOccasionRecord, 'id'>) => {
    try {
      await addDoc(collection(db, `businesses/${bizId}/marketingCalendar`), {
        ...rec,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        updatedBy: userName
      });
      await logActivity('Marketing', `Added campaign for ${rec.occasion}`, userName, bizId);
      showToast(`Added campaign for ${rec.occasion}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `businesses/${bizId}/marketingCalendar`);
    }
  };

  const handleUpdateMarketing = async (id: string, rec: Partial<MarketingOccasionRecord>) => {
    try {
      await updateDoc(doc(db, `businesses/${bizId}/marketingCalendar`, id), {
        ...rec,
        updatedAt: serverTimestamp(),
        updatedBy: userName
      });
      await logActivity('Marketing', `Updated campaign ${rec.occasion || ''}`, userName, bizId);
      showToast('Marketing occasion updated');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `businesses/${bizId}/marketingCalendar/${id}`);
    }
  };

  const handleDeleteMarketing = async (id: string) => {
    try {
      await deleteDoc(doc(db, `businesses/${bizId}/marketingCalendar`, id));
      await logActivity('Marketing', `Deleted campaign`, userName, bizId);
      showToast('Campaign deleted');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `businesses/${bizId}/marketingCalendar/${id}`);
    }
  };

  // Content Planner Handlers
  const handleAddContent = async (rec: Omit<ContentPlannerRecord, 'id'>) => {
    try {
      await addDoc(collection(db, `businesses/${bizId}/contentPlanner`), {
        ...rec,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        updatedBy: userName
      });
      await logActivity('Content Planner', `Scheduled ${rec.contentType || (rec as any).type} for ${rec.date}`, userName, bizId);
      showToast(`Content planned for ${rec.date}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `businesses/${bizId}/contentPlanner`);
    }
  };

  const handleUpdateContent = async (id: string, rec: Partial<ContentPlannerRecord>) => {
    try {
      await updateDoc(doc(db, `businesses/${bizId}/contentPlanner`, id), {
        ...rec,
        updatedAt: serverTimestamp(),
        updatedBy: userName
      });
      await logActivity('Content Planner', `Updated scheduled post`, userName, bizId);
      showToast('Content plan updated');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `businesses/${bizId}/contentPlanner/${id}`);
    }
  };

  const handleDeleteContent = async (id: string) => {
    try {
      await deleteDoc(doc(db, `businesses/${bizId}/contentPlanner`, id));
      await logActivity('Content Planner', `Deleted content plan`, userName, bizId);
      showToast('Content plan deleted');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `businesses/${bizId}/contentPlanner/${id}`);
    }
  };

  // Checklist Handlers
  const handleAddChecklist = async (rec: Omit<ChecklistItemRecord, 'id'>) => {
    try {
      await addDoc(collection(db, `businesses/${bizId}/checklist`), {
        ...rec,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        updatedBy: userName
      });
      await logActivity('Checklist', `Added task: ${rec.task}`, userName, bizId);
      showToast('Checklist task added');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `businesses/${bizId}/checklist`);
    }
  };

  const handleUpdateChecklist = async (id: string, rec: Partial<ChecklistItemRecord>) => {
    try {
      await updateDoc(doc(db, `businesses/${bizId}/checklist`, id), {
        ...rec,
        updatedAt: serverTimestamp(),
        updatedBy: userName
      });
      await logActivity('Checklist', `Updated task state`, userName, bizId);
      showToast('Checklist updated');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `businesses/${bizId}/checklist/${id}`);
    }
  };

  const handleDeleteChecklist = async (id: string) => {
    try {
      await deleteDoc(doc(db, `businesses/${bizId}/checklist`, id));
      await logActivity('Checklist', `Deleted task`, userName, bizId);
      showToast('Task removed from checklist');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `businesses/${bizId}/checklist/${id}`);
    }
  };

  // Collaborators Handlers
  const handleAddCollaborator = async (rec: Omit<CollaboratorRecord, 'id'>) => {
    try {
      await addDoc(collection(db, `businesses/${bizId}/collaborators`), {
        ...rec,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        updatedBy: userName
      });
      await logActivity('Collaborators', `Added contact ${rec.name}`, userName, bizId);
      showToast(`Added contact: ${rec.name}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `businesses/${bizId}/collaborators`);
    }
  };

  const handleUpdateCollaborator = async (id: string, rec: Partial<CollaboratorRecord>) => {
    try {
      await updateDoc(doc(db, `businesses/${bizId}/collaborators`, id), {
        ...rec,
        updatedAt: serverTimestamp(),
        updatedBy: userName
      });
      await logActivity('Collaborators', `Updated contact details`, userName, bizId);
      showToast('Collaborator details updated');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `businesses/${bizId}/collaborators/${id}`);
    }
  };

  const handleDeleteCollaborator = async (id: string) => {
    try {
      await deleteDoc(doc(db, `businesses/${bizId}/collaborators`, id));
      await logActivity('Collaborators', `Removed contact`, userName, bizId);
      showToast('Contact deleted');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `businesses/${bizId}/collaborators/${id}`);
    }
  };

  // Suppliers Handlers
  const handleAddSupplier = async (rec: Omit<SupplierRecord, 'id'>) => {
    try {
      await addDoc(collection(db, `businesses/${bizId}/suppliers`), {
        ...rec,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        updatedBy: userName
      });
      await logActivity('Suppliers', `Added supplier ${rec.supplierName || (rec as any).name}`, userName, bizId);
      showToast(`Added supplier: ${rec.supplierName || (rec as any).name}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `businesses/${bizId}/suppliers`);
    }
  };

  const handleUpdateSupplier = async (id: string, rec: Partial<SupplierRecord>) => {
    try {
      await updateDoc(doc(db, `businesses/${bizId}/suppliers`, id), {
        ...rec,
        updatedAt: serverTimestamp(),
        updatedBy: userName
      });
      await logActivity('Suppliers', `Updated supplier details`, userName, bizId);
      showToast('Supplier details updated');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `businesses/${bizId}/suppliers/${id}`);
    }
  };

  const handleDeleteSupplier = async (id: string) => {
    try {
      await deleteDoc(doc(db, `businesses/${bizId}/suppliers`, id));
      await logActivity('Suppliers', `Deleted supplier record`, userName, bizId);
      showToast('Supplier record deleted');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `businesses/${bizId}/suppliers/${id}`);
    }
  };

  // Feedback Handlers
  const handleAddFeedback = async (rec: Omit<CustomerFeedbackRecord, 'id'>) => {
    try {
      await addDoc(collection(db, `businesses/${bizId}/returnsFeedback`), {
        ...rec,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        updatedBy: userName
      });
      await logActivity('Feedback', `Logged feedback from ${rec.customerName}`, userName, bizId);
      showToast('Customer feedback logged');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `businesses/${bizId}/returnsFeedback`);
    }
  };

  const handleUpdateFeedback = async (id: string, rec: Partial<CustomerFeedbackRecord>) => {
    try {
      await updateDoc(doc(db, `businesses/${bizId}/returnsFeedback`, id), {
        ...rec,
        updatedAt: serverTimestamp(),
        updatedBy: userName
      });
      await logActivity('Feedback', `Updated feedback entry`, userName, bizId);
      showToast('Feedback updated');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `businesses/${bizId}/returnsFeedback/${id}`);
    }
  };

  const handleDeleteFeedback = async (id: string) => {
    try {
      await deleteDoc(doc(db, `businesses/${bizId}/returnsFeedback`, id));
      await logActivity('Feedback', `Deleted feedback entry`, userName, bizId);
      showToast('Feedback entry deleted');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `businesses/${bizId}/returnsFeedback/${id}`);
    }
  };

  // Goals & KPIs Handlers
  const handleAddKPI = async (rec: Omit<GoalKPIRecord, 'id'>) => {
    try {
      await addDoc(collection(db, `businesses/${bizId}/goals`), {
        ...rec,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        updatedBy: userName
      });
      await logActivity('Goals', `Created goal ${rec.metricName || (rec as any).name}`, userName, bizId);
      showToast(`Set goal: ${rec.metricName || (rec as any).name}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `businesses/${bizId}/goals`);
    }
  };

  const handleUpdateKPI = async (id: string, rec: Partial<GoalKPIRecord>) => {
    try {
      await updateDoc(doc(db, `businesses/${bizId}/goals`, id), {
        ...rec,
        updatedAt: serverTimestamp(),
        updatedBy: userName
      });
      await logActivity('Goals', `Updated goal`, userName, bizId);
      showToast('Target goal updated');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `businesses/${bizId}/goals/${id}`);
    }
  };

  const handleDeleteKPI = async (id: string) => {
    try {
      await deleteDoc(doc(db, `businesses/${bizId}/goals`, id));
      await logActivity('Goals', `Deleted goal`, userName, bizId);
      showToast('Goal deleted');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `businesses/${bizId}/goals/${id}`);
    }
  };

  // Render Module Component based on Active Tab
  const renderActiveModule = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <DashboardView
            settings={appSettings}
            dashboardWidgets={appSettings?.dashboardWidgets}
            orders={orders}
            financeRecords={financeRecords}
            products={products}
            digitalGifts={digitalGifts}
            goalsKPIs={goalsKPIs}
            contentPlanner={contentPlanner}
            marketingOccasions={marketingOccasions}
            inventoryList={inventory}
            onNavigate={setActiveTab}
            onOpenQuickAddOrder={() => handleQuickAddAction('orders')}
            onOpenQuickAddFinance={() => handleQuickAddAction('finance')}
            onOpenQuickAddGiftIdea={() => handleQuickAddAction('giftIdeas')}
          />
        );
      case 'finance':
        return (
          <FinanceView
            financeList={financeRecords}
            financeRecords={financeRecords}
            onAddFinance={handleAddFinance}
            onUpdateFinance={handleUpdateFinance}
            onDeleteFinance={handleDeleteFinance}
            onSyncDeliveredOrders={handleSyncDeliveredOrdersToFinance}
            searchQuery={searchQuery}
            autoOpenModal={autoOpenModalTab === 'finance'}
            onResetAutoOpenModal={() => setAutoOpenModalTab(null)}
          />
        );
      case 'orders':
        return (
          <OrderLogView
            ordersList={orders}
            productsList={products}
            digitalGiftsList={digitalGifts}
            onAddOrder={handleAddOrder}
            onUpdateOrder={handleUpdateOrder}
            onDeleteOrder={handleDeleteOrder}
            onAddProduct={handleAddProduct}
            searchQuery={searchQuery}
            orderPrefix={appSettings.orderPrefix}
            autoOpenModal={autoOpenModalTab === 'orders'}
            onResetAutoOpenModal={() => setAutoOpenModalTab(null)}
          />
        );
      case 'products':
        return (
          <ProductsView
            productsList={products}
            onAddProduct={handleAddProduct}
            onUpdateProduct={handleUpdateProduct}
            onDeleteProduct={handleDeleteProduct}
            searchQuery={searchQuery}
            autoOpenModal={autoOpenModalTab === 'products'}
            onResetAutoOpenModal={() => setAutoOpenModalTab(null)}
          />
        );
      case 'inventory':
        return (
          <InventoryView
            inventoryList={inventory}
            suppliersList={suppliers}
            onAddInventory={handleAddInventory}
            onUpdateInventory={handleUpdateInventory}
            onDeleteInventory={handleDeleteInventory}
            searchQuery={searchQuery}
            autoOpenModal={autoOpenModalTab === 'inventory'}
            onResetAutoOpenModal={() => setAutoOpenModalTab(null)}
          />
        );
      case 'customers':
        return (
          <CustomersView
            customers={customers}
            orders={orders}
            feedbackList={customerFeedback}
            onAddCustomer={handleAddCustomer}
            onUpdateCustomer={handleUpdateCustomer}
            onDeleteCustomer={handleDeleteCustomer}
            onSyncCustomersFromOrders={handleSyncCustomersFromOrders}
            searchQuery={searchQuery}
            autoOpenModal={autoOpenModalTab === 'customers'}
            onResetAutoOpenModal={() => setAutoOpenModalTab(null)}
          />
        );
      case 'digitalGifts':
      case 'digital_gifts':
        return (
          <DigitalGiftsView
            digitalGiftsList={digitalGifts}
            onAddDigitalGift={handleAddDigitalGift}
            onUpdateDigitalGift={handleUpdateDigitalGift}
            onDeleteDigitalGift={handleDeleteDigitalGift}
            searchQuery={searchQuery}
          />
        );
      case 'giftIdeas':
      case 'gift_ideas':
        return (
          <GiftIdeasView
            giftIdeas={giftIdeas}
            onAddGiftIdea={handleAddGiftIdea}
            onUpdateGiftIdea={handleUpdateGiftIdea}
            onDeleteGiftIdea={handleDeleteGiftIdea}
            onPromoteToProduct={handlePromoteToProduct}
            searchQuery={searchQuery}
          />
        );
      case 'marketingCalendar':
      case 'marketing':
        return (
          <MarketingCalendarView
            marketingList={marketingOccasions}
            onAddMarketing={handleAddMarketing}
            onUpdateMarketing={handleUpdateMarketing}
            onDeleteMarketing={handleDeleteMarketing}
            searchQuery={searchQuery}
          />
        );
      case 'contentPlanner':
      case 'content_planner':
        return (
          <ContentPlannerView
            contentList={contentPlanner}
            productsList={products}
            digitalGiftsList={digitalGifts}
            onAddContent={handleAddContent}
            onUpdateContent={handleUpdateContent}
            onDeleteContent={handleDeleteContent}
            searchQuery={searchQuery}
          />
        );
      case 'checklist':
        return (
          <MasterChecklistView
            checklist={checklist}
            onAddChecklist={handleAddChecklist}
            onUpdateChecklist={handleUpdateChecklist}
            onDeleteChecklist={handleDeleteChecklist}
            searchQuery={searchQuery}
          />
        );
      case 'collaborators':
        return (
          <CollaboratorsView
            collaborators={collaborators}
            onAddCollaborator={handleAddCollaborator}
            onUpdateCollaborator={handleUpdateCollaborator}
            onDeleteCollaborator={handleDeleteCollaborator}
            searchQuery={searchQuery}
          />
        );
      case 'suppliers':
        return (
          <SupplierTrackerView
            suppliers={suppliers}
            onAddSupplier={handleAddSupplier}
            onUpdateSupplier={handleUpdateSupplier}
            onDeleteSupplier={handleDeleteSupplier}
            searchQuery={searchQuery}
          />
        );
      case 'returnsFeedback':
      case 'feedback':
        return (
          <ReturnsFeedbackView
            feedbackList={customerFeedback}
            onAddFeedback={handleAddFeedback}
            onUpdateFeedback={handleUpdateFeedback}
            onDeleteFeedback={handleDeleteFeedback}
            searchQuery={searchQuery}
          />
        );
      case 'goals':
        return (
          <GoalsKPIsView
            kpis={goalsKPIs}
            onAddKPI={handleAddKPI}
            onUpdateKPI={handleUpdateKPI}
            onDeleteKPI={handleDeleteKPI}
            searchQuery={searchQuery}
          />
        );
      case 'reports':
        return (
          <ReportsView
            financeRecords={financeRecords}
            orders={orders}
            products={products}
          />
        );
      case 'settings':
        return (
          <SettingsView
            settings={appSettings}
            onUpdateSettings={handleUpdateSettings}
            onExportFullBackup={handleExportBackup}
            showToast={showToast}
          />
        );
      default:
        return (
          <DashboardView
            settings={appSettings}
            dashboardWidgets={appSettings?.dashboardWidgets}
            orders={orders}
            financeRecords={financeRecords}
            products={products}
            digitalGifts={digitalGifts}
            goalsKPIs={goalsKPIs}
            contentPlanner={contentPlanner}
            marketingOccasions={marketingOccasions}
            inventoryList={inventory}
            onNavigate={setActiveTab}
            onOpenQuickAddOrder={() => handleQuickAddAction('orders')}
            onOpenQuickAddFinance={() => handleQuickAddAction('finance')}
            onOpenQuickAddGiftIdea={() => handleQuickAddAction('giftIdeas')}
          />
        );
    }
  };

  return (
    <div className="h-screen h-[100dvh] bg-stone-100 flex flex-col font-sans text-stone-900 selection:bg-orange-500 selection:text-white overflow-hidden">
      {/* Toast Banner */}
      <Toast message={toastMessage} onClose={() => setToastMessage(null)} />

      {/* Top Navbar */}
      <Navbar
        activeTab={activeTab}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onOpenActivityDrawer={() => setIsActivityDrawerOpen(true)}
        appSettings={appSettings}
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={toggleSidebar}
      />

      {/* Main Content Area */}
      <div className="flex-1 min-h-0 max-w-[1600px] w-full mx-auto flex overflow-hidden">
        {/* Desktop & Mobile Navigation Sidebar */}
        <Sidebar
          isOpen={isSidebarOpen}
          onClose={closeSidebar}
          activeTab={activeTab}
          onTabChange={handleTabChange}
          unpaidOrdersCount={unpaidOrdersCount}
          openChecklistTasksCount={openChecklistTasksCount}
          appSettings={appSettings}
        />

        {/* Dynamic Workspace Module Body */}
        <main className="flex-1 min-h-0 h-full p-4 sm:p-6 md:p-8 pb-24 md:pb-8 overflow-y-auto overscroll-contain">
          {renderActiveModule()}
        </main>
      </div>

      {/* Mobile Bottom Navigation & Quick Add FAB */}
      <MobileNav activeTab={activeTab} onTabChange={setActiveTab} />
      <MobileQuickAdd onSelectAction={handleQuickAddAction} />

      {/* Activity Log Audit Drawer Modal */}
      <Modal
        isOpen={isActivityDrawerOpen}
        onClose={() => setIsActivityDrawerOpen(false)}
        title="Live Workspace Audit Log"
        subtitle="Real-time multi-device sync audit trail across team members"
        icon={<Activity className="w-5 h-5 text-orange-600" />}
      >
        <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
          {activities.length === 0 ? (
            <p className="text-xs text-stone-400 italic text-center py-6">No recent workspace activity.</p>
          ) : (
            activities.map((log) => (
              <div key={log.id} className="p-3 bg-stone-50 rounded-2xl border border-stone-200 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-stone-900">{log.userEmail}</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-100 text-orange-800">
                    {log.module}
                  </span>
                </div>
                <p className="font-medium text-stone-700">{log.text}</p>
                <p className="text-[10px] text-stone-400 flex items-center gap-1 pt-1">
                  <Clock className="w-3 h-3" />
                  <span>{formatDate(log.timestamp || log.createdAt) || 'Just now'}</span>
                </p>
              </div>
            ))
          )}
        </div>
      </Modal>
    </div>
  );
}

