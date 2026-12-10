'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Wallet,
  CheckCircle2,
  Clock,
  Receipt,
  Truck,
  RefreshCw,
  Info,
} from 'lucide-react';
import {
  foodGrocerySupplierService,
  type SupplierPayoutsResponse,
} from '@/services/food-grocery-supplier/food-grocery-supplier.service';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { formatOrderDateTime as formatDateTime } from '@/lib/utils';

const fmtEur = (n: number) =>
  `€${Number(n || 0).toLocaleString('en-MT', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export default function FoodGrocerySupplierPayoutsPage() {
  const [data, setData] = useState<SupplierPayoutsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadPayouts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await foodGrocerySupplierService.getPayouts();
      setData(res);
    } catch {
      toast.error('Failed to load payouts and settlement summary');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPayouts();
  }, [loadPayouts]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Payments &amp; Settlements</h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Track your Items Subtotal earnings, settled payouts from Gozolt Admin, and pending balance.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={loadPayouts}
          disabled={loading}
          className="border-[#2A2A2A] text-white hover:bg-[#2A2A2A]"
        >
          <RefreshCw className="mr-2 h-4 w-4" />
          Refresh
        </Button>
      </div>

      {/* Split Policy Banner */}
      <div className="flex items-start gap-3 rounded-xl border border-[#FCD223]/30 bg-[#FCD223]/5 p-4 text-sm text-[#E5E7EB]">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#FCD223]" />
        <div>
          <p className="font-semibold text-[#FCD223]">Order Payment Split Policy</p>
          <p className="mt-0.5 text-xs text-[#9CA3AF]">
            100% of the <span className="text-white font-medium">Items Subtotal</span> belongs to your store.{' '}
            <span className="text-white font-medium">Delivery Fee</span> goes directly to the delivery driver, and{' '}
            <span className="text-white font-medium">VAT (10% Platform)</span> is retained by Gozolt Admin.
          </p>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#2A2A2A] bg-[#141414] p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[#FCD223]/10 p-2.5 text-[#FCD223]">
              <Wallet className="h-5 w-5" />
            </div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
              Store Earnings (Subtotal)
            </p>
          </div>
          <p className="mt-3 text-2xl font-bold text-white">
            {loading ? '...' : fmtEur(data?.totalStoreEarnings ?? 0)}
          </p>
          <p className="mt-1 text-xs text-[#9CA3AF]">
            Across {data?.completedOrdersCount ?? 0} completed orders
          </p>
        </div>

        <div className="rounded-xl border border-[#2A2A2A] bg-[#141414] p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-amber-500/10 p-2.5 text-amber-400">
              <Clock className="h-5 w-5" />
            </div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
              Pending Settlement
            </p>
          </div>
          <p className="mt-3 text-2xl font-bold text-[#FCD223]">
            {loading ? '...' : fmtEur(data?.pendingBalance ?? 0)}
          </p>
          <p className="mt-1 text-xs text-[#9CA3AF]">Owed to your store by Admin</p>
        </div>

        <div className="rounded-xl border border-[#2A2A2A] bg-[#141414] p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-500/10 p-2.5 text-emerald-400">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
              Total Paid Out
            </p>
          </div>
          <p className="mt-3 text-2xl font-bold text-emerald-400">
            {loading ? '...' : fmtEur(data?.totalPaidOut ?? 0)}
          </p>
          <p className="mt-1 text-xs text-[#9CA3AF]">
            Card: {fmtEur(data?.cardOrdersSubtotal ?? 0)} · Cash: {fmtEur(data?.cashOrdersSubtotal ?? 0)}
          </p>
        </div>

        <div className="rounded-xl border border-[#2A2A2A] bg-[#141414] p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-purple-500/10 p-2.5 text-purple-400">
              <Receipt className="h-5 w-5" />
            </div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
              Excluded Charges
            </p>
          </div>
          <p className="mt-3 text-sm font-semibold text-white">
            VAT (10%): <span className="text-purple-300">{fmtEur(data?.platformVatCollected ?? 0)}</span>
          </p>
          <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-white">
            <Truck className="h-3.5 w-3.5 text-sky-400" />
            Delivery Fees: <span className="text-sky-300">{fmtEur(data?.deliveryFeesTotal ?? 0)}</span>
          </p>
        </div>
      </div>

      {/* Payout History Table */}
      <div className="rounded-xl border border-[#2A2A2A] bg-[#141414]">
        <div className="border-b border-[#2A2A2A] px-5 py-4">
          <h2 className="text-base font-bold text-white">Settlement History</h2>
          <p className="text-xs text-[#6B7280]">Payouts disbursed by Gozolt Admin</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#2A2A2A] text-xs uppercase text-[#6B7280]">
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Amount</th>
                <th className="px-5 py-3">Reference</th>
                <th className="px-5 py-3">Notes</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2A2A2A]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-[#6B7280]">
                    Loading settlements...
                  </td>
                </tr>
              ) : !data?.payoutHistory?.length ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-[#6B7280]">
                    No payouts recorded yet. Completed order subtotals accumulate in your pending settlement balance.
                  </td>
                </tr>
              ) : (
                data.payoutHistory.map((item) => (
                  <tr key={item.id} className="hover:bg-[#1A1A1A]/60">
                    <td className="px-5 py-3.5 text-xs text-[#D1D5DB]">
                      {formatDateTime(item.createdAt)}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-emerald-400">
                      {fmtEur(item.amount)}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#9CA3AF]">
                      {item.reference || '—'}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#9CA3AF]">
                      {item.notes || '—'}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge
                        variant="outline"
                        className="border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                      >
                        {item.status}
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
  );
}
