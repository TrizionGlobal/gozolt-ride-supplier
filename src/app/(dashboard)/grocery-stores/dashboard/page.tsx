'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  ShoppingBag,
  ClipboardList,
  Wallet,
  Star,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Download,
  Calendar,
  RefreshCw,
  Truck,
  Sparkles,
  Layers,
  Check,
  Flame,
  Store,
  FolderPlus,
  Package,
  Activity,
  UserCheck,
  Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  foodGrocerySupplierService,
  type SupplierProfileResponse,
  type SupplierOrder,
} from '@/services/food-grocery-supplier/food-grocery-supplier.service';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export default function GroceryDashboardPage() {
  const [dashboard, setDashboard] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Filters state
  const [dateFilter, setDateFilter] = useState<'today' | 'week' | 'month'>('today');
  const [hoveredChartIndex, setHoveredChartIndex] = useState<number | null>(null);

  // Low Stock / Aisle Shelf Availability alerts
  const [lowStockItems, setLowStockItems] = useState<
    Array<{ id: string; name: string; aisle: string; unitsLeft: number; price: number; outOfStock: boolean }>
  >([]);
  const [togglingItemId, setTogglingItemId] = useState<string | null>(null);

  const loadData = async (range: 'today' | 'week' | 'month' = dateFilter) => {
    try {
      setIsRefreshing(true);
      const res = await foodGrocerySupplierService.getDashboard(range);
      setDashboard(res);
      setLowStockItems(Array.isArray(res?.lowStockItems) ? res.lowStockItems : []);
    } catch (err) {
      console.error('Failed to load grocery dashboard:', err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadData(dateFilter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateFilter]);

  const storeName = dashboard?.business?.name || 'Gozolt Partner Supermarket';

  // Export report function
  const handleExportReport = () => {
    const totalRev = Number(dashboard?.stats?.grossSales ?? 0).toFixed(2);
    const totalCount = Number(dashboard?.stats?.totalOrdersCount ?? 0);
    const avgBasket = Number(dashboard?.stats?.avgBasketSize ?? 0).toFixed(2);
    const activeCount = Number(dashboard?.stats?.activeOrdersCount ?? 0);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      'Metric,Value,Period,Growth\n' +
      `Active Picking Orders,${activeCount},Realtime,Live\n` +
      `Completed Deliveries,${totalCount},${dateFilter},Live\n` +
      `Gross Supermarket Sales,€${totalRev},${dateFilter},Live\n` +
      `Average Basket Value,€${avgBasket},${dateFilter},Live\n` +
      `Store Rating,${dashboard?.business?.rating || '5.0'},All Time,${dashboard?.business?.ratingCount || 0} Verified Shoppers\n`;

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `grocery-summary-${dateFilter}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Report Exported', {
      description: `Downloaded summary for ${storeName} (${dateFilter.toUpperCase()}).`,
    });
  };

  const toggleStockStatus = async (id: string) => {
    const target = lowStockItems.find((item) => item.id === id);
    if (!target) return;
    const nextAvailable = target.outOfStock;
    setTogglingItemId(id);
    try {
      await foodGrocerySupplierService.toggleProductAvailability(id, nextAvailable);
      setLowStockItems((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, outOfStock: !nextAvailable } : item
        )
      );
      toast.success('Product Stock Updated', {
        description: 'Stock status has been updated.',
      });
    } catch (err: any) {
      toast.error('Failed to update stock status', {
        description: err?.response?.data?.message || 'Please try again.',
      });
    } finally {
      setTogglingItemId(null);
    }
  };

  const ordersChartData: Array<{ time: string; orders: number; revenue: number }> =
    dashboard?.ordersChartData ?? [
      { time: '08:00', orders: 0, revenue: 0 },
      { time: '10:00', orders: 0, revenue: 0 },
      { time: '12:00', orders: 0, revenue: 0 },
      { time: '14:00', orders: 0, revenue: 0 },
      { time: '16:00', orders: 0, revenue: 0 },
      { time: '18:00', orders: 0, revenue: 0 },
      { time: '20:00', orders: 0, revenue: 0 },
    ];

  const maxOrders = Math.max(1, ...ordersChartData.map((d) => d.orders));
  const maxRevenue = Math.max(1, ...ordersChartData.map((d) => d.revenue));

  const topSellingProducts: any[] = dashboard?.topSellingProducts ?? [];
  const recentOrders: any[] = dashboard?.activeOrders ?? [];
  const recentShopperReviews: any[] = dashboard?.recentReviews ?? [];
  const liveStoreActivity: any[] = dashboard?.liveStoreActivity ?? [];

  const activeOrdersCount = Number(dashboard?.stats?.activeOrdersCount ?? 0);
  const completedDeliveriesCount = Number(dashboard?.stats?.completedDeliveriesCount ?? 0);
  const totalOrdersCount = Number(dashboard?.stats?.totalOrdersCount ?? 0);
  const grossSales = Number(dashboard?.stats?.grossSales ?? 0);
  const avgBasketSize = Number(dashboard?.stats?.avgBasketSize ?? 0);
  const storeRatingCount = Number(dashboard?.business?.ratingCount ?? 0);
  const storeRating = Number(dashboard?.business?.rating || 5.0);

  if (isLoading) {
    return (
      <div className="space-y-6 pb-20 animate-in fade-in duration-500">
        {/* Header Skeleton */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between border-b border-white/10 pb-5">
          <div className="space-y-2">
            <div className="h-3.5 w-44 bg-white/5 animate-pulse rounded-md" />
            <div className="h-8 w-64 bg-white/10 animate-pulse rounded-md" />
            <div className="h-4 w-72 bg-white/5 animate-pulse rounded-md" />
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="h-9 w-40 bg-white/5 animate-pulse rounded-xl" />
            <div className="h-9 w-24 bg-white/5 animate-pulse rounded-xl" />
            <div className="h-9 w-32 bg-white/5 animate-pulse rounded-xl" />
            <div className="h-9 w-28 bg-white/10 animate-pulse rounded-xl" />
          </div>
        </div>

        {/* KPI Cards Skeleton */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="rounded-2xl border border-white/10 bg-[#121214] p-5">
              <div className="flex items-center justify-between">
                <div className="space-y-2.5 w-full">
                  <div className="h-3 w-28 bg-white/10 animate-pulse rounded-md" />
                  <div className="h-8 w-20 bg-white/10 animate-pulse rounded-md" />
                </div>
                <div className="h-12 w-12 shrink-0 bg-white/10 animate-pulse rounded-xl" />
              </div>
              <div className="mt-4 pt-3 border-t border-white/5 flex justify-between">
                <div className="h-3 w-24 bg-white/5 animate-pulse rounded-md" />
                <div className="h-3 w-16 bg-white/5 animate-pulse rounded-md" />
              </div>
            </div>
          ))}
        </div>

        {/* Quick Actions Skeleton */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#121214] p-3.5">
              <div className="h-10 w-10 shrink-0 rounded-lg bg-white/10 animate-pulse" />
              <div className="space-y-2 w-full">
                <div className="h-3 w-24 bg-white/10 animate-pulse rounded-md" />
                <div className="h-2.5 w-20 bg-white/5 animate-pulse rounded-md" />
              </div>
            </div>
          ))}
        </div>

        {/* Main Content Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-2xl border border-white/10 bg-[#121214] p-5 h-[300px]">
            <div className="h-5 w-52 bg-white/10 animate-pulse rounded-md mb-4" />
            <div className="h-[210px] w-full bg-white/5 animate-pulse rounded-xl" />
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#121214] p-5 h-[300px]">
            <div className="h-5 w-40 bg-white/10 animate-pulse rounded-md mb-4" />
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-14 w-full bg-white/5 animate-pulse rounded-xl" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20">
      {/* ──────────────────────────────────────────────────────────────────────────
          TOP SECTION: Welcome, Store Name, Date Filter, Export
          ────────────────────────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between border-b border-white/10 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-2.5 w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              Supermarket Live • Accepting Orders
            </span>
          </div>
          <div className="mt-1 flex items-center gap-3">
            <h1 className="text-2xl font-black text-white md:text-3xl tracking-tight capitalize">
              {storeName}
            </h1>
            <Badge className="bg-emerald-500/15 border-emerald-500/30 text-emerald-400 text-xs font-semibold px-2 py-0.5">
              Verified Partner
            </Badge>
          </div>
          <p className="text-sm text-[#A1A1AA] mt-0.5 capitalize">
            {dashboard?.business?.address || dashboard?.business?.city || 'Live grocery picking, aisle inventory & fast courier dispatch'}
          </p>
        </div>

        {/* Date Filter & Export Action */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center rounded-xl border border-white/10 bg-[#121214] p-1 shadow-sm">
            {(['today', 'week', 'month'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setDateFilter(tab)}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-all',
                  dateFilter === tab
                    ? 'bg-[#FCD223] text-black shadow-sm font-bold'
                    : 'text-[#A1A1AA] hover:text-white'
                )}
              >
                {tab === 'today' ? 'Today' : tab === 'week' ? '7 Days' : '30 Days'}
              </button>
            ))}
          </div>

          <Button
            onClick={() => loadData(dateFilter)}
            disabled={isRefreshing}
            variant="outline"
            size="sm"
            className="rounded-xl border-white/10 bg-[#121214] text-[#A1A1AA] hover:bg-white/5 hover:text-white"
          >
            <RefreshCw className={cn('h-3.5 w-3.5 mr-1.5', isRefreshing && 'animate-spin text-[#FCD223]')} />
            Refresh
          </Button>

          <Button
            onClick={handleExportReport}
            variant="outline"
            size="sm"
            className="rounded-xl border-white/10 bg-[#121214] text-white hover:bg-white/5 hover:border-white/20"
          >
            <Download className="h-3.5 w-3.5 mr-1.5 text-[#FCD223]" />
            Export Summary
          </Button>

          <Link href="/grocery-stores/orders">
            <Button
              size="sm"
              className="rounded-xl bg-[#FCD223] font-bold text-black hover:bg-[#FCD223]/90 shadow-[0_0_20px_rgba(252,210,35,0.2)]"
            >
              <ClipboardList className="h-4 w-4 mr-1.5" />
              Live Orders ({activeOrdersCount})
            </Button>
          </Link>
        </div>
      </div>

      {/* ──────────────────────────────────────────────────────────────────────────
          SECTION 1: KEY PERFORMANCE INDICATORS (4 CARDS)
          ────────────────────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Active Picking Orders */}
        <Link href="/grocery-stores/orders" className="block group">
          <div className="h-full rounded-2xl border border-white/10 bg-[#121214] p-5 transition-all duration-300 hover:border-emerald-500/40 hover:bg-[#151518] shadow-lg flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
                  Active Picking Orders
                </p>
                <div className="flex items-baseline gap-2 mt-2">
                  <span className="text-3xl font-black text-white group-hover:text-emerald-400 transition-colors">
                    {activeOrdersCount}
                  </span>
                  <span className="text-xs font-bold text-emerald-400 flex items-center">
                    <span className={cn('h-2 w-2 rounded-full bg-emerald-400 mr-1', activeOrdersCount > 0 && 'animate-pulse')} />
                    {activeOrdersCount > 0 ? 'In Progress' : 'Idle'}
                  </span>
                </div>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 group-hover:scale-105 transition-transform">
                <Clock className="h-6 w-6" />
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-xs text-[#A1A1AA]">
              <span>{activeOrdersCount === 0 ? 'Queue clear' : `${activeOrdersCount} awaiting dispatch`}</span>
              <span className="text-emerald-400 font-semibold group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
                Open queue <ArrowRight className="h-3 w-3" />
              </span>
            </div>
          </div>
        </Link>

        {/* Card 2: Fulfilled Deliveries */}
        <div className="rounded-2xl border border-white/10 bg-[#121214] p-5 shadow-lg flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
                Completed Deliveries
              </p>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-3xl font-black text-white">{completedDeliveriesCount}</span>
              </div>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <Truck className="h-6 w-6" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-xs text-[#A1A1AA]">
            <span>Total orders: {totalOrdersCount}</span>
            <span className="text-white/60">Live count</span>
          </div>
        </div>

        {/* Card 3: Gross Supermarket Revenue */}
        <div className="rounded-2xl border border-white/10 bg-[#121214] p-5 shadow-lg flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
                Gross Supermarket Sales
              </p>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-3xl font-black text-emerald-400">
                  €{grossSales.toFixed(2)}
                </span>
              </div>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Wallet className="h-6 w-6" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-xs text-[#A1A1AA]">
            <span>Avg. basket size: <strong className="text-white">€{avgBasketSize.toFixed(2)}</strong></span>
            <span className="text-emerald-400 font-semibold">Automatic payout</span>
          </div>
        </div>

        {/* Card 4: Store Shopper Rating */}
        <div className="rounded-2xl border border-white/10 bg-[#121214] p-5 shadow-lg flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
                Shopper Satisfaction
              </p>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-3xl font-black text-white flex items-center gap-1.5">
                  {storeRating.toFixed(1)}
                  <Star className="h-5 w-5 fill-[#FCD223] text-[#FCD223]" />
                </span>
                <span className="text-xs text-[#A1A1AA]">
                  ({storeRatingCount} {storeRatingCount === 1 ? 'review' : 'reviews'})
                </span>
              </div>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#FCD223]/10 text-[#FCD223] border border-[#FCD223]/20">
              <Star className="h-6 w-6" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-xs text-[#A1A1AA]">
            <span className="text-emerald-400 font-medium">
              {storeRatingCount > 0 ? 'Verified shopper ratings' : 'No reviews yet'}
            </span>
            <Link href="/grocery-stores/reviews" className="text-[#FCD223] hover:underline">
              View All
            </Link>
          </div>
        </div>
      </div>

      {/* ──────────────────────────────────────────────────────────────────────────
          SECTION 2: QUICK ACTION SHORTCUT STRIP
          ────────────────────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Link
          href="/grocery-stores/products"
          className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#121214] p-3.5 transition-all hover:border-[#FCD223]/40 hover:bg-[#18181B] group"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FCD223]/10 text-[#FCD223] group-hover:scale-105 transition-transform">
            <Package className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-white truncate">Add Grocery Product</p>
            <p className="text-[11px] text-[#A1A1AA] truncate">Barcode & shelf stock</p>
          </div>
        </Link>

        <Link
          href="/grocery-stores/categories"
          className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#121214] p-3.5 transition-all hover:border-emerald-500/40 hover:bg-[#18181B] group"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 group-hover:scale-105 transition-transform">
            <FolderPlus className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-white truncate">Aisles & Categories</p>
            <p className="text-[11px] text-[#A1A1AA] truncate">Produce, Dairy, Pantry</p>
          </div>
        </Link>

        <Link
          href="/grocery-stores/orders"
          className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#121214] p-3.5 transition-all hover:border-blue-500/40 hover:bg-[#18181B] group"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-blue-400 group-hover:scale-105 transition-transform">
            <ClipboardList className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-white truncate">Order Packing Queue</p>
            <p className="text-[11px] text-[#A1A1AA] truncate">Live bagging & handover</p>
          </div>
        </Link>

        <Link
          href="/grocery-stores/delivery"
          className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#121214] p-3.5 transition-all hover:border-purple-500/40 hover:bg-[#18181B] group"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-purple-500/10 text-purple-400 group-hover:scale-105 transition-transform">
            <Store className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-white truncate">Store Availability</p>
            <p className="text-[11px] text-[#A1A1AA] truncate">Online / Closed status</p>
          </div>
        </Link>
      </div>

      {/* ──────────────────────────────────────────────────────────────────────────
          SECTION 3: MAIN TWO-COLUMN DASHBOARD GRID
          ────────────────────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT TWO COLUMNS: LIVE ORDERS QUEUE + HOURLY VELOCITY + TOP PRODUCTS */}
        <div className="lg:col-span-2 space-y-6">
          {/* Active Picking & Packing Orders */}
          <div className="rounded-2xl border border-white/10 bg-[#121214] p-5 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-3 w-3 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
                </span>
                <h2 className="text-base font-bold text-white tracking-tight">
                  Active Grocery Picking & Bagging Stream
                </h2>
              </div>
              <Link
                href="/grocery-stores/orders"
                className="text-xs font-bold text-[#FCD223] hover:underline flex items-center gap-1"
              >
                Full Picking Station <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="space-y-3">
              {recentOrders.length === 0 ? (
                <div className="rounded-xl border border-white/5 bg-[#18181B] p-8 text-center text-[#71717A]">
                  <ShoppingBag className="mx-auto h-8 w-8 text-[#27272A] mb-2" />
                  <p className="text-sm font-bold text-white">No Active Picking Orders</p>
                  <p className="text-xs text-[#A1A1AA] mt-1">
                    Incoming customer supermarket orders will stream here automatically.
                  </p>
                </div>
              ) : (
                recentOrders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-xl border border-white/10 bg-[#18181B] p-4 transition-all hover:border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="rounded-md bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-xs font-mono font-bold text-emerald-400">
                          {order.id}
                        </span>
                        <span className="text-xs font-bold text-white">{order.customer}</span>
                        <span className="text-[11px] text-[#A1A1AA]">• {order.time}</span>
                        <Badge
                          className={cn(
                            'text-[10px] uppercase font-bold px-2 py-0.5',
                            order.status === 'PICKING'
                              ? 'bg-[#FCD223]/15 text-[#FCD223] border-[#FCD223]/30'
                              : order.status === 'PACKED_READY'
                                ? 'bg-blue-500/15 text-blue-400 border-blue-500/30'
                                : order.status === 'DISPATCHED'
                                  ? 'bg-purple-500/15 text-purple-400 border-purple-500/30'
                                  : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                          )}
                        >
                          {order.status.replace(/_/g, ' ')}
                        </Badge>
                      </div>
                      <p className="text-xs text-[#A1A1AA] line-clamp-1">
                        <span className="text-white font-medium">{order.itemsCount} items:</span> {order.itemsSummary}
                      </p>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-0 border-white/5">
                      <div className="text-right">
                        <p className="text-sm font-black text-white">€{order.amount.toFixed(2)}</p>
                        <p className="text-[11px] text-emerald-400">{order.courier}</p>
                      </div>
                      <Link href="/grocery-stores/orders">
                        <Button
                          size="sm"
                          className="rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs px-3 py-1.5 h-8"
                        >
                          Pack Order
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Supermarket Hourly Order & Basket Velocity Chart */}
          <div className="rounded-2xl border border-white/10 bg-[#121214] p-5 shadow-lg">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5">
              <div>
                <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-[#FCD223]" />
                  Hourly Order Velocity & Customer Basket Turnover
                </h3>
                <p className="text-xs text-[#A1A1AA] mt-0.5">
                  Peak customer shopping windows: Morning Restock (10:00) & Dinner Prep Surge (18:00–20:00)
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <span className="flex items-center gap-1.5 text-white/80">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#FCD223]" /> Order Baskets
                </span>
                <span className="flex items-center gap-1.5 text-[#A1A1AA]">
                  <span className="h-2.5 w-2.5 rounded-sm bg-white/20" /> Capacity Limit
                </span>
              </div>
            </div>

            {/* Interactive Bar Chart */}
            <div className="relative pt-6 pb-2">
              <div className="grid grid-cols-7 gap-3 items-end h-44 border-b border-white/10 pb-2">
                {ordersChartData.map((d, index) => {
                  const barHeightPct = Math.round((d.orders / maxOrders) * 100);
                  const isHovered = hoveredChartIndex === index;

                  return (
                    <div
                      key={d.time}
                      onMouseEnter={() => setHoveredChartIndex(index)}
                      onMouseLeave={() => setHoveredChartIndex(null)}
                      className="group relative flex flex-col items-center justify-end h-full cursor-pointer"
                    >
                      {/* Tooltip on hover */}
                      {isHovered && (
                        <div className="absolute -top-14 z-20 whitespace-nowrap rounded-lg bg-[#27272A] border border-white/20 px-2.5 py-1 text-[11px] shadow-xl text-center">
                          <p className="font-bold text-[#FCD223]">{d.orders} Baskets</p>
                          <p className="text-white/80">€{d.revenue.toFixed(2)} sales</p>
                        </div>
                      )}

                      {/* Bar */}
                      <div className="w-full max-w-[36px] bg-white/5 rounded-t-lg overflow-hidden flex flex-col justify-end h-full">
                        <div
                          style={{ height: `${barHeightPct}%` }}
                          className={cn(
                            'w-full transition-all duration-300 rounded-t-md',
                            isHovered
                              ? 'bg-[#FCD223] shadow-[0_0_15px_rgba(252,210,35,0.5)]'
                              : 'bg-gradient-to-t from-[#FCD223]/60 to-[#FCD223]'
                          )}
                        />
                      </div>
                      <span className="text-[11px] font-semibold text-[#A1A1AA] mt-2 group-hover:text-white transition-colors">
                        {d.time}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Top Selling Grocery Essentials */}
          <div className="rounded-2xl border border-white/10 bg-[#121214] p-5 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Flame className="h-4 w-4 text-[#FCD223]" />
                <h3 className="text-base font-bold text-white tracking-tight">
                  High-Velocity Grocery Essentials
                </h3>
              </div>
              <Link href="/grocery-stores/products" className="text-xs font-bold text-[#FCD223] hover:underline">
                View Full Catalogue
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-[#A1A1AA] uppercase tracking-wider font-semibold">
                    <th className="pb-3 pl-1">Rank</th>
                    <th className="pb-3">Product Name</th>
                    <th className="pb-3">Aisle / Department</th>
                    <th className="pb-3 text-right">Units Sold</th>
                    <th className="pb-3 text-right">Sales (€)</th>
                    <th className="pb-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {topSellingProducts.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-xs text-zinc-500 font-medium">
                        No product sales recorded yet. Completed customer orders will populate top selling items.
                      </td>
                    </tr>
                  ) : (
                    topSellingProducts.map((prod, idx) => (
                      <tr key={prod.name} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-3 pl-1 font-bold text-white/60">#{idx + 1}</td>
                        <td className="py-3 font-semibold text-white">{prod.name}</td>
                        <td className="py-3 text-[#A1A1AA]">
                          <span className="rounded-md bg-white/5 px-2 py-0.5 border border-white/10 text-[11px]">
                            {prod.aisle}
                          </span>
                        </td>
                        <td className="py-3 text-right font-bold text-white">{prod.units}</td>
                        <td className="py-3 text-right font-bold text-emerald-400">€{prod.revenue.toFixed(2)}</td>
                        <td className="py-3 text-center">
                          <Badge className="bg-emerald-500/15 text-emerald-400 border-emerald-500/30 text-[10px] font-semibold">
                            In Stock
                          </Badge>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: LOW STOCK ALERTS + ACTIVITY FEED + REVIEWS */}
        <div className="space-y-6">
          {/* Low Stock & Aisle Shelf Availability alerts */}
          <div className="rounded-2xl border border-white/10 bg-[#121214] p-5 shadow-lg">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-[#FCD223]" />
                <h3 className="text-base font-bold text-white tracking-tight">
                  Low Shelf Stock Alerts
                </h3>
              </div>
              <Badge className="bg-amber-500/15 border-amber-500/30 text-[#FCD223] text-[11px] font-bold">
                {lowStockItems.filter((i) => !i.outOfStock).length} Critical
              </Badge>
            </div>
            <p className="text-xs text-[#A1A1AA] mb-4">
              Items approaching 0 stock. 1-click toggle to update mobile app checkout.
            </p>

            <div className="space-y-3">
              {lowStockItems.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-white/10 bg-[#18181B] p-3.5 space-y-2.5 transition-all"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className={cn('text-xs font-bold', item.outOfStock ? 'text-[#71717A] line-through' : 'text-white')}>
                        {item.name}
                      </p>
                      <p className="text-[11px] text-[#A1A1AA]">{item.aisle} • €{item.price.toFixed(2)}</p>
                    </div>
                    <span
                      className={cn(
                        'text-[10px] font-bold px-2 py-0.5 rounded-md border shrink-0',
                        item.outOfStock
                          ? 'bg-red-500/15 text-red-400 border-red-500/30'
                          : 'bg-amber-500/15 text-[#FCD223] border-amber-500/30'
                      )}
                    >
                      {item.outOfStock ? 'OUT OF STOCK' : `${item.unitsLeft} Left`}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-white/5">
                    <span className="text-[11px] text-[#71717A]">
                      {item.outOfStock ? 'Hidden on app' : 'Low stock warning'}
                    </span>
                    <button
                      onClick={() => toggleStockStatus(item.id)}
                      className={cn(
                        'rounded-lg px-2.5 py-1 text-xs font-bold transition-all',
                        item.outOfStock
                          ? 'bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 border border-emerald-500/30'
                          : 'bg-red-500/15 text-red-400 hover:bg-red-500/25 border border-red-500/30'
                      )}
                    >
                      {item.outOfStock ? 'Restock Item' : 'Mark Out of Stock'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Live Store Fulfillment Activity */}
          <div className="rounded-2xl border border-white/10 bg-[#121214] p-5 shadow-lg">
            <div className="flex items-center gap-2 mb-4">
              <Activity className="h-4 w-4 text-emerald-400" />
              <h3 className="text-base font-bold text-white tracking-tight">
                Live Store Activity
              </h3>
            </div>

            <div className="space-y-3.5 relative before:absolute before:top-2 before:bottom-2 before:left-[11px] before:w-[1px] before:bg-white/10">
              {liveStoreActivity.length === 0 ? (
                <div className="p-4 text-center text-xs text-zinc-500">
                  No active store fulfillment activity. Incoming orders and picker updates will stream here.
                </div>
              ) : (
                liveStoreActivity.map((act) => (
                  <div key={act.id} className="relative flex items-start gap-3 pl-6">
                    <div
                      className={cn(
                        'absolute left-1.5 top-1.5 h-2 w-2 rounded-full ring-4 ring-[#121214]',
                        act.type === 'order'
                          ? 'bg-[#FCD223]'
                          : act.type === 'driver'
                            ? 'bg-blue-400'
                            : act.type === 'picker'
                              ? 'bg-emerald-400'
                              : act.type === 'inventory'
                                ? 'bg-purple-400'
                                : 'bg-white'
                      )}
                    />
                    <div className="space-y-0.5">
                      <p className="text-xs text-white leading-relaxed">{act.text}</p>
                      <p className="text-[10px] text-[#A1A1AA]">{act.time}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recent Shopper Reviews */}
          <div className="rounded-2xl border border-white/10 bg-[#121214] p-5 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Star className="h-4 w-4 text-[#FCD223]" />
                <h3 className="text-base font-bold text-white tracking-tight">
                  Shopper Feedback
                </h3>
              </div>
              <Link href="/grocery-stores/reviews" className="text-xs font-bold text-[#FCD223] hover:underline">
                View All
              </Link>
            </div>

            <div className="space-y-3">
              {recentShopperReviews.length === 0 ? (
                <div className="rounded-xl border border-white/5 bg-[#18181B] p-6 text-center text-xs text-zinc-500">
                  No customer reviews yet. Verified shopper reviews will appear here.
                </div>
              ) : (
                recentShopperReviews.map((rev) => (
                  <div key={rev.id} className="rounded-xl border border-white/10 bg-[#18181B] p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-white">{rev.customer}</span>
                        <UserCheck className="h-3 w-3 text-emerald-400" />
                      </div>
                      <div className="flex items-center gap-0.5">
                        {[...Array(rev.rating)].map((_, i) => (
                          <Star key={i} className="h-3 w-3 fill-[#FCD223] text-[#FCD223]" />
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-[#A1A1AA] leading-relaxed italic">
                      &quot;{rev.comment}&quot;
                    </p>
                    <div className="flex items-center justify-between pt-1 text-[11px] text-[#71717A]">
                      <span>{rev.basket}</span>
                      <span>{rev.time}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
