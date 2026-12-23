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
  Utensils,
  ChefHat,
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
import { cn, formatOrderDateTime as formatDateTime } from '@/lib/utils';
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

export default function RestaurantOrdersPage() {
  const [orders, setOrders] = useState<SupplierOrder[]>([]);
  const [activeTab, setActiveTab] = useState<OrderStatusTab>('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<SupplierOrder | null>(null);
  const [cancelModalOrder, setCancelModalOrder] = useState<SupplierOrder | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isSocketConnected, setIsSocketConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);

  const playKitchenChime = () => {
    if (!soundEnabled) return;
    playNotificationSound(true);
  };

  const loadOrders = async () => {
    try {
      const data = await foodGrocerySupplierService.getOrders();
      setOrders(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error('Failed to load orders:', err);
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
    setIsLoading(true);
    loadOrders();
    const interval = setInterval(loadOrders, 8000);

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

      socketRef.current = socket;

      socket.on('connect', () => {
        setIsSocketConnected(true);
      });

      socket.on('disconnect', () => {
        setIsSocketConnected(false);
      });

      socket.on('order:new', () => {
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

  const handleAccept = async (orderId: string) => {
    setActionLoading(orderId);
    try {
      await foodGrocerySupplierService.acceptOrder(orderId);
      await loadOrders();
    } catch (err: any) {
      toast.error('Failed to accept order', {
        description: err?.response?.data?.message || 'Please try again.',
      });
    } finally {
      setActionLoading(null);
    }
  };

  const handleUpdateStage = async (orderId: string, stage: 'preparing' | 'ready') => {
    setActionLoading(orderId);
    try {
      await foodGrocerySupplierService.updatePreparation(orderId, stage);
      await loadOrders();
    } catch (err: any) {
      toast.error('Failed to update order', {
        description: err?.response?.data?.message || 'Please try again.',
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

  // Filter orders by tab
  const filteredOrders = orders.filter((o) => {
    if (activeTab === 'ALL') return true;
    return o.status === activeTab;
  });

  const getCountFor = (status: string) => {
    return orders.filter((o) => o.status === status).length;
  };

  const TABS = [
    { key: 'ALL', label: 'All Orders', count: orders.length },
    { key: 'AWAITING_SUPPLIER', label: 'New Orders', count: getCountFor('AWAITING_SUPPLIER'), highlight: true },
    { key: 'SUPPLIER_ACCEPTED', label: 'Accepted Orders', count: getCountFor('SUPPLIER_ACCEPTED') },
    { key: 'PREPARING', label: 'Preparing Orders', count: getCountFor('PREPARING') },
    { key: 'READY_FOR_PICKUP', label: 'Ready for Pickup', count: getCountFor('READY_FOR_PICKUP') },
    { key: 'COMPLETED', label: 'Completed Orders', count: getCountFor('COMPLETED') },
    { key: 'CANCELLED', label: 'Cancelled Orders', count: getCountFor('CANCELLED') },
  ];

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-white/10 pb-5">
        <div>
          <h1 className="text-2xl font-black text-white md:text-3xl flex items-center gap-3">
            <ClipboardList className="h-7 w-7 text-[#FCD223]" />
            Restaurant Orders
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live WebSocket
            </span>
          </h1>
          <p className="mt-1 text-xs text-[#A1A1AA]">
            Live commercial order queue, status transitions, courier PIN verification, and item preparation
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Sound Notification Control */}
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              setNotificationSoundEnabled(next);
              if (next) playNotificationSound(true);
              toast.info(next ? 'Order audio chime enabled' : 'Order audio muted');
            }}
            className={cn(
              'border text-xs font-bold transition-all',
              soundEnabled
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                : 'border-white/10 bg-white/5 text-zinc-500'
            )}
            title="Toggle ticket audio bell"
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5 mr-1.5 text-emerald-400" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 mr-1.5 text-zinc-500" />
            )}
            {soundEnabled ? 'Chime On' : 'Muted'}
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={() => loadOrders()}
            className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/10"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1 border-b border-[#27272A] overflow-x-auto pb-1">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as OrderStatusTab)}
            className={cn(
              'relative flex items-center gap-2 whitespace-nowrap px-4 py-2.5 text-xs font-semibold transition-colors',
              activeTab === tab.key
                ? 'text-[#FCD223]'
                : 'text-[#71717A] hover:text-[#A1A1AA]'
            )}
          >
            <span>{tab.label}</span>
            <span
              className={cn(
                'rounded-full px-1.5 py-0.2 text-[10px] font-bold',
                activeTab === tab.key
                  ? 'bg-[#FCD223] text-black'
                  : tab.highlight && tab.count > 0
                  ? 'bg-amber-500 text-black animate-pulse'
                  : 'bg-white/10 text-zinc-400'
              )}
            >
              {tab.count}
            </span>
            {activeTab === tab.key && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#FCD223]" />
            )}
          </button>
        ))}
      </div>

      {/* Orders Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 rounded-2xl border border-white/10 bg-[#121214] animate-pulse" />
          ))}
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="py-20 text-center rounded-2xl border border-white/10 bg-[#121214]">
          <ClipboardList className="mx-auto h-12 w-12 text-zinc-600 mb-3" />
          <p className="text-base font-bold text-white">No orders in this stage</p>
          <p className="text-xs text-zinc-400 mt-1">
            Incoming customer orders will appear here automatically in real time.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredOrders.map((order) => {
            const isNew = order.status === 'AWAITING_SUPPLIER';
            const isAccepted = order.status === 'SUPPLIER_ACCEPTED';
            const isPreparing = order.status === 'PREPARING';
            const isReady = order.status === 'READY_FOR_PICKUP';
            const isDone = order.status === 'COMPLETED';

            return (
              <div
                key={order.id}
                onClick={() => setSelectedOrder(order)}
                className={cn(
                  'flex flex-col justify-between rounded-2xl border p-5 transition-all cursor-pointer hover:border-white/30',
                  isNew
                    ? 'border-amber-500/50 bg-amber-950/15 shadow-[0_0_20px_rgba(245,158,11,0.1)]'
                    : 'border-white/10 bg-[#121214]'
                )}
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-mono text-sm font-bold text-white">
                        {order.formattedBookingId || order.id.substring(0, 8)}
                      </p>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        {formatDateTime(order.createdAt)}
                      </p>
                    </div>

                    <Badge
                      variant="outline"
                      className={cn(
                        'text-[10px] font-bold uppercase tracking-wider',
                        isNew
                          ? 'border-amber-500/50 bg-amber-500/20 text-amber-300'
                          : isPreparing
                          ? 'border-blue-500/50 bg-blue-500/20 text-blue-300'
                          : isReady
                          ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-300'
                          : 'border-zinc-500/30 text-zinc-400'
                      )}
                    >
                      {order.status}
                    </Badge>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-xs text-zinc-300">
                    <span className="flex items-center gap-1.5 font-medium">
                      <User className="h-3.5 w-3.5 text-zinc-400" />
                      {order.customerName}
                    </span>
                    <span className="font-bold text-[#FCD223]">€{order.totalAmount.toFixed(2)}</span>
                  </div>

                  {/* Items summary */}
                  <div className="mt-3 space-y-2 rounded-xl bg-black/40 p-2.5">
                    {order.items.slice(0, 3).map((it) => {
                      const modifiersList = getModifiersList(it.modifiers);
                      return (
                        <div key={it.id} className="text-xs">
                          <div className="flex justify-between text-zinc-300">
                            <span className="truncate pr-2 font-medium">
                              <strong className="text-white">{it.quantity}x</strong> {it.name}
                            </span>
                            <span className="shrink-0 text-zinc-400">€{it.lineTotal.toFixed(2)}</span>
                          </div>
                          {modifiersList.length > 0 && (
                            <div className="mt-1 pl-4 space-y-0.5">
                              {modifiersList.map((modName, mIdx) => (
                                <p key={mIdx} className="text-[11px] text-amber-300/90 flex items-center gap-1.5">
                                  <span className="text-amber-400/70 font-bold">•</span>
                                  <span>{modName}</span>
                                </p>
                              ))}
                            </div>
                          )}
                          {it.instructions && (
                            <p className="mt-0.5 pl-4 text-[11px] text-zinc-400 italic">
                              "{it.instructions}"
                            </p>
                          )}
                        </div>
                      );
                    })}
                    {order.items.length > 3 && (
                      <p className="text-[10px] text-zinc-500 text-center pt-1 border-t border-white/5">
                        +{order.items.length - 3} more items
                      </p>
                    )}
                  </div>

                  {order.deliveryInstructions && order.deliveryInstructions.trim() && (
                    <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs">
                      <span className="font-bold text-amber-400 shrink-0">Customer Note:</span>
                      <span className="text-amber-200">{order.deliveryInstructions}</span>
                    </div>
                  )}
                </div>

                {/* Bottom Action buttons */}
                <div className="mt-4 pt-3 border-t border-white/10 flex gap-2" onClick={(e) => e.stopPropagation()}>
                  {isNew && (
                    <Button
                      size="sm"
                      onClick={() => handleAccept(order.id)}
                      disabled={actionLoading === order.id}
                      className="flex-1 bg-[#FCD223] font-bold text-black hover:bg-[#FCD223]/90"
                    >
                      {actionLoading === order.id ? (
                        <>
                          <RefreshCw className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                          Accepting...
                        </>
                      ) : (
                        'Accept Order'
                      )}
                    </Button>
                  )}

                  {isAccepted && (
                    <Button
                      size="sm"
                      onClick={() => handleUpdateStage(order.id, 'preparing')}
                      disabled={actionLoading === order.id}
                      className="flex-1 bg-blue-600 font-bold text-white hover:bg-blue-500"
                    >
                      {actionLoading === order.id ? (
                        <>
                          <RefreshCw className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                          Updating...
                        </>
                      ) : (
                        <>
                          <ChefHat className="mr-1.5 h-4 w-4" /> Start Cooking
                        </>
                      )}
                    </Button>
                  )}

                  {isPreparing && (
                    <Button
                      size="sm"
                      onClick={() => handleUpdateStage(order.id, 'ready')}
                      disabled={actionLoading === order.id}
                      className="flex-1 bg-emerald-600 font-bold text-white hover:bg-emerald-500"
                    >
                      {actionLoading === order.id ? (
                        <>
                          <RefreshCw className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                          Updating...
                        </>
                      ) : (
                        <>
                          <PackageCheck className="mr-1.5 h-4 w-4" /> Mark Ready for Pickup
                        </>
                      )}
                    </Button>
                  )}

                  {isReady && (
                    <div className="flex-1 text-center py-1.5 text-xs text-emerald-400 font-semibold bg-emerald-500/10 rounded-lg border border-emerald-500/20">
                      Waiting for Rider Handover
                    </div>
                  )}

                  {isNew && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={actionLoading === order.id}
                      onClick={() => setCancelModalOrder(order)}
                      className="border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 px-2.5 shrink-0"
                      title="Cancel Order"
                    >
                      <XCircle className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Order Detail Modal */}
      {selectedOrder && (
        <Dialog open={!!selectedOrder} onOpenChange={(open) => !open && setSelectedOrder(null)}>
          <DialogContent className="border-white/10 bg-[#141416] text-white sm:max-w-2xl max-h-[85vh] overflow-y-auto p-6 sm:p-7">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold flex items-center justify-between">
                <span>{selectedOrder.formattedBookingId}</span>
                <span className="text-base text-[#FCD223]">€{selectedOrder.totalAmount.toFixed(2)}</span>
              </DialogTitle>
              <DialogDescription className="text-xs text-zinc-400">
                Placed at {formatDateTime(selectedOrder.createdAt)}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2 text-sm">
              <div className="rounded-xl border border-white/5 bg-[#0A0A0A] p-3 space-y-1.5">
                <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Customer Details</p>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Name:</span>
                  <span className="font-semibold text-white">{selectedOrder.customerName}</span>
                </div>
                {selectedOrder.customerPhone && (
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Phone:</span>
                    <span className="text-white">{selectedOrder.customerPhone}</span>
                  </div>
                )}
                {selectedOrder.deliveryAddress && (
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Address:</span>
                    <span className="text-white text-right max-w-[200px] truncate">
                      {selectedOrder.deliveryAddress.addressLine || 'Malta'}
                    </span>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-white/5 bg-[#0A0A0A] p-3 space-y-2">
                <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Dishes &amp; Items</p>
                <div className="divide-y divide-white/5">
                  {selectedOrder.items.map((it) => {
                    const modifiersList = getModifiersList(it.modifiers);
                    return (
                      <div key={it.id} className="py-2.5 flex justify-between items-start text-xs">
                        <div className="space-y-1">
                          <p className="font-bold text-white">
                            {it.quantity}x {it.name}
                          </p>
                          {modifiersList.length > 0 && (
                            <div className="pl-3 space-y-0.5">
                              {modifiersList.map((modName, mIdx) => (
                                <p key={mIdx} className="text-[11px] text-amber-300 flex items-center gap-1.5">
                                  <span className="text-amber-400/70 font-bold">•</span>
                                  <span>{modName}</span>
                                </p>
                              ))}
                            </div>
                          )}
                          {it.instructions && (
                            <p className="text-amber-300/80 italic mt-0.5 pl-3">Note: "{it.instructions}"</p>
                          )}
                        </div>
                        <span className="font-semibold text-white shrink-0 ml-2">€{it.lineTotal.toFixed(2)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl border border-white/5 bg-[#0A0A0A] p-3 space-y-1.5">
                <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Price Summary</p>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Items Subtotal (Your Share):</span>
                  <span className="font-semibold text-white">€{selectedOrder.subtotal.toFixed(2)}</span>
                </div>
                {selectedOrder.deliveryFee != null && (
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Delivery Fee:</span>
                    <span className="text-white">€{selectedOrder.deliveryFee.toFixed(2)}</span>
                  </div>
                )}
                {(selectedOrder.vatAmount ?? 0) > 0 && (
                  <div className="flex justify-between">
                    <span className="text-zinc-400">VAT:</span>
                    <span className="text-white">€{(selectedOrder.vatAmount ?? 0).toFixed(2)}</span>
                  </div>
                )}
                {(selectedOrder.goCoinsDiscount ?? 0) > 0 && (
                  <div className="flex justify-between">
                    <span className="text-[#FCD223]">
                      GoCoins Discount{selectedOrder.goCoinsUsed ? ` (${selectedOrder.goCoinsUsed} coins)` : ''}:
                    </span>
                    <span className="font-semibold text-[#FCD223]">
                      -€{(selectedOrder.goCoinsDiscount ?? 0).toFixed(2)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-white/10 pt-1.5 font-bold">
                  <span className="text-white">Total Paid:</span>
                  <span className="text-[#FCD223]">€{selectedOrder.totalAmount.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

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
