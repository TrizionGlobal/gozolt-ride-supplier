'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { foodGrocerySupplierService } from '@/services/food-grocery-supplier/food-grocery-supplier.service';
import {
  BarChart3,
  TrendingUp,
  Clock,
  Calendar,
  Sparkles,
  ArrowUpRight,
  Download,
  Euro,
  ShoppingBag,
  Printer,
  FileSpreadsheet,
  FileText,
  Truck,
  Flame,
  Search,
  CheckCircle2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';

export type DateRangeKey = 'today' | '7d' | '30d' | '90d' | 'ytd';

export default function GroceryAnalyticsPage() {
  const [dateRange, setDateRange] = useState<DateRangeKey>('30d');
  const [revenueView, setRevenueView] = useState<'day' | 'week' | 'month'>('week');
  const [hoveredRevenueIndex, setHoveredRevenueIndex] = useState<number | null>(null);
  const [analyticsData, setAnalyticsData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadStats() {
      setIsLoading(true);
      try {
        const data = await foodGrocerySupplierService.getAnalytics(dateRange);
        setAnalyticsData(data);
      } catch (err) {
        console.error('Failed to load analytics:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadStats();
  }, [dateRange]);

  const financialTotals = analyticsData?.financialTotals ?? {
    grossSales: 0,
    platformCommissionRate: 0,
    platformCommission: 0,
    netStorePayout: 0,
    totalOrders: 0,
    completedOrders: 0,
    cancelledOrders: 0,
    fulfillmentRate: '0.0',
    cancellationRate: '0.0%',
    averageBasketValue: 0,
    avgPickingTimeMins: 0,
  };

  const departmentBreakdown: any[] = analyticsData?.departmentBreakdown ?? [];
  const bestSellingItems: any[] = analyticsData?.bestSellingItems ?? [];
  const leastSellingItems: any[] = analyticsData?.leastSellingItems ?? [];

  const revenueChartData: Array<{ label: string; revenue: number; orders: number }> =
    analyticsData?.revenueChartData ?? [
      { label: 'Mon', revenue: 0, orders: 0 },
      { label: 'Tue', revenue: 0, orders: 0 },
      { label: 'Wed', revenue: 0, orders: 0 },
      { label: 'Thu', revenue: 0, orders: 0 },
      { label: 'Fri', revenue: 0, orders: 0 },
      { label: 'Sat', revenue: 0, orders: 0 },
      { label: 'Sun', revenue: 0, orders: 0 },
    ];

  const maxRevenue = Math.max(1, ...revenueChartData.map((d) => d.revenue));

  // CSV Export
  const handleExportCSV = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      'Metric,Amount\n' +
      `Gross Supermarket Sales,€${financialTotals.grossSales.toFixed(2)}\n` +
      `Platform Fee (0%),€${financialTotals.platformCommission.toFixed(2)}\n` +
      `Net Supermarket Payout,€${financialTotals.netStorePayout.toFixed(2)}\n` +
      `Orders Completed,${financialTotals.completedOrders}\n` +
      `Average Basket Value,€${financialTotals.averageBasketValue.toFixed(2)}\n`;

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `grocery-analytics-${dateRange}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Analytics CSV Exported');
  };

  if (isLoading) {
    return (
      <div className="space-y-6 pb-20 animate-in fade-in duration-500">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between border-b border-white/10 pb-5">
          <div className="space-y-2">
            <div className="h-3.5 w-40 bg-white/5 animate-pulse rounded-md" />
            <div className="h-8 w-56 bg-white/10 animate-pulse rounded-md" />
          </div>
          <div className="h-9 w-64 bg-white/5 animate-pulse rounded-xl" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="rounded-2xl border border-white/10 bg-[#121214] p-5 h-32 animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-2xl border border-white/10 bg-[#121214] p-5 h-72 animate-pulse" />
          <div className="rounded-2xl border border-white/10 bg-[#121214] p-5 h-72 animate-pulse" />
        </div>
      </div>
    );
  }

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
            <span className="text-[#FCD223]">Reports & Analytics</span>
          </div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-black text-white md:text-3xl tracking-tight">
              Reports & Analytics
            </h1>
            <Badge className="bg-emerald-500/15 border-emerald-500/30 text-emerald-400 text-xs font-semibold px-2 py-0.5">
              Audited & Reconciled
            </Badge>
          </div>
          <p className="text-sm text-[#A1A1AA] mt-0.5">
            Comprehensive supermarket sales turnover, department velocity, order volume, and net bank payouts.
          </p>
        </div>

        {/* Date Filters & Export */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center rounded-xl border border-white/10 bg-[#121214] p-1 shadow-sm">
            {(['today', '7d', '30d', '90d', 'ytd'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setDateRange(r)}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-semibold uppercase transition-all',
                  dateRange === r
                    ? 'bg-[#FCD223] text-black shadow-sm font-bold'
                    : 'text-[#A1A1AA] hover:text-white'
                )}
              >
                {r}
              </button>
            ))}
          </div>

          <Button
            onClick={handleExportCSV}
            variant="outline"
            size="sm"
            className="rounded-xl border-white/10 bg-[#121214] text-white hover:bg-white/5"
          >
            <Download className="h-3.5 w-3.5 mr-1.5 text-[#FCD223]" />
            CSV
          </Button>
        </div>
      </div>

      {/* ──────────────────────────────────────────────────────────────────────────
          SECTION 1: AUDITED FINANCIAL ACCOUNTING (4 CLEAN CARDS)
          ────────────────────────────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-white/10 bg-[#121214] p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Euro className="h-5 w-5 text-[#FCD223]" />
            <div>
              <h2 className="text-base font-bold text-white tracking-tight">
                Audited Financial Accounting (Gross vs Net)
              </h2>
              <p className="text-xs text-[#A1A1AA]">
                Transparent breakdown of customer basket totals and net bank payout (0% platform commission).
              </p>
            </div>
          </div>
          <Badge className="bg-emerald-500/15 border-emerald-500/30 text-emerald-400 text-xs font-semibold">
            Reconciled
          </Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
          {/* Total Gross Sales */}
          <div className="p-4 rounded-xl border border-white/5 bg-[#18181B] space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
              Total Gross Sales
            </p>
            <p className="text-2xl font-black text-white">
              €{financialTotals.grossSales.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </p>
            <p className="text-[11px] text-[#71717A]">Customer checkout basket value</p>
          </div>

          {/* Orders Fulfilled */}
          <div className="p-4 rounded-xl border border-white/5 bg-[#18181B] space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
              Orders Fulfilled
            </p>
            <p className="text-2xl font-black text-white">
              {financialTotals.completedOrders.toLocaleString()}
            </p>
            <p className="text-[11px] text-emerald-400 font-medium">
              {financialTotals.fulfillmentRate}% fulfillment success rate
            </p>
          </div>

          {/* Platform Fee (0%) */}
          <div className="p-4 rounded-xl border border-white/5 bg-[#18181B] space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
              Platform Fee (0%)
            </p>
            <p className="text-2xl font-black text-blue-400">
              €{financialTotals.platformCommission.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </p>
            <p className="text-[11px] text-[#71717A]">Zero commission on store orders</p>
          </div>

          {/* Net Payout to Bank */}
          <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Net Payout to Bank
            </p>
            <p className="text-2xl font-black text-emerald-400">
              €{financialTotals.netStorePayout.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </p>
            <p className="text-[11px] text-emerald-300 font-medium">Available for SEPA transfer</p>
          </div>
        </div>
      </div>

      {/* ──────────────────────────────────────────────────────────────────────────
          SECTION 2: SALES TURNOVER OVER TIME (CHART)
          ────────────────────────────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-white/10 bg-[#121214] p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[#FCD223]" />
              Supermarket Sales Performance
            </h3>
            <p className="text-xs text-[#A1A1AA] mt-0.5">
              Daily revenue velocity and checkout basket volumes
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center rounded-xl border border-white/10 bg-[#18181B] p-1 text-xs">
              {(['day', 'week', 'month'] as const).map((v) => (
                <button
                  key={v}
                  onClick={() => setRevenueView(v)}
                  className={cn(
                    'px-2.5 py-1 rounded-lg uppercase font-bold transition-all',
                    revenueView === v ? 'bg-[#FCD223] text-black' : 'text-[#A1A1AA] hover:text-white'
                  )}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Chart Bars */}
        <div className="pt-6 pb-2">
          <div className="grid grid-cols-7 gap-3 items-end h-48 border-b border-white/10 pb-2">
            {revenueChartData.map((d, index) => {
              const heightPct = Math.round((d.revenue / maxRevenue) * 100);
              const isHovered = hoveredRevenueIndex === index;

              return (
                <div
                  key={d.label}
                  onMouseEnter={() => setHoveredRevenueIndex(index)}
                  onMouseLeave={() => setHoveredRevenueIndex(null)}
                  className="group relative flex flex-col items-center justify-end h-full cursor-pointer"
                >
                  {isHovered && (
                    <div className="absolute -top-14 z-20 whitespace-nowrap rounded-lg bg-[#27272A] border border-white/20 px-2.5 py-1 text-[11px] shadow-xl text-center">
                      <p className="font-bold text-[#FCD223]">€{d.revenue.toLocaleString()}</p>
                      <p className="text-white/80">{d.orders} baskets</p>
                    </div>
                  )}

                  <div className="w-full max-w-[40px] bg-white/5 rounded-t-lg overflow-hidden flex flex-col justify-end h-full">
                    <div
                      style={{ height: `${heightPct}%` }}
                      className={cn(
                        'w-full transition-all duration-300 rounded-t-md',
                        isHovered
                          ? 'bg-[#FCD223] shadow-[0_0_15px_rgba(252,210,35,0.5)]'
                          : 'bg-gradient-to-t from-[#FCD223]/60 to-[#FCD223]'
                      )}
                    />
                  </div>
                  <span className="text-xs font-semibold text-[#A1A1AA] mt-2 group-hover:text-white transition-colors">
                    {d.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ──────────────────────────────────────────────────────────────────────────
          SECTION 3: PEAK SHOPPING TIMINGS & DEPARTMENT SHARE
          ────────────────────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Peak Ordering Timings */}
        <div className="rounded-2xl border border-white/10 bg-[#121214] p-5 shadow-lg space-y-4">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#FCD223]" />
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">
                Peak Grocery Shopping Timings
              </h3>
              <p className="text-xs text-[#A1A1AA]">
                Customer checkout volume concentration on mobile app
              </p>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <div className="p-3.5 rounded-xl border border-white/5 bg-[#18181B] space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white text-xs">Evening Dinner Prep Surge</span>
                <span className="text-xs font-mono font-bold text-[#FCD223]">17:30 – 20:00</span>
              </div>
              <div className="h-2 rounded-full bg-white/5 overflow-hidden">
                <div style={{ width: '46%' }} className="h-full bg-[#FCD223] rounded-full" />
              </div>
              <p className="text-[11px] text-[#A1A1AA]">
                46% of all daily supermarket orders. Fresh produce, meats, pasta and wine.
              </p>
            </div>

            <div className="p-3.5 rounded-xl border border-white/5 bg-[#18181B] space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white text-xs">Morning Breakfast & Pantry Restock</span>
                <span className="text-xs font-mono font-bold text-[#FCD223]">08:30 – 10:30</span>
              </div>
              <div className="h-2 rounded-full bg-white/5 overflow-hidden">
                <div style={{ width: '38%' }} className="h-full bg-emerald-400 rounded-full" />
              </div>
              <p className="text-[11px] text-[#A1A1AA]">
                38% of daily orders. Fresh milk, farm eggs, artisan sourdough, and citrus juice.
              </p>
            </div>

            <div className="p-3.5 rounded-xl border border-white/5 bg-[#18181B] space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white text-xs">Midday Quick Top-Up</span>
                <span className="text-xs font-mono font-bold text-[#FCD223]">12:00 – 14:00</span>
              </div>
              <div className="h-2 rounded-full bg-white/5 overflow-hidden">
                <div style={{ width: '16%' }} className="h-full bg-blue-400 rounded-full" />
              </div>
              <p className="text-[11px] text-[#A1A1AA]">
                16% of daily orders. Salads, beverages, snacks, and quick work pantry essentials.
              </p>
            </div>
          </div>
        </div>

        {/* Revenue by Department / Aisle */}
        <div className="rounded-2xl border border-white/10 bg-[#121214] p-5 shadow-lg space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingBag className="h-4 w-4 text-[#FCD223]" />
              <div>
                <h3 className="text-base font-bold text-white tracking-tight">
                  Revenue by Department & Aisle
                </h3>
                <p className="text-xs text-[#A1A1AA]">Category share of customer checkout volume</p>
              </div>
            </div>
            <span className="text-xs font-bold text-white/60">6 Departments</span>
          </div>

          <div className="space-y-3 pt-2">
            {departmentBreakdown.length === 0 ? (
              <p className="py-4 text-center text-xs text-zinc-500">No aisle sales recorded yet.</p>
            ) : (
              departmentBreakdown.map((dept) => (
                <div key={dept.name} className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">{dept.name}</span>
                    <span className="font-mono font-bold text-emerald-400">
                      €{dept.revenue.toLocaleString()} ({dept.sharePct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-white/5 overflow-hidden">
                    <div
                      style={{ width: `${dept.sharePct}%` }}
                      className="h-full bg-[#FCD223] rounded-full"
                    />
                  </div>
                  <p className="text-[11px] text-[#71717A]">
                    Top seller: <strong className="text-white/80">{dept.popularItem}</strong> • {dept.orders} orders
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* ──────────────────────────────────────────────────────────────────────────
          SECTION 4: BEST VS LEAST SELLERS
          ────────────────────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Best Selling Items (2 Cols) */}
        <div className="lg:col-span-2 rounded-2xl border border-white/10 bg-[#121214] p-5 shadow-lg space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-[#FCD223]" />
              <h3 className="text-base font-bold text-white tracking-tight">
                Top Velocity Grocery Essentials
              </h3>
            </div>
            <Link href="/grocery-stores/products" className="text-xs font-bold text-[#FCD223] hover:underline">
              Catalogue & Stock
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[#A1A1AA] uppercase tracking-wider font-semibold">
                  <th className="pb-3 pl-2">Rank</th>
                  <th className="pb-3">Product</th>
                  <th className="pb-3">Aisle</th>
                  <th className="pb-3 text-right">Units Sold</th>
                  <th className="pb-3 text-right">Gross Sales</th>
                  <th className="pb-3 text-right pr-2">Growth</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {bestSellingItems.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-zinc-500 font-sans text-xs">
                      No grocery products sold yet. Orders will populate live analytics here.
                    </td>
                  </tr>
                ) : (
                  bestSellingItems.map((item) => (
                    <tr key={item.name} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-3 pl-2 font-bold text-white/60">#{item.rank}</td>
                      <td className="py-3 font-semibold text-white">{item.name}</td>
                      <td className="py-3 text-[#A1A1AA]">{item.aisle}</td>
                      <td className="py-3 text-right font-bold text-white">{item.unitsSold}</td>
                      <td className="py-3 text-right font-bold text-emerald-400">€{item.grossRevenue.toFixed(2)}</td>
                      <td className="py-3 text-right pr-2 font-bold text-emerald-400">{item.trend}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Least Selling Items (1 Col) */}
        <div className="rounded-2xl border border-white/10 bg-[#121214] p-5 shadow-lg space-y-4">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-amber-400" />
            <h3 className="text-base font-bold text-white tracking-tight">
              Low Velocity Items
            </h3>
          </div>
          <p className="text-xs text-[#A1A1AA]">
            Products with low shelf turnover this period. Action recommended.
          </p>

          <div className="space-y-3 pt-1">
            {leastSellingItems.length === 0 ? (
              <p className="py-4 text-center text-xs text-zinc-500">No low velocity products detected.</p>
            ) : (
              leastSellingItems.map((item) => (
                <div key={item.name} className="p-3 rounded-xl border border-white/5 bg-[#18181B] space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-bold text-white">{item.name}</p>
                    <span className="text-[11px] font-mono text-white/70 shrink-0">
                      {item.unitsSold} sold
                    </span>
                  </div>
                  <p className="text-[11px] text-[#71717A]">{item.aisle} • €{item.grossRevenue.toFixed(2)}</p>
                  <p className="text-[11px] text-[#FCD223] pt-1 flex items-center gap-1">
                    <span>→</span> {item.recommendation}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
