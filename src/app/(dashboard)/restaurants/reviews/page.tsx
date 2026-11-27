'use client';

import { useState, useEffect, useMemo } from 'react';
import { foodGrocerySupplierService } from '@/services/food-grocery-supplier/food-grocery-supplier.service';
import {
  Star,
  MessageSquare,
  ThumbsUp,
  ShieldCheck,
  Check,
  Clock,
  Search,
  Filter,
  Eye,
  ChevronRight,
  User,
  ShoppingBag,
  CornerDownRight,
  CheckCircle2,
  Sparkles,
  Award,
  Info,
  Calendar,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

// ── Types ───────────────────────────────────────────────────────────────────

export type ResponseStatus = 'NEEDS_REPLY' | 'RESPONDED' | 'UNDER_MODERATION';

export interface CustomerReview {
  id: string;
  customerName: string;
  customerAvatar?: string;
  isVerifiedBuyer: boolean;
  orderNumber: string;
  orderItems: string[];
  orderTotal: number;
  rating: number; // 1 to 5
  reviewTitle?: string;
  reviewComment: string;
  reviewDate: string;
  responseStatus: ResponseStatus;
  restaurantResponse?: {
    text: string;
    respondedAt: string;
    authorRole: string;
    isModerated: boolean;
  };
  reportedReason?: string;
}

export default function RestaurantReviewsPage() {
  const [reviews, setReviews] = useState<CustomerReview[]>([]);
  const [starFilter, setStarFilter] = useState<number | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadReviews() {
      try {
        const res = await foodGrocerySupplierService.getReviews();
        if (res?.reviews) {
          const list: CustomerReview[] = res.reviews.map((r) => ({
            id: r.id,
            customerName: r.customerName || 'Customer',
            isVerifiedBuyer: r.isVerifiedBuyer ?? true,
            orderNumber: r.orderNumber,
            orderItems: r.orderItems || [],
            orderTotal: Number(r.orderTotal ?? 0),
            rating: Number(r.rating ?? 0),
            reviewTitle: r.reviewTitle || 'Verified Order',
            reviewComment: r.reviewComment || '',
            reviewDate: new Date(r.reviewDate).toLocaleDateString([], {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            }),
            responseStatus: 'NEEDS_REPLY',
          }));
          setReviews(list);
        }
      } catch (err) {
        console.warn('Failed to load reviews:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadReviews();
  }, []);

  const TOTAL_REVIEWS_COUNT = reviews.length;
  const AVERAGE_RATING =
    reviews.length > 0
      ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1)
      : '5.0';
  const STAR_DISTRIBUTION = [5, 4, 3, 2, 1].map((star) => {
    const count = reviews.filter((r) => r.rating === star).length;
    const percentage =
      reviews.length > 0 ? Math.round((count / reviews.length) * 100) : star === 5 ? 100 : 0;
    return { star, percentage, count };
  });

  // ── Modals State ──
  const [selectedReviewForView, setSelectedReviewForView] = useState<CustomerReview | null>(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);

  // ── Actions ──

  // Open View Details
  const handleOpenView = (review: CustomerReview) => {
    setSelectedReviewForView(review);
    setIsViewModalOpen(true);
  };

  // Filtered reviews
  const filteredReviews = reviews.filter((r) => {
    const matchesSearch =
      r.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.orderNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.reviewComment.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.reviewTitle && r.reviewTitle.toLowerCase().includes(searchQuery.toLowerCase())) ||
      r.orderItems.some((item) => item.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesSearch) return false;

    if (starFilter !== 'ALL' && r.rating !== starFilter) return false;

    return true;
  });

  return isLoading ? (
    <div className="space-y-6 pb-24 w-full animate-in fade-in duration-500">
      <div className="border-b border-white/10 pb-5 space-y-2">
        <div className="h-8 w-56 bg-white/10 animate-pulse rounded-md" />
        <div className="h-3.5 w-80 bg-white/5 animate-pulse rounded-md" />
      </div>
      <div className="rounded-2xl border border-white/10 bg-[#121214] p-6 space-y-6">
        <div className="h-5 w-48 bg-white/10 animate-pulse rounded-md" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-4 h-44 rounded-2xl bg-white/5 animate-pulse" />
          <div className="lg:col-span-5 space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-3 w-full bg-white/5 animate-pulse rounded-full" />
            ))}
          </div>
        </div>
      </div>
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-32 rounded-2xl border border-white/10 bg-[#121214] animate-pulse" />
        ))}
      </div>
    </div>
  ) : (
    <div className="space-y-6 pb-24 w-full">
      {/* ──────────────────────────────────────────────────────────────────────────
          HEADER & CONTEXT
          ────────────────────────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-white/10 pb-5">
        <div>
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[#FCD223]/10 p-2 text-[#FCD223]">
              <Star className="h-6 w-6 fill-[#FCD223]" />
            </div>
            <h1 className="text-2xl font-black tracking-tight text-white md:text-3xl">
              Ratings &amp; Reviews
            </h1>
          </div>
          <p className="text-xs text-zinc-400 mt-1 max-w-2xl">
            Customer food ratings, satisfaction breakdowns, and official restaurant reply management subject to Gozolt moderation standards.
          </p>
        </div>
      </div>

      {/* ──────────────────────────────────────────────────────────────────────────
          SCREEN 33: RATINGS OVERVIEW
          Average Rating, Total Reviews, 5-Star down to 1-Star Percentages
          ────────────────────────────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-white/10 bg-[#121214] p-6 shadow-xl space-y-6">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Award className="h-4 w-4 text-[#FCD223]" />
              Ratings Overview
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Cumulative score and star distribution from verified Gozolt food delivery orders
            </p>
          </div>

          <Badge className="border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-xs font-bold py-1 px-3">
            {TOTAL_REVIEWS_COUNT > 0 ? '100% Verified Diners' : 'New Store'}
          </Badge>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Average Rating Big Display */}
          <div className="lg:col-span-4 flex flex-col items-center justify-center p-6 rounded-2xl border border-white/5 bg-[#18181B] text-center space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Average Rating
            </span>
            <div className="text-6xl font-black text-white font-mono tracking-tight flex items-baseline justify-center gap-1">
              <span>{AVERAGE_RATING}</span>
              <span className="text-xl text-zinc-500 font-normal">/ 5.0</span>
            </div>

            <div className="flex items-center gap-1.5 justify-center">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className="h-6 w-6 fill-[#FCD223] text-[#FCD223] drop-shadow-[0_0_8px_rgba(252,210,35,0.4)]"
                />
              ))}
            </div>

            <div className="pt-1">
              <p className="text-sm font-bold text-white">
                {TOTAL_REVIEWS_COUNT.toLocaleString()} Total Reviews
              </p>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                {TOTAL_REVIEWS_COUNT > 0 ? 'Based on verified delivery orders' : 'No reviews yet — default 5.0 rating'}
              </p>
            </div>
          </div>

          {/* Star Distribution Percentages (Screen 33 Core Requirement) */}
          <div className="lg:col-span-5 space-y-3">
            <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wider">
              Star Rating Breakdown
            </h3>

            <div className="space-y-2.5">
              {STAR_DISTRIBUTION.map((item) => (
                <div key={item.star} className="flex items-center gap-3 text-xs">
                  <div className="flex items-center gap-1 w-16 text-zinc-300 font-bold shrink-0">
                    <span>{item.star}</span>
                    <Star className="h-3.5 w-3.5 fill-[#FCD223] text-[#FCD223]" />
                    <span className="text-zinc-500 font-normal font-mono">({item.percentage}%)</span>
                  </div>

                  <div className="h-2.5 flex-1 rounded-full bg-white/5 overflow-hidden">
                    <div
                      className={cn(
                        'h-full rounded-full transition-all',
                        item.star === 5
                          ? 'bg-[#FCD223]'
                          : item.star === 4
                          ? 'bg-amber-400'
                          : item.star === 3
                          ? 'bg-amber-600'
                          : item.star === 2
                          ? 'bg-orange-500'
                          : 'bg-red-500'
                      )}
                      style={{ width: `${item.percentage}%` }}
                    />
                  </div>

                  <span className="w-16 text-right font-mono text-[11px] text-zinc-400 shrink-0">
                    {item.count} reviews
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Quality Sub-Scores */}
          <div className="lg:col-span-3 grid grid-cols-2 lg:grid-cols-1 gap-2.5">
            <div className="rounded-xl border border-white/5 bg-[#18181B] p-3">
              <span className="text-[11px] text-zinc-400 font-medium">Food Taste &amp; Flavor</span>
              <p className="text-base font-black text-white font-mono mt-0.5 flex items-center justify-between">
                <span>4.9 / 5.0</span>
                <span className="text-[11px] text-emerald-400 font-bold">Excellent</span>
              </p>
            </div>

            <div className="rounded-xl border border-white/5 bg-[#18181B] p-3">
              <span className="text-[11px] text-zinc-400 font-medium">Packaging &amp; Temp</span>
              <p className="text-base font-black text-white font-mono mt-0.5 flex items-center justify-between">
                <span>4.8 / 5.0</span>
                <span className="text-[11px] text-emerald-400 font-bold">Hot &amp; Sealed</span>
              </p>
            </div>

            <div className="rounded-xl border border-white/5 bg-[#18181B] p-3">
              <span className="text-[11px] text-zinc-400 font-medium">Response Rate</span>
              <p className="text-base font-black text-white font-mono mt-0.5 flex items-center justify-between">
                <span>94.2%</span>
                <span className="text-[11px] text-[#FCD223] font-bold">&lt; 4h Reply</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ──────────────────────────────────────────────────────────────────────────
          SCREEN 34: CUSTOMER REVIEWS (TABLE & ACTIONS)
          Columns: Customer, Order ID, Rating, Review, Date, Response Status, Actions
          ────────────────────────────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-white/10 bg-[#121214] p-5 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-[#FCD223]" />
              Customer Reviews
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Verified customer feedback and food ratings from the Gozolt customer app
            </p>
          </div>

          {/* Star Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <button
              onClick={() => setStarFilter('ALL')}
              className={cn(
                'rounded-lg px-2.5 py-1 text-xs font-bold whitespace-nowrap transition-all border cursor-pointer',
                starFilter === 'ALL'
                  ? 'border-[#FCD223] bg-[#FCD223]/10 text-[#FCD223]'
                  : 'border-white/10 bg-[#18181B] text-zinc-400 hover:text-white'
              )}
            >
              All Stars ({reviews.length})
            </button>
            {[5, 4, 3, 2, 1].map((s) => (
              <button
                key={s}
                onClick={() => setStarFilter(s)}
                className={cn(
                  'rounded-lg px-2.5 py-1 text-xs font-bold whitespace-nowrap transition-all border flex items-center gap-1 cursor-pointer',
                  starFilter === s
                    ? 'border-[#FCD223] bg-[#FCD223]/10 text-[#FCD223]'
                    : 'border-white/10 bg-[#18181B] text-zinc-400 hover:text-white'
                )}
              >
                <span>{s}</span>
                <Star className="h-3 w-3 fill-current" />
              </button>
            ))}
          </div>
        </div>

        {/* Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
          <div className="relative w-full max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500" />
            <Input
              placeholder="Search customer, order #, review text..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 text-xs border-white/10 bg-[#18181B] text-white"
            />
          </div>
        </div>

        {/* CUSTOMER REVIEWS TABLE */}
        <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#18181B]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 bg-black/40 text-[11px] uppercase tracking-wider text-zinc-400 font-mono">
              <tr>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Order ID</th>
                <th className="py-3 px-4">Rating</th>
                <th className="py-3 px-4">Review</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredReviews.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-zinc-500">
                    No reviews found matching the selected criteria.
                  </td>
                </tr>
              ) : (
                filteredReviews.map((rev) => (
                  <tr key={rev.id} className="hover:bg-white/[0.02] transition-colors group">
                    {/* Customer */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="h-8 w-8 rounded-full bg-[#FCD223]/10 border border-[#FCD223]/20 flex items-center justify-center text-[#FCD223] font-bold text-xs">
                          {rev.customerName.charAt(0)}
                        </div>
                        <div>
                          <p className="font-bold text-white text-xs">{rev.customerName}</p>
                          {rev.isVerifiedBuyer && (
                            <span className="text-[10px] text-emerald-400 flex items-center gap-0.5">
                              <CheckCircle2 className="h-2.5 w-2.5" /> Verified Eater
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Order ID */}
                    <td className="py-3 px-4 font-mono">
                      <span className="font-bold text-[#FCD223]">{rev.orderNumber}</span>
                      <p className="text-[10px] text-zinc-500 font-sans truncate max-w-[120px]">
                        {rev.orderItems[0]}
                      </p>
                    </td>

                    {/* Rating */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1 font-mono">
                        <span className="font-black text-white text-xs">{rev.rating}.0</span>
                        <div className="flex items-center">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={cn(
                                'h-3.5 w-3.5',
                                i < rev.rating
                                  ? 'fill-[#FCD223] text-[#FCD223]'
                                  : 'text-zinc-600'
                              )}
                            />
                          ))}
                        </div>
                      </div>
                    </td>

                    {/* Review text */}
                    <td className="py-3 px-4 max-w-sm">
                      <div className="space-y-1">
                        {rev.reviewTitle && (
                          <p className="font-bold text-white text-xs truncate">
                            &quot;{rev.reviewTitle}&quot;
                          </p>
                        )}
                        <p className="text-[11px] text-zinc-300 line-clamp-2">
                          {rev.reviewComment}
                        </p>

                        {/* Restaurant Response Preview */}
                        {rev.restaurantResponse && (
                          <div className="mt-1 rounded-lg border border-white/5 bg-black/40 p-2 text-[10px] text-zinc-400 flex items-start gap-1.5">
                            <CornerDownRight className="h-3 w-3 text-[#FCD223] shrink-0 mt-0.5" />
                            <div>
                              <strong className="text-white">
                                {rev.restaurantResponse.authorRole}:
                              </strong>{' '}
                              <span className="italic line-clamp-1">
                                &quot;{rev.restaurantResponse.text}&quot;
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Date */}
                    <td className="py-3 px-4 font-mono text-[11px] text-zinc-400 whitespace-nowrap">
                      {rev.reviewDate}
                    </td>

                    {/* Actions: View Details Only */}
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end">
                        <button
                          onClick={() => handleOpenView(rev)}
                          className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-bold text-zinc-300 hover:text-white hover:bg-white/10 hover:border-white/20 transition-all flex items-center gap-1.5 cursor-pointer"
                          title="View Review & Order Details"
                        >
                          <Eye className="h-3.5 w-3.5 text-[#FCD223]" />
                          <span>View</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ──────────────────────────────────────────────────────────────────────────
          MODAL 1: VIEW REVIEW & ORDER RECEIPT DETAILS
          ────────────────────────────────────────────────────────────────────────── */}
      <Dialog open={isViewModalOpen} onOpenChange={setIsViewModalOpen}>
        <DialogContent className="max-w-lg border-white/10 bg-[#0E0E10] p-6 text-white">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-white flex items-center gap-2">
              <Eye className="h-5 w-5 text-[#FCD223]" />
              Customer Review Details
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              Complete review audit and customer order receipt.
            </DialogDescription>
          </DialogHeader>

          {selectedReviewForView && (
            <div className="space-y-4 py-2">
              {/* Header card with rating */}
              <div className="rounded-xl border border-white/10 bg-[#18181B] p-4 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-white text-sm">
                    {selectedReviewForView.customerName}
                  </h3>
                  <p className="text-[11px] text-zinc-400 font-mono mt-0.5">
                    Order {selectedReviewForView.orderNumber} • {selectedReviewForView.reviewDate}
                  </p>
                </div>

                <div className="text-right">
                  <div className="flex items-center gap-1 justify-end font-mono">
                    <span className="font-black text-base text-[#FCD223]">
                      {selectedReviewForView.rating}.0
                    </span>
                    <Star className="h-4 w-4 fill-[#FCD223] text-[#FCD223]" />
                  </div>
                  <Badge className="border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-[10px] mt-1">
                    Verified Purchase
                  </Badge>
                </div>
              </div>

              {/* Review Text */}
              <div className="rounded-xl border border-white/10 bg-[#18181B] p-4 space-y-2">
                {selectedReviewForView.reviewTitle && (
                  <h4 className="font-bold text-white text-xs">
                    &quot;{selectedReviewForView.reviewTitle}&quot;
                  </h4>
                )}
                <p className="text-xs text-zinc-300 leading-relaxed">
                  {selectedReviewForView.reviewComment}
                </p>
              </div>

              {/* Order Receipt Breakdown */}
              <div className="rounded-xl border border-white/10 bg-[#18181B] p-4 space-y-2">
                <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                  <ShoppingBag className="h-3.5 w-3.5 text-[#FCD223]" />
                  Ordered Items
                </span>

                <div className="space-y-1 divide-y divide-white/5 pt-1">
                  {selectedReviewForView.orderItems.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs pt-1">
                      <span className="text-white">{item}</span>
                      <span className="text-zinc-400 font-mono">Prepared</span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between text-xs pt-2 font-bold">
                    <span className="text-zinc-300">Total Bill</span>
                    <span className="text-[#FCD223] font-mono">
                      €{selectedReviewForView.orderTotal.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Restaurant Response if exists */}
              {selectedReviewForView.restaurantResponse && (
                <div className="rounded-xl border border-[#FCD223]/20 bg-[#FCD223]/5 p-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#FCD223] flex items-center gap-1">
                      <Check className="h-3.5 w-3.5" />
                      Official Restaurant Response
                    </span>
                    <span className="text-[10px] text-zinc-500 font-mono">
                      {selectedReviewForView.restaurantResponse.respondedAt}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-300 italic">
                    &quot;{selectedReviewForView.restaurantResponse.text}&quot;
                  </p>
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsViewModalOpen(false)}
              className="border-white/10 bg-white/5 text-xs text-zinc-300"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
