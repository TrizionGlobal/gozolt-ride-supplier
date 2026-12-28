'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Package,
  RefreshCw,
  Search,
  ShieldAlert,
  User,
} from 'lucide-react';
import { foodGrocerySupplierService } from '@/services/food-grocery-supplier/food-grocery-supplier.service';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { formatDateTime } from '@/lib/utils';

export interface ReportedOrderIssue {
  id: string;
  orderId: string;
  orderNumber: string;
  serviceType: string;
  orderTotal: number;
  orderDate: string;
  customerName: string;
  customerPhone?: string | null;
  customerEmail?: string | null;
  issueType: string;
  affectedItems: Array<{
    orderItemId?: string | null;
    productName: string;
    quantity: number;
  }>;
  description: string;
  photoUrls: string[];
  reportedAt: string;
}

const ISSUE_TYPE_LABELS: Record<string, string> = {
  MISSING_ITEM: 'Missing Item',
  WRONG_ITEM: 'Wrong Item',
  DAMAGED_OR_SPILLED: 'Damaged / Spilled',
  POOR_QUALITY: 'Poor Quality',
  COLD_OR_EXPIRED: 'Cold / Expired',
  PACKAGING_ISSUE: 'Packaging Issue',
  OTHER: 'Other Issue',
};

function formatIssueLabel(type: string) {
  return ISSUE_TYPE_LABELS[type] ?? type.replace(/_/g, ' ');
}

export function ReportedIssuesView({
  title = 'Reported Issues',
  subtitle = 'View-only log of customer-reported order item issues.',
}: {
  title?: string;
  subtitle?: string;
}) {
  const [issues, setIssues] = useState<ReportedOrderIssue[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [issueTypeFilter, setIssueTypeFilter] = useState<string>('ALL');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalIssues, setTotalIssues] = useState(0);
  const [summary, setSummary] = useState({
    total: 0,
    missingOrWrong: 0,
    qualityOrDamage: 0,
  });
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const PAGE_LIMIT = 20;

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed === debouncedSearch) return;
    const t = setTimeout(() => {
      setPage(1);
      setDebouncedSearch(trimmed);
    }, 350);
    return () => clearTimeout(t);
  }, [searchQuery, debouncedSearch]);

  const loadIssues = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await foodGrocerySupplierService.getIssues({
        page,
        limit: PAGE_LIMIT,
        search: debouncedSearch,
        issueType: issueTypeFilter,
      });
      setIssues(Array.isArray(res?.issues) ? res.issues : []);
      setTotalIssues(Number(res?.totalIssues ?? 0));
      setTotalPages(Math.max(1, Number(res?.totalPages ?? 1)));
      if (res?.summary) {
        setSummary(res.summary);
      }
    } catch (err) {
      console.warn('Failed to load reported issues:', err);
      setIssues([]);
    } finally {
      setIsLoading(false);
    }
  }, [page, debouncedSearch, issueTypeFilter]);

  useEffect(() => {
    loadIssues();
  }, [loadIssues]);

  const startRecord = totalIssues === 0 ? 0 : (page - 1) * PAGE_LIMIT + 1;
  const endRecord = Math.min(page * PAGE_LIMIT, totalIssues);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="h-6 w-6 text-primary" />
            <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={loadIssues}
          disabled={isLoading}
          className="gap-2 self-start"
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Summary & Filters */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Total Reported Issues
          </p>
          {isLoading && summary.total === 0 ? (
            <div className="mt-2 h-7 w-14 animate-pulse rounded-md bg-white/10" />
          ) : (
            <p className="mt-1 text-2xl font-bold">{summary.total}</p>
          )}
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Missing / Wrong Items
          </p>
          {isLoading && summary.total === 0 ? (
            <div className="mt-2 h-7 w-14 animate-pulse rounded-md bg-white/10" />
          ) : (
            <p className="mt-1 text-2xl font-bold">{summary.missingOrWrong}</p>
          )}
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Quality / Damage Issues
          </p>
          {isLoading && summary.total === 0 ? (
            <div className="mt-2 h-7 w-14 animate-pulse rounded-md bg-white/10" />
          ) : (
            <p className="mt-1 text-2xl font-bold">{summary.qualityOrDamage}</p>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-md flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by order # or customer..."
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={issueTypeFilter === 'ALL' ? 'default' : 'outline'}
            onClick={() => {
              setPage(1);
              setIssueTypeFilter('ALL');
            }}
          >
            All ({summary.total})
          </Button>
          {Object.keys(ISSUE_TYPE_LABELS).map((type) => (
            <Button
              key={type}
              size="sm"
              variant={issueTypeFilter === type ? 'default' : 'outline'}
              onClick={() => {
                setPage(1);
                setIssueTypeFilter(type);
              }}
            >
              {formatIssueLabel(type)}
            </Button>
          ))}
        </div>
      </div>

      {/* Issues List */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-border bg-card p-4 animate-pulse"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex-1 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="h-4 w-28 rounded bg-white/10" />
                    <div className="h-5 w-24 rounded-full bg-white/10" />
                    <div className="h-3.5 w-36 rounded bg-white/5" />
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="h-4 w-32 rounded bg-white/10" />
                    <div className="h-4 w-24 rounded bg-white/5" />
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="h-5 w-28 rounded-full bg-white/5" />
                    <div className="h-5 w-24 rounded-full bg-white/5" />
                  </div>
                  <div className="h-4 w-3/4 rounded bg-white/10" />
                </div>
                <div className="flex shrink-0 gap-2">
                  <div className="h-20 w-20 rounded-lg bg-white/5" />
                  <div className="h-20 w-20 rounded-lg bg-white/5" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : issues.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <AlertTriangle className="mx-auto h-9 w-9 text-muted-foreground/60" />
          <p className="mt-3 text-base font-semibold">No reported issues</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Customer-reported order item issues will appear here for your review.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {issues.map((issue) => (
            <div
              key={issue.id}
              className="rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/40"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-primary">
                      {issue.orderNumber}
                    </span>
                    <Badge variant="destructive" className="text-xs">
                      {formatIssueLabel(issue.issueType)}
                    </Badge>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatDateTime(issue.reportedAt)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <User className="h-4 w-4" />
                    <span className="font-medium text-foreground">
                      {issue.customerName}
                    </span>
                    <span>•</span>
                    <span>Order Total: €{issue.orderTotal.toFixed(2)}</span>
                  </div>

                  {issue.affectedItems.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <Package className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-muted-foreground">Affected items:</span>
                      {issue.affectedItems.map((it, idx) => (
                        <Badge key={idx} variant="secondary" className="text-xs">
                          {it.quantity}x {it.productName}
                        </Badge>
                      ))}
                    </div>
                  )}

                  <p className="text-sm text-foreground/90">{issue.description}</p>
                </div>

                {issue.photoUrls.length > 0 && (
                  <div className="flex shrink-0 flex-wrap gap-2 sm:justify-end">
                    {issue.photoUrls.map((url, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setPreviewImageUrl(url)}
                        className="group relative overflow-hidden rounded-lg border border-border transition-all hover:border-primary"
                        title="Click to view full image"
                      >
                        <img
                          src={url}
                          alt={`Issue photo ${idx + 1}`}
                          className="h-20 w-20 object-cover transition-transform group-hover:scale-105"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination Footer */}
      {!isLoading && totalIssues > 0 && (
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            Showing <span className="font-semibold text-foreground">{startRecord}</span>–
            <span className="font-semibold text-foreground">{endRecord}</span> of{' '}
            <span className="font-semibold text-foreground">{totalIssues}</span> reported issues
            {' '}• Page <span className="font-semibold text-foreground">{page}</span> of{' '}
            <span className="font-semibold text-foreground">{totalPages}</span>
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1 || isLoading}
              className="gap-1"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages || isLoading}
              className="gap-1"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Full Image Preview Modal */}
      <Dialog
        open={!!previewImageUrl}
        onOpenChange={(open) => !open && setPreviewImageUrl(null)}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between pr-6">
              <span>Reported Issue Photo</span>
              {previewImageUrl && (
                <a
                  href={previewImageUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  Open in new tab
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </DialogTitle>
          </DialogHeader>
          {previewImageUrl && (
            <div className="flex max-h-[75vh] items-center justify-center overflow-hidden rounded-lg border border-border bg-black/40">
              <img
                src={previewImageUrl}
                alt="Full issue photo"
                className="max-h-[75vh] w-auto max-w-full object-contain"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
