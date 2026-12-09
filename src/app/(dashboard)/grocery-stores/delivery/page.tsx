'use client';

import { useState, useEffect } from 'react';
import {
  Truck,
  MapPin,
  CheckCircle2,
  Navigation,
  ShieldCheck,
  Bike,
  Clock,
  Euro,
  FileText,
  Save,
  Phone,
  AlertCircle,
  Info,
  Check,
  Eye,
  EyeOff,
  Search,
  Filter,
  UserCheck,
  PackageCheck,
  Car,
  Store,
  Timer,
  ShoppingBag,
  ExternalLink,
  ChevronRight,
  Power,
  Smartphone,
  CheckCircle,
  XCircle,
  RefreshCw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { cn, formatDateTime } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { foodGrocerySupplierService } from '@/services/food-grocery-supplier/food-grocery-supplier.service';
import { io } from 'socket.io-client';

// ── Types ───────────────────────────────────────────────────────────────────

export type GroceryDeliveryStatus =
  | 'AWAITING_COURIER'
  | 'COURIER_ASSIGNED'
  | 'DRIVER_ARRIVING'
  | 'AT_SUPERMARKET'
  | 'IN_TRANSIT'
  | 'DELIVERED';

export type GroceryHandoverStatus =
  | 'PICKING'
  | 'READY_AT_COUNTER'
  | 'DRIVER_VERIFIED'
  | 'HANDED_OVER';

export interface GroceryDeliveryOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerAddress: string;
  items: string[];
  totalAmount: number;
  deliveryStatus: GroceryDeliveryStatus;
  handoverStatus: GroceryHandoverStatus;
  orderStatus: string;
  driverName: string;
  driverPhone: string;
  driverVehicle: string;
  driverPlate: string;
  collectionTime: string;
  estimatedArrivalMins: number;
  collectionPin: string;
  dispatchType: 'GOZOLT_AI_DISPATCH';
  placedAt: string;
}

export default function GroceryDeliveryPage() {
  // Navigation: Screen 30 (Orders) vs Screen 29 (Configuration)
  const [activeTab, setActiveTab] = useState<'orders' | 'config'>('orders');

  // ── Store Ordering Availability State ──
  const [isOrderingEnabled, setIsOrderingEnabled] = useState(true);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [storeName, setStoreName] = useState('Gozolt Partner Supermarket');
  const [isLoadingOrders, setIsLoadingOrders] = useState(true);

  // ── Delivery Parameters State ──
  const [minOrder, setMinOrder] = useState('20.00');
  const [prepMinMins, setPrepMinMins] = useState('15');
  const [prepMaxMins, setPrepMaxMins] = useState('20');
  const [deliveryInstructions, setDeliveryInstructions] = useState('');
  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [isConfirmingHandover, setIsConfirmingHandover] = useState(false);

  // Helper to extract minute range like "25–35 min" or single "25 min"
  const parseMinuteRange = (str?: string | null, defaultMin = 25, defaultMax = 35) => {
    if (!str) return { min: String(defaultMin), max: String(defaultMax) };
    const matches = str.match(/\d+/g);
    if (!matches || matches.length === 0) {
      return { min: String(defaultMin), max: String(defaultMax) };
    }
    const n1 = parseInt(matches[0], 10);
    if (matches.length === 1) {
      return { min: String(Math.max(1, n1)), max: String(Math.max(1, n1)) };
    }
    const n2 = parseInt(matches[1], 10);
    const minVal = Math.max(1, Math.min(n1, n2));
    const maxVal = Math.max(minVal, Math.max(n1, n2));
    return { min: String(minVal), max: String(maxVal) };
  };

  // Helper to allow only integers greater than 0
  const handlePositiveInt = (val: string, setter: (v: string) => void) => {
    if (val === '') {
      setter('');
      return;
    }
    const clean = val.replace(/[^\d]/g, '');
    if (!clean) return;
    const num = parseInt(clean, 10);
    if (num > 0) {
      setter(String(num));
    }
  };

  // ── Delivery Orders State ──
  const [orders, setOrders] = useState<GroceryDeliveryOrder[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'AT_COUNTER' | 'HANDED_OVER'>('ALL');
  const [revealedContacts, setRevealedContacts] = useState<Record<string, boolean>>({});

  const fetchOrders = async () => {
    try {
      const raw = await foodGrocerySupplierService.getOrders();
      if (Array.isArray(raw)) {
        const mapped: GroceryDeliveryOrder[] = raw.map((o) => {
          const hasDriver = !!o.driverName;
          let deliveryStatus: GroceryDeliveryOrder['deliveryStatus'] = hasDriver ? 'COURIER_ASSIGNED' : 'AWAITING_COURIER';
          let handoverStatus: GroceryDeliveryOrder['handoverStatus'] = 'PICKING';

          if (o.status === 'READY_FOR_PICKUP') {
            deliveryStatus = hasDriver ? 'AT_SUPERMARKET' : 'AWAITING_COURIER';
            handoverStatus = 'READY_AT_COUNTER';
          } else if (
            o.status === 'PICKED_UP' ||
            o.status === 'ON_THE_WAY' ||
            o.status === 'ARRIVING_SOON' ||
            o.status === 'ARRIVED_AT_CUSTOMER'
          ) {
            deliveryStatus = 'IN_TRANSIT';
            handoverStatus = 'HANDED_OVER';
          } else if (o.status === 'COMPLETED') {
            deliveryStatus = 'IN_TRANSIT';
            handoverStatus = 'HANDED_OVER';
          } else if (hasDriver && o.driverArrivedAtPickup) {
            deliveryStatus = 'AT_SUPERMARKET';
            handoverStatus = 'PICKING';
          } else if (hasDriver) {
            deliveryStatus = 'DRIVER_ARRIVING';
            handoverStatus = 'PICKING';
          } else {
            deliveryStatus = 'AWAITING_COURIER';
            handoverStatus = 'PICKING';
          }

          const itemsText = o.items.map((it) => `${it.quantity}x ${it.name}`);
          const addr =
            typeof o.deliveryAddress === 'string'
              ? o.deliveryAddress
              : o.deliveryAddress?.formattedAddress ||
              o.deliveryAddress?.addressLine ||
              o.deliveryAddress?.street ||
              'Customer Address';

          return {
            id: o.id,
            orderNumber: o.formattedBookingId || `#GZ-${o.id.slice(0, 6)}`,
            customerName: o.customerName || 'Customer',
            customerAddress: addr,
            items: itemsText.length > 0 ? itemsText : ['1x Grocery Package'],
            totalAmount: o.totalAmount,
            deliveryStatus,
            handoverStatus,
            orderStatus: o.status || 'ORDER_PLACED',
            driverName: o.driverName || 'Awaiting Courier...',
            driverPhone: o.driverPhone || '',
            driverVehicle: hasDriver ? 'Gozolt Courier' : '—',
            driverPlate: hasDriver ? 'Assigned' : '—',
            collectionTime: formatDateTime(o.createdAt),
            estimatedArrivalMins:
              hasDriver && handoverStatus !== 'HANDED_OVER' ? Number((o as any).estimatedArrivalMins ?? 0) : 0,
            collectionPin: o.pickupPin || '—',
            dispatchType: 'GOZOLT_AI_DISPATCH',
            placedAt: formatDateTime(o.createdAt),
          };
        });
        setOrders(mapped);
      }
    } catch (err) {
      console.error('Failed to load delivery orders:', err);
    } finally {
      setIsLoadingOrders(false);
    }
  };

  // Load current store status from profile & delivery orders
  useEffect(() => {
    async function fetchStatus() {
      try {
        const profile = await foodGrocerySupplierService.getProfile();
        if (profile?.business) {
          if (profile.business.name) setStoreName(profile.business.name);
          const isOpen =
            profile.business.status === 'OPEN' ||
            profile.business.status === 'ACTIVE' ||
            profile.business.status === 'BUSY';
          setIsOrderingEnabled(isOpen);
          if (profile.business.minimumOrder !== undefined) {
            setMinOrder(String(profile.business.minimumOrder));
          }
          if (profile.business.preparationTime) {
            const range = parseMinuteRange(profile.business.preparationTime, 15, 20);
            setPrepMinMins(range.min);
            setPrepMaxMins(range.max);
          }
          if (profile.business.deliveryInstructions !== undefined) {
            setDeliveryInstructions(profile.business.deliveryInstructions || '');
          }
        }
      } catch (err) {
        console.error('Failed to load profile ordering status:', err);
      }
    }
    fetchStatus();
    fetchOrders();
    const interval = setInterval(fetchOrders, 10000);

    const rawBackendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000';
    const backendUrl = rawBackendUrl.replace(/\/v1$/, '');
    const token =
      typeof window !== 'undefined'
        ? localStorage.getItem('supplier_token') || sessionStorage.getItem('supplier_token')
        : null;
    try {
      const socket = io(`${backendUrl}/supplier`, {
        path: '/socket.io/',
        auth: token ? { token } : undefined,
        transports: ['websocket'],
        reconnectionAttempts: 5,
        reconnectionDelay: 3000,
      });
      socket.on('supplier:refresh', () => fetchOrders());
      socket.on('restaurant:order:status', () => fetchOrders());
      return () => {
        clearInterval(interval);
        socket.disconnect();
      };
    } catch {
      return () => clearInterval(interval);
    }
  }, []);

  // Handover PIN Modal State
  const [selectedOrderForHandover, setSelectedOrderForHandover] = useState<GroceryDeliveryOrder | null>(null);
  const [enteredPin, setEnteredPin] = useState('');
  const [isHandoverModalOpen, setIsHandoverModalOpen] = useState(false);

  // View Full Products Modal State
  const [viewingProductsOrder, setViewingProductsOrder] = useState<GroceryDeliveryOrder | null>(null);

  // Toggle reveal phone contact
  const toggleContactReveal = (orderId: string) => {
    setRevealedContacts((prev) => ({
      ...prev,
      [orderId]: !prev[orderId],
    }));
  };

  // Open Handover Verification Modal
  const openHandoverModal = (order: GroceryDeliveryOrder) => {
    setSelectedOrderForHandover(order);
    setEnteredPin('');
    setIsHandoverModalOpen(true);
  };

  // Confirm Handover
  const confirmHandover = async () => {
    if (!selectedOrderForHandover || isConfirmingHandover) return;
    if (
      selectedOrderForHandover.collectionPin !== '—' &&
      enteredPin.trim() !== selectedOrderForHandover.collectionPin
    ) {
      toast.error('Invalid Driver Handover PIN', {
        description: `Please verify the 4-digit code shown on courier's GOZOLT Driver App. Expected: ${selectedOrderForHandover.collectionPin}`,
      });
      return;
    }

    setIsConfirmingHandover(true);
    try {
      await foodGrocerySupplierService.confirmHandover(
        selectedOrderForHandover.id,
        enteredPin.trim()
      );
    } catch {
      // Optimistic update continues
    } finally {
      setIsConfirmingHandover(false);
    }

    setOrders((prev) =>
      prev.map((o) =>
        o.id === selectedOrderForHandover.id
          ? {
            ...o,
            handoverStatus: 'HANDED_OVER',
            deliveryStatus: 'IN_TRANSIT',
            orderStatus: 'PICKED_UP',
          }
          : o
      )
    );

    setIsHandoverModalOpen(false);
  };

  // Toggle ordering availability with instant sync
  const toggleOrderingStatus = async () => {
    if (isUpdatingStatus) return;
    const nextState = !isOrderingEnabled;
    setIsOrderingEnabled(nextState);
    setIsUpdatingStatus(true);
    try {
      await foodGrocerySupplierService.updateProfile({
        status: nextState ? 'ACTIVE' : 'INACTIVE',
        isActive: nextState,
      });
      toast.success(
        nextState
          ? 'Supermarket is Online & Accepting Orders'
          : 'Supermarket is Offline / Ordering Disabled',
        {
          description: nextState
            ? 'Supermarket details and catalogue are now active on the GOZOLT customer app.'
            : 'Supermarket is marked as closed. Orders are paused on the GOZOLT customer app.',
        }
      );
    } catch (err) {
      console.error('Failed to toggle status:', err);
      setIsOrderingEnabled(!nextState);
      toast.error('Failed to update ordering status. Please try again.');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  // Save Delivery Configuration Parameters
  const handleSaveDeliveryConfig = async () => {
    try {
      setIsSavingConfig(true);
      const prepMin = parseInt(prepMinMins, 10);
      const prepMax = parseInt(prepMaxMins, 10);

      if (!prepMin || prepMin <= 0 || !prepMax || prepMax <= 0) {
        toast.error('Picking & packing time must be greater than 0 minutes.');
        return;
      }
      if (prepMin > prepMax) {
        toast.error('Picking minimum minutes cannot be greater than maximum minutes.');
        return;
      }

      const formattedPrep = prepMin === prepMax ? `${prepMin} min` : `${prepMin}–${prepMax} min`;

      await foodGrocerySupplierService.updateProfile({
        minimumOrder: Math.max(0, parseFloat(minOrder) || 20),
        preparationTime: formattedPrep,
        deliveryInstructions,
      });
      toast.success('Delivery & Ordering Parameters Saved', {
        description: `Minimum €${(parseFloat(minOrder) || 20).toFixed(2)}, ${formattedPrep} picking SLA saved.`,
      });
    } catch (err) {
      console.error('Failed to save delivery parameters:', err);
      toast.error('Failed to save delivery parameters');
    } finally {
      setIsSavingConfig(false);
    }
  };

  // Filtered Orders
  const filteredOrders = orders.filter((order) => {
    const matchesSearch =
      order.orderNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.driverName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.items.some((i) => i.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesSearch) return false;

    if (statusFilter === 'ACTIVE') {
      return (
        order.deliveryStatus === 'COURIER_ASSIGNED' ||
        order.deliveryStatus === 'DRIVER_ARRIVING' ||
        order.deliveryStatus === 'AT_SUPERMARKET'
      );
    }
    if (statusFilter === 'AT_COUNTER') {
      return order.deliveryStatus === 'AT_SUPERMARKET';
    }
    if (statusFilter === 'HANDED_OVER') {
      return order.handoverStatus === 'HANDED_OVER';
    }
    return true;
  });

  const activeDeliveriesCount = orders.filter(
    (o) => o.deliveryStatus !== 'DELIVERED'
  ).length;

  return (
    <div className="space-y-6 pb-24 w-full">
      {/* ──────────────────────────────────────────────────────────────────────────
          HEADER & SCREEN TOGGLE
          ────────────────────────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between border-b border-white/10 pb-5">
        <div>
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[#FCD223]/10 p-2 text-[#FCD223]">
              <Truck className="h-6 w-6" />
            </div>
            <h1 className="text-2xl font-black tracking-tight text-white md:text-3xl">
              Delivery Management
            </h1>
          </div>
          <p className="text-xs text-zinc-400 mt-1 max-w-2xl">
            Live courier handover board and delivery service radius configuration powered by the GOZOLT dispatch system.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Tabs */}
          <div className="flex items-center rounded-xl border border-white/10 bg-[#121214] p-1">
            <button
              onClick={() => setActiveTab('orders')}
              className={cn(
                'flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer',
                activeTab === 'orders'
                  ? 'bg-[#FCD223] text-black shadow-md'
                  : 'text-zinc-400 hover:text-white'
              )}
            >
              <PackageCheck className="h-3.5 w-3.5" />
              Delivery Orders
              {activeDeliveriesCount > 0 && (
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.2 text-[10px] font-black',
                    activeTab === 'orders' ? 'bg-black text-[#FCD223]' : 'bg-[#FCD223] text-black'
                  )}
                >
                  {activeDeliveriesCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('config')}
              className={cn(
                'flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer',
                activeTab === 'config'
                  ? 'bg-[#FCD223] text-black shadow-md'
                  : 'text-zinc-400 hover:text-white'
              )}
            >
              <Power className="h-3.5 w-3.5" />
              Store Ordering Status
              <span
                className={cn(
                  'w-2 h-2 rounded-full',
                  isOrderingEnabled ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'
                )}
              />
            </button>
          </div>
        </div>
      </div>

      {/* ──────────────────────────────────────────────────────────────────────────
          SCREEN 30: DELIVERY ORDERS (LIVE DISPATCH & HANDOVER BOARD)
          ────────────────────────────────────────────────────────────────────────── */}
      {activeTab === 'orders' && (
        <div className="space-y-6">
          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl border border-white/10 bg-[#121214] p-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                Active Deliveries
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-black text-white">{activeDeliveriesCount}</span>
                <span className="text-xs text-amber-400 font-bold">In Progress</span>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#121214] p-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                Couriers at Counter
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-black text-purple-400">
                  {orders.filter((o) => o.deliveryStatus === 'AT_SUPERMARKET').length}
                </span>
                <span className="text-xs text-zinc-500">Awaiting Handover</span>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#121214] p-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                Avg. Handover Speed
                Handed Over
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-black text-emerald-400">2.1m</span>
                <span className="text-xs text-emerald-400 font-bold">Fast</span>
                <span className="text-2xl font-black text-emerald-400">
                  {orders.filter((o) => o.handoverStatus === 'HANDED_OVER').length}
                </span>
                <span className="text-xs text-emerald-400 font-bold">Dispatched</span>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#121214] p-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                GOZOLT Fleet Health
                Total Deliveries
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-black text-[#FCD223]">
                  {orders.length > 0 ? '100%' : '—'}
                </span>
                <span className="text-xs text-zinc-500">Dispatch Ready</span>
                <span className="text-2xl font-black text-[#FCD223]">{orders.length}</span>
                <span className="text-xs text-zinc-500">Live Orders</span>
              </div>
            </div>
          </div>

          {/* Filters & Search */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
              {[
                { id: 'ALL', label: 'All Orders' },
                { id: 'ACTIVE', label: 'In Progress' },
                { id: 'AT_COUNTER', label: 'At Counter' },
                { id: 'HANDED_OVER', label: 'Handed Over' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setStatusFilter(tab.id as any)}
                  className={cn(
                    'rounded-xl px-3 py-1.5 text-xs font-bold whitespace-nowrap transition-all border cursor-pointer',
                    statusFilter === tab.id
                      ? 'border-[#FCD223] bg-[#FCD223]/10 text-[#FCD223]'
                      : 'border-white/10 bg-[#121214] text-zinc-400 hover:text-white'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500" />
              <Input
                placeholder="Search Order ID, Driver, Customer..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 text-xs border-white/10 bg-[#121214] text-white"
              />
            </div>
          </div>

          {/* Orders Table / Cards */}
          <div className="space-y-3">
            {filteredOrders.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#121214] p-12 text-center">
                <Truck className="h-10 w-10 text-zinc-600 mx-auto mb-3" />
                <h3 className="font-bold text-white text-sm">No Delivery Orders Found</h3>
                <p className="text-xs text-zinc-400 mt-1">
                  There are no delivery orders matching your filter criteria right now.
                </p>
              </div>
            ) : (
              filteredOrders.map((order) => {
                const isContactRevealed = revealedContacts[order.id];

                return (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-white/10 bg-[#121214] p-5 hover:border-white/20 transition-all shadow-lg"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      {/* Left: Order Info & Items */}
                      <div className="space-y-2 max-w-md">
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-black text-sm text-[#FCD223]">
                            {order.orderNumber}
                          </span>
                          <span className="text-xs text-zinc-500 font-mono">• {order.placedAt}</span>

                          {/* Delivery Status Badge */}
                          <Badge
                            className={cn(
                              'text-[10px] font-bold border font-mono',
                              order.deliveryStatus === 'AWAITING_COURIER' &&
                              'border-amber-500/30 bg-amber-500/10 text-amber-400 animate-pulse',
                              order.deliveryStatus === 'AT_SUPERMARKET' &&
                              'border-purple-500/30 bg-purple-500/10 text-purple-400 animate-pulse',
                              order.deliveryStatus === 'DRIVER_ARRIVING' &&
                              'border-amber-500/30 bg-amber-500/10 text-amber-400',
                              order.deliveryStatus === 'COURIER_ASSIGNED' &&
                              'border-blue-500/30 bg-blue-500/10 text-blue-400',
                              order.deliveryStatus === 'IN_TRANSIT' &&
                              'border-indigo-500/30 bg-indigo-500/10 text-indigo-400',
                              order.deliveryStatus === 'DELIVERED' &&
                              'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                            )}
                          >
                            {order.deliveryStatus.replace(/_/g, ' ')}
                          </Badge>
                        </div>

                        <div>
                          <p className="text-xs font-semibold text-white">
                            Customer: {order.customerName}
                          </p>
                          <p className="text-[11px] text-zinc-400 flex items-center gap-1 mt-0.5">
                            <MapPin className="h-3 w-3 text-zinc-500 shrink-0" />
                            {order.customerAddress}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          {order.items.slice(0, 2).map((item, idx) => (
                            <span
                              key={idx}
                              className="rounded-md border border-white/5 bg-[#18181B] px-2 py-0.5 text-[11px] text-zinc-300"
                            >
                              {item}
                            </span>
                          ))}
                          {order.items.length > 2 && (
                            <button
                              type="button"
                              onClick={() => setViewingProductsOrder(order)}
                              className="inline-flex items-center gap-1 rounded-md border border-[#FCD223]/30 bg-[#FCD223]/10 px-2 py-0.5 text-[11px] font-bold text-[#FCD223] hover:bg-[#FCD223]/20 transition-all cursor-pointer shadow-sm"
                            >
                              <span>+{order.items.length - 2} more</span>
                              <span className="text-zinc-500">•</span>
                              <span className="underline decoration-[#FCD223]/40 hover:decoration-[#FCD223]">
                                View Full Products
                              </span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Middle: Driver & Contact (Subject to permissions) */}
                      <div className="rounded-xl border border-white/5 bg-[#18181B] p-3.5 space-y-2 lg:min-w-[280px]">
                        <div className="flex items-center justify-between">
                          {order.driverPhone ? (
                            <div className="flex items-center gap-2">
                              <div className="rounded-full bg-[#FCD223]/10 p-1.5 text-[#FCD223]">
                                <UserCheck className="h-4 w-4" />
                              </div>
                              <div>
                                <p className="text-xs font-bold text-white flex items-center gap-1.5">
                                  {order.driverName}
                                  <span className="text-[10px] text-zinc-500 font-normal">
                                    ({order.driverVehicle})
                                  </span>
                                </p>
                                <p className="text-[10px] text-zinc-400 font-mono">
                                  Plate: {order.driverPlate}
                                </p>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <div className="rounded-full bg-amber-500/10 p-1.5 text-amber-400">
                                <Clock className="h-4 w-4 animate-spin text-amber-400" />
                              </div>
                              <div>
                                <p className="text-xs font-bold text-amber-300">Searching for Courier</p>
                                <p className="text-[10px] text-zinc-400">Awaiting acceptance from driver app</p>
                              </div>
                            </div>
                          )}

                          <Badge
                            className={cn(
                              'text-[9px] font-bold font-mono tracking-wider border uppercase',
                              order.orderStatus === 'READY_FOR_PICKUP'
                                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
                                : order.orderStatus === 'PREPARING' ||
                                  order.orderStatus === 'PICKING_ITEMS' ||
                                  order.orderStatus === 'PACKING'
                                  ? 'border-blue-500/40 bg-blue-500/15 text-blue-400'
                                  : order.orderStatus === 'AWAITING_SUPPLIER'
                                    ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                                    : order.orderStatus === 'PICKED_UP' ||
                                      order.orderStatus === 'ON_THE_WAY' ||
                                      order.orderStatus === 'ARRIVING_SOON' ||
                                      order.orderStatus === 'ARRIVED_AT_CUSTOMER'
                                      ? 'border-indigo-500/40 bg-indigo-500/15 text-indigo-400'
                                      : order.orderStatus === 'COMPLETED' ||
                                        order.orderStatus === 'DELIVERED'
                                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
                                        : 'border-zinc-500/30 bg-zinc-800/40 text-zinc-300'
                            )}
                          >
                            {order.orderStatus.replace(/_/g, ' ')}
                          </Badge>
                        </div>

                        {/* Driver Contact - Subject to Permissions */}
                        {order.driverPhone ? (
                          <div className="flex items-center justify-between pt-1 border-t border-white/5">
                            <div className="flex items-center gap-1.5 text-xs text-zinc-400">
                              <Phone className="h-3.5 w-3.5 text-zinc-500" />
                              <span className="font-mono text-xs text-white">
                                {isContactRevealed
                                  ? order.driverPhone
                                  : `${order.driverPhone.slice(0, 8)}••••`}
                              </span>
                            </div>

                            <button
                              onClick={() => toggleContactReveal(order.id)}
                              className="flex items-center gap-1 text-[11px] text-[#FCD223] hover:underline cursor-pointer"
                              title="Driver contact protected by privacy policy"
                            >
                              {isContactRevealed ? (
                                <>
                                  <EyeOff className="h-3 w-3" /> Hide
                                </>
                              ) : (
                                <>
                                  <Eye className="h-3 w-3" /> Reveal Contact
                                </>
                              )}
                            </button>
                          </div>
                        ) : (
                          <div className="pt-1 border-t border-white/5 flex items-center justify-between text-[11px] text-zinc-500 italic">
                            <span>Awaiting driver acceptance on driver app</span>
                            <Badge className="border-amber-500/30 bg-amber-500/10 text-amber-400 text-[9px] font-mono">
                              AWAITING DRIVER
                            </Badge>
                          </div>
                        )}
                      </div>

                      {/* Right: Collection Time & Handover Actions */}
                      <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-3">
                        <div className="text-left lg:text-right">
                          <div className="flex items-center gap-1.5 lg:justify-end text-xs text-zinc-400">
                            <Clock className="h-3.5 w-3.5 text-zinc-500" />
                            <span>Collection Time:</span>
                            <strong className="text-white font-mono">{order.collectionTime}</strong>
                          </div>

                          <div className="mt-1">
                            {order.handoverStatus === 'HANDED_OVER' ? (
                              <span className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1 lg:justify-end">
                                <Check className="h-3 w-3" /> Handed Over &amp; Dispatched
                              </span>
                            ) : !order.driverPhone ? (
                              <span className="text-[11px] text-zinc-400 font-semibold">
                                Awaiting courier assignment
                              </span>
                            ) : order.estimatedArrivalMins > 0 ? (
                              <span className="text-[11px] text-amber-400 font-semibold">
                                Courier arriving in {order.estimatedArrivalMins} mins
                              </span>
                            ) : (
                              <span className="text-[11px] text-purple-400 font-semibold animate-pulse">
                                Courier assigned
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Handover Action */}
                        <div className="flex items-center gap-2">
                          {order.handoverStatus === 'HANDED_OVER' ? (
                            <Badge className="border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-xs py-1 px-3">
                              Handover Completed
                            </Badge>
                          ) : (
                            <Button
                              size="sm"
                              disabled={!order.driverPhone || order.orderStatus !== 'READY_FOR_PICKUP'}
                              title={
                                !order.driverPhone
                                  ? 'Awaiting driver assignment'
                                  : order.orderStatus !== 'READY_FOR_PICKUP'
                                    ? 'Mark order as Ready for Pickup first'
                                    : undefined
                              }
                              onClick={() => openHandoverModal(order)}
                              className="bg-[#FCD223] text-black font-bold hover:bg-[#FCD223]/90 disabled:opacity-40 disabled:cursor-not-allowed text-xs shadow-md shadow-[#FCD223]/10"
                            >
                              <PackageCheck className="mr-1.5 h-3.5 w-3.5" />
                              {order.driverPhone ? 'Verify & Hand Over' : 'Awaiting Driver'}
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ──────────────────────────────────────────────────────────────────────────
          SCREEN 29: STORE ORDERING AVAILABILITY (MASTER TOGGLE)
          ────────────────────────────────────────────────────────────────────────── */}
      {activeTab === 'config' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Store className="h-5 w-5 text-[#FCD223]" />
                Supermarket Ordering Availability
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Enable or disable ordering from your supermarket. This directly controls your supermarket&apos;s visibility and checkout status on the GOZOLT customer app.
              </p>
            </div>
          </div>

          {/* Master Ordering Switch Card */}
          <div className="rounded-2xl border border-white/10 bg-[#121214] p-6 space-y-6 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-6">
              <div className="space-y-1">
                <div className="flex items-center gap-2.5">
                  <span className="text-sm font-bold text-white">Accept Customer Orders</span>
                  <Badge
                    className={cn(
                      'text-[10px] font-bold border',
                      isOrderingEnabled
                        ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-400'
                        : 'border-red-500/30 bg-red-500/15 text-red-400'
                    )}
                  >
                    {isOrderingEnabled ? '• ONLINE & ACCEPTING ORDERS' : '• STORE CURRENTLY CLOSED'}
                  </Badge>
                </div>
                <p className="text-xs text-zinc-400">
                  {isOrderingEnabled
                    ? 'Your supermarket is live and accepting orders. Customers can view products and complete checkout.'
                    : 'Ordering is paused. Customers will see your supermarket as closed and cannot place orders.'}
                </p>
              </div>

              {/* Master Toggle */}
              <div className="flex items-center gap-3 shrink-0">
                <span
                  className={cn(
                    'text-xs font-bold',
                    isOrderingEnabled ? 'text-emerald-400' : 'text-zinc-500'
                  )}
                >
                  {isOrderingEnabled ? 'Ordering Enabled' : 'Ordering Disabled'}
                </span>

                <button
                  type="button"
                  role="switch"
                  aria-checked={isOrderingEnabled}
                  disabled={isUpdatingStatus}
                  onClick={toggleOrderingStatus}
                  className={cn(
                    'relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#FCD223] focus:ring-offset-2 focus:ring-offset-[#0A0A0A]',
                    isOrderingEnabled ? 'bg-emerald-500' : 'bg-zinc-700',
                    isUpdatingStatus && 'opacity-50 cursor-wait'
                  )}
                >
                  <span
                    className={cn(
                      'pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out',
                      isOrderingEnabled ? 'translate-x-5' : 'translate-x-0'
                    )}
                  />
                </button>
              </div>
            </div>

            {/* Status Information Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div
                className={cn(
                  'rounded-xl border p-4 space-y-2 transition-all',
                  isOrderingEnabled
                    ? 'border-emerald-500/30 bg-emerald-500/5'
                    : 'border-white/5 bg-[#18181B] opacity-60'
                )}
              >
                <div className="flex items-center gap-2 text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                  <span className="text-xs font-bold">When Enabled (Online)</span>
                </div>
                <ul className="text-xs text-zinc-400 space-y-1 list-disc list-inside">
                  <li>Supermarket appears in the GOZOLT Customer App listing with ratings, delivery time, and departments.</li>
                  <li>Customers can open your supermarket, view aisles, select grocery products, customize pack sizes, and proceed to checkout.</li>
                </ul>
              </div>

              <div
                className={cn(
                  'rounded-xl border p-4 space-y-2 transition-all',
                  !isOrderingEnabled
                    ? 'border-amber-500/30 bg-amber-500/5'
                    : 'border-white/5 bg-[#18181B] opacity-60'
                )}
              >
                <div className="flex items-center gap-2 text-amber-400">
                  <XCircle className="h-4 w-4" />
                  <span className="text-xs font-bold">When Disabled (Offline)</span>
                </div>
                <ul className="text-xs text-zinc-400 space-y-1 list-disc list-inside">
                  <li>Supermarket is displayed as <strong className="text-zinc-300">Closed</strong> on the customer app.</li>
                  <li>Customers see banner: &quot;Closed. This supermarket is currently not accepting orders.&quot;</li>
                  <li>Checkout button is disabled so no unexpected orders are placed.</li>
                </ul>
              </div>
            </div>

            {/* Sync Badge */}
            <div className="rounded-xl border border-white/5 bg-[#18181B] p-4 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 text-zinc-400">
                <Smartphone className="h-4 w-4 text-[#FCD223]" />
                <div>
                  <span className="font-semibold text-white">Real-Time Mobile App Synchronization</span>
                  <p className="text-[11px] text-zinc-500">Status changes reflect instantly across customer iOS and Android apps connected to the GOZOLT network.</p>
                </div>
              </div>
              <Badge className="border-white/10 bg-white/5 text-zinc-300 font-mono text-[10px] shrink-0">
                SYNC: REAL-TIME
              </Badge>
            </div>
          </div>

          {/* Delivery & Ordering Parameters Configuration */}
          <div className="rounded-2xl border border-white/10 bg-[#121214] p-6 space-y-6 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/5 pb-4">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Truck className="h-5 w-5 text-[#FCD223]" />
                  Supermarket Delivery &amp; Fulfillment Settings
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Configure basket thresholds, picking &amp; packing duration, customer delivery SLA, and courier loading bay instructions.
                </p>
              </div>

              <Button
                onClick={handleSaveDeliveryConfig}
                disabled={isSavingConfig}
                className="bg-[#FCD223] font-bold text-black hover:bg-[#FCD223]/90 text-xs shrink-0 shadow-md shadow-[#FCD223]/10"
              >
                {isSavingConfig ? (
                  <>
                    <RefreshCw className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Saving Changes...
                  </>
                ) : (
                  <>
                    <Save className="mr-1.5 h-3.5 w-3.5" />
                    Save Configuration
                  </>
                )}
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Minimum Order Amount */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
                  <Euro className="h-3.5 w-3.5 text-[#FCD223]" />
                  Minimum Order Amount (€) *
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-zinc-400">€</span>
                  <Input
                    type="number"
                    step="0.50"
                    min="0"
                    max="500"
                    placeholder="20.00"
                    value={minOrder}
                    onChange={(e) => setMinOrder(e.target.value)}
                    className="pl-7 text-xs border-white/10 bg-[#18181B] text-white font-bold"
                  />
                </div>
                <p className="text-[11px] text-zinc-500">
                  Minimum grocery basket value required before customers can complete checkout.
                </p>
              </div>

              {/* Picking & Preparation Time */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Timer className="h-3.5 w-3.5 text-[#FCD223]" />
                    Order Picking &amp; Packing Time *
                  </span>
                  <span className="text-[10px] text-zinc-400 font-mono">Range (&gt; 0 mins)</span>
                </label>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Input
                      type="number"
                      min="1"
                      placeholder="15"
                      value={prepMinMins}
                      onKeyDown={(e) => ['-', '+', 'e', 'E', '.'].includes(e.key) && e.preventDefault()}
                      onChange={(e) => handlePositiveInt(e.target.value, setPrepMinMins)}
                      className="pr-10 text-xs border-white/10 bg-[#18181B] text-white font-bold text-center"
                    />
                    <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-zinc-400 select-none">
                      min
                    </span>
                  </div>
                  <span className="text-zinc-500 font-bold text-sm select-none">–</span>
                  <div className="relative flex-1">
                    <Input
                      type="number"
                      min="1"
                      placeholder="20"
                      value={prepMaxMins}
                      onKeyDown={(e) => ['-', '+', 'e', 'E', '.'].includes(e.key) && e.preventDefault()}
                      onChange={(e) => handlePositiveInt(e.target.value, setPrepMaxMins)}
                      className="pr-10 text-xs border-white/10 bg-[#18181B] text-white font-bold text-center"
                    />
                    <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-zinc-400 select-none">
                      min
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-zinc-500">
                  Store staff picking SLA in minutes (e.g. 15–20 min). Customer delivery SLA is calculated automatically based on distance.
                </p>
              </div>

              {/* Delivery Instructions */}
              <div className="md:col-span-2 space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-[#FCD223]" />
                  Delivery Instructions &amp; Courier Bay Notes
                </label>
                <textarea
                  rows={3}
                  placeholder="Enter specific courier collection instructions (e.g. Courier entrance at loading bay #3, ring supermarket dispatch bell, bags organized by order number)..."
                  value={deliveryInstructions}
                  onChange={(e) => setDeliveryInstructions(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#18181B] p-3 text-xs text-white placeholder-zinc-500 focus:border-[#FCD223] focus:outline-none resize-none leading-relaxed"
                />
                <p className="text-[11px] text-zinc-500">
                  Displayed on the GOZOLT Courier App upon driver assignment and arrival at your supermarket.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ──────────────────────────────────────────────────────────────────────────
          MODAL: COURIER HANDOVER PIN VERIFICATION
          ────────────────────────────────────────────────────────────────────────── */}
      <Dialog open={isHandoverModalOpen} onOpenChange={setIsHandoverModalOpen}>
        <DialogContent className="max-w-md rounded-2xl border border-white/10 bg-[#121214] text-white p-6 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-white flex items-center gap-2">
              <PackageCheck className="h-5 w-5 text-[#FCD223]" />
              Verify Courier Handover PIN
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              Ask courier <strong className="text-white">{selectedOrderForHandover?.driverName}</strong> for the 4-digit PIN displayed on their GOZOLT Driver App to release the grocery bags.
            </DialogDescription>
          </DialogHeader>

          {selectedOrderForHandover && (
            <div className="space-y-4 py-2">
              <div className="rounded-xl border border-white/5 bg-[#18181B] p-3 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-zinc-400">Order Number</span>
                  <span className="font-mono font-bold text-[#FCD223]">
                    {selectedOrderForHandover.orderNumber}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Customer</span>
                  <span className="text-white font-semibold">{selectedOrderForHandover.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Assigned Driver</span>
                  <span className="text-white font-semibold">
                    {selectedOrderForHandover.driverName} ({selectedOrderForHandover.driverVehicle})
                  </span>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-300 block mb-1.5 text-center">
                  Enter 4-Digit Handover PIN
                </label>
                <Input
                  type="text"
                  maxLength={4}
                  value={enteredPin}
                  onChange={(e) => setEnteredPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="••••"
                  className="text-center font-mono text-2xl tracking-[0.5em] h-14 bg-[#18181B] border-white/10 rounded-xl text-white focus:border-[#FCD223]"
                  autoFocus
                />
                <p className="text-[11px] text-zinc-500 text-center mt-1">
                  Reference PIN on driver device: {selectedOrderForHandover.collectionPin}
                </p>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isConfirmingHandover}
              onClick={() => setIsHandoverModalOpen(false)}
              className="rounded-xl border-white/10 text-zinc-400 hover:text-white"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={confirmHandover}
              disabled={enteredPin.trim().length < 4 || isConfirmingHandover}
              className="rounded-xl bg-[#FCD223] font-bold text-black hover:bg-[#FCD223]/90 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {isConfirmingHandover ? (
                <>
                  <RefreshCw className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  Confirming Handover...
                </>
              ) : (
                'Confirm Handover'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ──────────────────────────────────────────────────────────────────────────
          MODAL: VIEW FULL PRODUCTS LIST
          ────────────────────────────────────────────────────────────────────────── */}
      <Dialog open={!!viewingProductsOrder} onOpenChange={() => setViewingProductsOrder(null)}>
        <DialogContent className="max-w-md rounded-2xl border border-white/10 bg-[#121214] text-white p-6 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-white flex items-center justify-between">
              <span className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-[#FCD223]" />
                All Products List
              </span>
              <span className="font-mono text-sm text-[#FCD223]">
                {viewingProductsOrder?.orderNumber}
              </span>
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              Complete grocery items manifest for customer {viewingProductsOrder?.customerName} ({viewingProductsOrder?.items.length} items total)
            </DialogDescription>
          </DialogHeader>

          {viewingProductsOrder && (
            <div className="space-y-4 py-2 text-xs">
              <div className="rounded-xl border border-white/5 bg-[#18181B] p-3 space-y-1">
                <div className="flex justify-between">
                  <span className="text-zinc-400">Customer</span>
                  <span className="text-white font-semibold">{viewingProductsOrder.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Delivery Address</span>
                  <span className="text-white text-right max-w-[220px] truncate">{viewingProductsOrder.customerAddress}</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-white/5">
                  <span className="text-zinc-400">Total Basket Value</span>
                  <span className="text-emerald-400 font-mono font-bold">€{viewingProductsOrder.totalAmount.toFixed(2)}</span>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  Itemized Grocery Products ({viewingProductsOrder.items.length})
                </p>
                <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1 divide-y divide-white/5">
                  {viewingProductsOrder.items.map((item, idx) => (
                    <div key={idx} className="pt-1.5 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="flex h-5 w-5 items-center justify-center rounded-md bg-white/5 font-mono text-[10px] font-bold text-[#FCD223]">
                          {idx + 1}
                        </span>
                        <span className="font-medium text-white">{item}</span>
                      </div>
                      <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-[10px] py-0 px-1.5 font-semibold">
                        Packed
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setViewingProductsOrder(null)}
              className="rounded-xl border-white/10 text-zinc-300 hover:text-white text-xs"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
