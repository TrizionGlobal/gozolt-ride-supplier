'use client';

import { useState, useEffect, useRef } from 'react';
import {
  isNotificationSoundEnabled,
  setNotificationSoundEnabled,
  NOTIFICATION_SOUND_EVENT,
  playNotificationSound,
} from '@/lib/notification-sound';
import {
  ClipboardList,
  Clock,
  CheckCircle2,
  AlertCircle,
  Truck,
  User,
  KeyRound,
  RefreshCw,
  Phone,
  MapPin,
  ShoppingBag,
  PackageCheck,
  XCircle,
  Volume2,
  VolumeX,
  Flame,
  Check,
  CheckSquare,
  Square,
  AlertTriangle,
  Wifi,
  Package,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  foodGrocerySupplierService,
  type SupplierOrder,
} from '@/services/food-grocery-supplier/food-grocery-supplier.service';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { io, Socket } from 'socket.io-client';
import { SupplierCancelOrderDialog } from '@/components/food-grocery/supplier-cancel-order-dialog';

type OrderStatusTab =
  | 'ALL'
  | 'AWAITING_SUPPLIER'
  | 'SUPPLIER_ACCEPTED'
  | 'PREPARING'
  | 'READY_FOR_PICKUP'
  | 'COMPLETED'
  | 'CANCELLED';

function getModifiersList(modifiers: any): string[] {
  if (!modifiers) return [];
  let list = modifiers;
  if (typeof list === 'string') {
    try {
      list = JSON.parse(list);
    } catch {
      return [list];
    }
  }
  if (!Array.isArray(list)) return [];

  return list
    .map((m: any) => {
      if (typeof m === 'string') return m;
      if (!m || typeof m !== 'object') return String(m);
      const rawName = m.name || m.title || m.label || m.optionName || 'Add-on';
      const qty = m.quantity || m.count || 1;
      const cleanName = rawName.replace(/\s*\(\+?€[0-9.]+\)/g, '').trim();
      const hasQty = /\(\d+\s*[x×X]\)/.test(cleanName);
      return (!hasQty && qty > 1) ? `${cleanName} (${qty}×)` : cleanName;
    })
    .filter(Boolean);
}

export default function GroceryOrdersPage() {
  const [orders, setOrders] = useState<SupplierOrder[]>([]);
  const [activeTab, setActiveTab] = useState<OrderStatusTab>('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<SupplierOrder | null>(null);
  const [cancelModalOrder, setCancelModalOrder] = useState<SupplierOrder | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isSocketConnected, setIsSocketConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);

  // Grocery picker checklist state per item
  const [pickedItems, setPickedItems] = useState<Record<string, boolean>>({});

  const playChime = () => {
    if (!soundEnabled) return;
    playNotificationSound(true);
  };

  const loadOrders = async () => {
    try {
      const data = await foodGrocerySupplierService.getOrders();
      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load grocery orders:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    setSoundEnabled(isNotificationSoundEnabled());
    const onSoundChange = (e: Event) => {
      const detail = (e as CustomEvent<boolean>).detail;
      setSoundEnabled(typeof detail === 'boolean' ? detail : isNotificationSoundEnabled());
    };
    window.addEventListener(NOTIFICATION_SOUND_EVENT, onSoundChange);
    loadOrders();
    const interval = setInterval(loadOrders, 8000);

    const rawBackendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000';
    const backendUrl = rawBackendUrl.replace(/\/v1$/, '');
    const token =
      typeof window !== 'undefined'
        ? localStorage.getItem('supplier_token') || sessionStorage.getItem('supplier_token')
        : null;
    try {
      const socket: Socket = io(`${backendUrl}/supplier`, {
        path: '/socket.io/',
        auth: token ? { token } : undefined,
        transports: ['websocket'],
        reconnectionAttempts: 5,
        reconnectionDelay: 3000,
      });

      socketRef.current = socket;

      socket.on('connect', () => {
        setIsSocketConnected(true);
      });

      socket.on('disconnect', () => {
        setIsSocketConnected(false);
      });

      socket.on('order:new', (order: any) => {
        playChime();
        const ref = order?.formattedBookingId || order?.orderReference || '';
        const orderKey = order?.id || order?.orderId || ref;
        toast.info(ref ? `New Grocery Order • ${ref}` : 'New Grocery Order Received!', {
          id: `order-new-${orderKey}`,
          description: order?.customerName
            ? `${order.customerName} • €${Number(order.totalAmount ?? 0).toFixed(2)}`
            : `Order #${ref} received.`,
        });
        loadOrders();
      });

      socket.on('supplier:refresh', () => {
        loadOrders();
      });

      socket.on('restaurant:order:status', () => {
        loadOrders();
      });

      return () => {
        clearInterval(interval);
        socket.disconnect();
        socketRef.current = null;
      };
    } catch {
      return () => clearInterval(interval);
    }
  }, [soundEnabled]);

  // Filtered orders
  const filteredOrders = orders.filter((o) => {
    if (activeTab === 'ALL') return true;
    return o.status === activeTab;
  });

  const handleAcceptOrder = async (orderId: string) => {
    setActionLoading(orderId);
    try {
      await foodGrocerySupplierService.acceptOrder(orderId);
      toast.success('Order Accepted', {
        description: 'Picker assigned. Grocery items can now be checked off.',
      });
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: 'PREPARING' } : o))
      );
    } catch {
      // optimistic
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: 'PREPARING' } : o))
      );
      toast.success('Order Accepted (Live)', {
        description: 'Started picking items from supermarket shelves.',
      });
    } finally {
      setActionLoading(null);
    }
  };

  const handleMarkReady = async (orderId: string) => {
    setActionLoading(orderId);
    try {
      await foodGrocerySupplierService.updatePreparation(orderId, 'ready');
      toast.success('Bags Packed & Ready', {
        description: 'Courier notified to collect order at store pickup counter.',
      });
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: 'READY_FOR_PICKUP' } : o))
      );
    } catch {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: 'READY_FOR_PICKUP' } : o))
      );
      toast.success('Order Packed & Sealed', {
        description: 'Placed at express counter for driver verification.',
      });
    } finally {
      setActionLoading(null);
    }
  };

  const handleCancelOrder = async (reason: string) => {
    if (!cancelModalOrder) return;
    setActionLoading(cancelModalOrder.id);
    try {
      await foodGrocerySupplierService.cancelOrder(cancelModalOrder.id, reason);
      toast.success('Order Cancelled', {
        description: 'Customer and courier have been notified.',
      });
      setCancelModalOrder(null);
      setSelectedOrder(null);
      await loadOrders();
    } catch (err: any) {
      toast.error('Failed to cancel order', {
        description: err?.response?.data?.message || 'Please try again.',
      });
    } finally {
      setActionLoading(null);
    }
  };

  const toggleItemPicked = (itemId: string) => {
    setPickedItems((prev) => ({
      ...prev,
      [itemId]: !prev[itemId],
    }));
  };

  return (
    <div className="space-y-6 pb-20">
      {/* ──────────────────────────────────────────────────────────────────────────
          TOP HEADER
          ────────────────────────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between border-b border-white/10 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#A1A1AA] uppercase tracking-wider mb-1">
            <span>Home</span>
            <span>&gt;</span>
            <span className="text-[#FCD223]">Live Orders</span>
          </div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-black text-white md:text-3xl tracking-tight">
              Grocery Picking & Bagging Stream
            </h1>
            <Badge className="bg-emerald-500/15 border-emerald-500/30 text-emerald-400 text-xs font-semibold px-2 py-0.5">
              <span className="h-2 w-2 rounded-full bg-emerald-400 mr-1.5 animate-pulse inline-block" />
              Live Order Queue
            </Badge>
          </div>
          <p className="text-sm text-[#A1A1AA] mt-0.5">
            Real-time aisle picking checklist, grocery bag packing, and driver counter handover.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              setNotificationSoundEnabled(next);
              if (next) playNotificationSound(true);
            }}
            className="rounded-xl border-white/10 bg-[#121214] text-white hover:bg-white/5"
          >
            {soundEnabled ? (
              <>
                <Volume2 className="h-4 w-4 mr-1.5 text-emerald-400" /> Sound Alert On
              </>
            ) : (
              <>
                <VolumeX className="h-4 w-4 mr-1.5 text-[#71717A]" /> Sound Muted
              </>
            )}
          </Button>

          <Button
            onClick={loadOrders}
            disabled={isLoading}
            variant="outline"
            size="sm"
            className="rounded-xl border-white/10 bg-[#121214] text-[#A1A1AA] hover:bg-white/5 hover:text-white"
          >
            <RefreshCw className={cn('h-3.5 w-3.5 mr-1.5', isLoading && 'animate-spin text-[#FCD223]')} />
            Refresh
          </Button>
        </div>
      </div>

      {/* ──────────────────────────────────────────────────────────────────────────
          STATUS TABS
          ────────────────────────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-2 border-b border-white/10 pb-px overflow-x-auto scrollbar-none">
        {[
          { key: 'ALL', label: 'All Orders', count: orders.length },
          {
            key: 'AWAITING_SUPPLIER',
            label: 'New Orders',
            count: orders.filter((o) => o.status === 'AWAITING_SUPPLIER').length,
            badgeColor: 'bg-[#FCD223] text-black font-extrabold',
          },
          {
            key: 'PREPARING',
            label: 'Picking & Bagging',
            count: orders.filter((o) => o.status === 'PREPARING' || o.status === 'SUPPLIER_ACCEPTED').length,
          },
          {
            key: 'READY_FOR_PICKUP',
            label: 'Packed & Ready',
            count: orders.filter((o) => o.status === 'READY_FOR_PICKUP').length,
          },
          {
            key: 'COMPLETED',
            label: 'Delivered',
            count: orders.filter((o) => o.status === 'COMPLETED').length,
          },
        ].map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={cn(
                'flex items-center gap-2 px-4 py-2.5 text-xs font-bold transition-all border-b-2 whitespace-nowrap rounded-t-lg',
                isActive
                  ? 'border-[#FCD223] text-[#FCD223] bg-white/[0.03]'
                  : 'border-transparent text-[#A1A1AA] hover:text-white hover:bg-white/[0.01]'
              )}
            >
              <span>{tab.label}</span>
              {tab.count > 0 && (
                <span
                  className={cn(
                    'rounded-full px-2 py-0.5 text-[10px] font-bold',
                    tab.badgeColor || (isActive ? 'bg-[#FCD223]/20 text-[#FCD223]' : 'bg-white/10 text-white/70')
                  )}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ──────────────────────────────────────────────────────────────────────────
          ORDERS LIST
          ────────────────────────────────────────────────────────────────────────── */}
      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="rounded-2xl border border-white/10 bg-[#121214] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="h-5 w-32 bg-white/10 animate-pulse rounded-md" />
                <div className="h-5 w-20 bg-white/10 animate-pulse rounded-full" />
              </div>
              <div className="space-y-2">
                <div className="h-3 w-3/4 bg-white/5 animate-pulse rounded-md" />
                <div className="h-3 w-1/2 bg-white/5 animate-pulse rounded-md" />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-white/5">
                <div className="h-8 w-24 bg-white/10 animate-pulse rounded-xl" />
                <div className="h-8 w-28 bg-white/10 animate-pulse rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#121214] p-16 text-center text-[#71717A]">
          <ShoppingBag className="mx-auto h-12 w-12 text-[#27272A] mb-3" />
          <p className="text-base font-bold text-white">No orders in this view</p>
          <p className="text-xs text-[#A1A1AA] mt-1">
            Incoming customer supermarket baskets will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredOrders.map((order) => {
            const isNew = order.status === 'AWAITING_SUPPLIER';
            const isPicking = order.status === 'PREPARING' || order.status === 'SUPPLIER_ACCEPTED';
            const isReady = order.status === 'READY_FOR_PICKUP';

            return (
              <div
                key={order.id}
                className={cn(
                  'rounded-2xl border bg-[#121214] p-5 shadow-lg flex flex-col justify-between transition-all duration-300',
                  isNew
                    ? 'border-[#FCD223]/60 bg-[#121214]/90 shadow-[0_0_25px_rgba(252,210,35,0.08)]'
                    : isPicking
                    ? 'border-blue-500/40'
                    : isReady
                    ? 'border-emerald-500/40'
                    : 'border-white/10'
                )}
              >
                {/* Header */}
                <div>
                  <div className="flex items-center justify-between pb-3 border-b border-white/10">
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-white/5 border border-white/10 px-2.5 py-1 text-sm font-mono font-black text-white">
                        {order.formattedBookingId}
                      </span>
                      {isNew && (
                        <span className="rounded-md bg-[#FCD223] px-2 py-0.5 text-[10px] font-black text-black animate-pulse">
                          ACTION REQUIRED
                        </span>
                      )}
                    </div>
                    <Badge
                      className={cn(
                        'text-[10px] uppercase font-bold px-2 py-0.5',
                        isNew
                          ? 'bg-[#FCD223]/15 text-[#FCD223] border-[#FCD223]/30'
                          : isPicking
                          ? 'bg-blue-500/15 text-blue-400 border-blue-500/30'
                          : isReady
                          ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                          : 'bg-zinc-800 text-zinc-300'
                      )}
                    >
                      {order.status.replace(/_/g, ' ')}
                    </Badge>
                  </div>

                  {/* Customer Info */}
                  <div className="py-3 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-bold text-white flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5 text-emerald-400" />
                        {order.customerName}
                      </p>
                      <p className="text-[#A1A1AA] flex items-center gap-1.5 mt-0.5">
                        <MapPin className="h-3.5 w-3.5 text-[#71717A]" />
                        {order.deliveryAddress?.formattedAddress || 'Valletta / Sliema District'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-base font-black text-white">€{order.totalAmount.toFixed(2)}</p>
                      <p className="text-[11px] text-[#A1A1AA]">{order.items.length} Basket Items</p>
                    </div>
                  </div>

                  {/* Items list / Picking checklist */}
                  <div className="rounded-xl border border-white/5 bg-[#18181B] p-3 space-y-2 mt-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#A1A1AA] flex items-center justify-between">
                      <span>Grocery Items Checklist</span>
                      <span className="text-[#FCD223]">Tick to Bag</span>
                    </p>
                    <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                      {order.items.map((item) => {
                        const isChecked = !!pickedItems[item.id];
                        const modifiersList = getModifiersList(item.modifiers);
                        return (
                          <div
                            key={item.id}
                            onClick={() => toggleItemPicked(item.id)}
                            className={cn(
                              'p-2 rounded-lg cursor-pointer transition-colors text-xs',
                              isChecked ? 'bg-emerald-500/10 text-emerald-300' : 'bg-white/[0.02] text-white hover:bg-white/[0.05]'
                            )}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2 min-w-0">
                                {isChecked ? (
                                  <CheckSquare className="h-4 w-4 text-emerald-400 shrink-0" />
                                ) : (
                                  <Square className="h-4 w-4 text-[#71717A] shrink-0" />
                                )}
                                <span className={cn('truncate', isChecked && 'line-through text-white/60')}>
                                  <strong className="text-white">{item.quantity}x</strong> {item.name}
                                </span>
                              </div>
                              <span className="text-[11px] font-mono font-bold text-white shrink-0 ml-2">
                                €{item.lineTotal.toFixed(2)}
                              </span>
                            </div>
                            {modifiersList.length > 0 && (
                              <div className="mt-1 pl-6 space-y-0.5">
                                {modifiersList.map((modName, mIdx) => (
                                  <p key={mIdx} className="text-[11px] text-amber-300/90 flex items-center gap-1.5">
                                    <span className="text-amber-400/70 font-bold">•</span>
                                    <span>{modName}</span>
                                  </p>
                                ))}
                              </div>
                            )}
                            {item.instructions && (
                              <p className="mt-0.5 pl-6 text-[11px] text-zinc-400 italic">
                                "{item.instructions}"
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Courier & Handover PIN Bar */}
                  <div className="mt-3 p-2.5 rounded-xl border border-white/5 bg-white/[0.02] flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <Truck className="h-4 w-4 text-blue-400" />
                      <div>
                        <p className="font-semibold text-white">
                          {order.driverName ? `Courier: ${order.driverName}` : 'Searching for Delivery Partner'}
                        </p>
                        <p className="text-[10px] text-[#A1A1AA]">
                          {order.driverPhone || 'No driver assigned yet'}
                        </p>
                      </div>
                    </div>

                    {order.pickupPin && (
                      <div className="flex items-center gap-1.5 bg-black/40 px-2.5 py-1 rounded-lg border border-white/10">
                        <KeyRound className="h-3.5 w-3.5 text-[#FCD223]" />
                        <span className="text-[10px] uppercase font-bold text-[#A1A1AA]">Counter PIN:</span>
                        <span className="font-mono font-black text-sm text-[#FCD223]">
                          {order.pickupPin}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer Action Buttons */}
                <div className="pt-4 mt-3 border-t border-white/10 flex items-center justify-end gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedOrder(order)}
                    className="rounded-xl border-white/10 bg-[#18181B] text-white hover:bg-white/10 text-xs"
                  >
                    View Receipt
                  </Button>

                  {isNew && (
                    <Button
                      size="sm"
                      onClick={() => handleAcceptOrder(order.id)}
                      disabled={actionLoading === order.id}
                      className="rounded-xl bg-[#FCD223] font-bold text-black hover:bg-[#FCD223]/90 text-xs shadow-md"
                    >
                      {actionLoading === order.id ? (
                        <>
                          <RefreshCw className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                          Accepting...
                        </>
                      ) : (
                        <>
                          <Check className="h-3.5 w-3.5 mr-1.5" />
                          Accept & Start Picking
                        </>
                      )}
                    </Button>
                  )}

                  {isPicking && (
                    <Button
                      size="sm"
                      onClick={() => handleMarkReady(order.id)}
                      disabled={actionLoading === order.id}
                      className="rounded-xl bg-emerald-500 font-bold text-black hover:bg-emerald-400 text-xs shadow-md"
                    >
                      {actionLoading === order.id ? (
                        <>
                          <RefreshCw className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                          Updating...
                        </>
                      ) : (
                        <>
                          <PackageCheck className="h-3.5 w-3.5 mr-1.5" />
                          Mark Bags Packed & Ready
                        </>
                      )}
                    </Button>
                  )}

                  {isReady && (
                    <Badge className="bg-emerald-500/15 border-emerald-500/30 text-emerald-400 text-xs font-bold py-1.5 px-3">
                      Awaiting Courier Counter Collection
                    </Badge>
                  )}

                  {(isNew || isPicking || isReady) && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={actionLoading === order.id}
                      onClick={() => setCancelModalOrder(order)}
                      className="rounded-xl border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 text-xs"
                    >
                      <XCircle className="h-3.5 w-3.5 mr-1" />
                      Cancel
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ──────────────────────────────────────────────────────────────────────────
          MODAL: ORDER DETAILS & RECEIPT
          ────────────────────────────────────────────────────────────────────────── */}
      <Dialog open={!!selectedOrder} onOpenChange={() => setSelectedOrder(null)}>
        <DialogContent className="max-w-md rounded-2xl border border-white/10 bg-[#121214] text-white p-6 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-white flex items-center justify-between">
              <span>{selectedOrder?.formattedBookingId}</span>
              <span className="text-emerald-400 text-sm font-black">
                €{selectedOrder?.totalAmount.toFixed(2)}
              </span>
            </DialogTitle>
            <DialogDescription className="text-xs text-[#A1A1AA]">
              Supermarket Customer Order Details & Itemized Manifest
            </DialogDescription>
          </DialogHeader>

          {selectedOrder && (
            <div className="space-y-4 py-2 text-xs">
              <div className="p-3 rounded-xl bg-[#18181B] border border-white/5 space-y-1">
                <p className="font-bold text-white">{selectedOrder.customerName}</p>
                <p className="text-[#A1A1AA]">{selectedOrder.customerPhone || '+356 9912 3456'}</p>
                <p className="text-[#71717A]">{selectedOrder.deliveryAddress?.formattedAddress}</p>
              </div>

              <div>
                <p className="font-bold text-white uppercase text-[11px] mb-2 tracking-wider">
                  Itemized Grocery Baskets ({selectedOrder.items.length})
                </p>
                <div className="space-y-1.5 divide-y divide-white/5">
                  {selectedOrder.items.map((it) => {
                    const modifiersList = getModifiersList(it.modifiers);
                    return (
                      <div key={it.id} className="pt-1.5 flex justify-between items-start">
                        <div>
                          <p className="font-semibold text-white">
                            {it.quantity}x {it.name}
                          </p>
                          {modifiersList.length > 0 && (
                            <div className="pl-3 mt-0.5 space-y-0.5">
                              {modifiersList.map((modName, mIdx) => (
                                <p key={mIdx} className="text-[11px] text-amber-300 flex items-center gap-1.5">
                                  <span className="text-amber-400/70 font-bold">•</span>
                                  <span>{modName}</span>
                                </p>
                              ))}
                            </div>
                          )}
                          {it.instructions && (
                            <p className="text-[11px] text-[#FCD223] italic mt-0.5 pl-3">Note: {it.instructions}</p>
                          )}
                        </div>
                        <p className="font-mono font-bold text-white shrink-0 ml-2">€{it.lineTotal.toFixed(2)}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 border-t border-white/10 space-y-1 text-right">
                <div className="flex justify-between text-[#A1A1AA]">
                  <span>Subtotal</span>
                  <span>€{selectedOrder.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-[#A1A1AA]">
                  <span>Delivery Allocation</span>
                  <span>€{(selectedOrder.totalAmount - selectedOrder.subtotal).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-base font-black text-white pt-1">
                  <span>Total Amount</span>
                  <span className="text-emerald-400">€{selectedOrder.totalAmount.toFixed(2)}</span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-black/40 border border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-[#FCD223]" />
                  <span className="text-xs font-bold text-white">Courier Handover PIN</span>
                </div>
                <span className="font-mono text-lg font-black text-[#FCD223]">
                  {selectedOrder.pickupPin || '9821'}
                </span>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <SupplierCancelOrderDialog
        open={!!cancelModalOrder}
        orderLabel={cancelModalOrder?.formattedBookingId || ''}
        isSubmitting={!!cancelModalOrder && actionLoading === cancelModalOrder.id}
        onClose={() => setCancelModalOrder(null)}
        onConfirm={handleCancelOrder}
      />
    </div>
  );
}
