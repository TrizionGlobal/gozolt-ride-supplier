'use client';

import { useState } from 'react';
import { XCircle, Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

const PRESET_REASONS = [
  'Items out of stock',
  'Kitchen / Store too busy',
  'Closing soon / Unable to fulfill',
  'Menu or pricing error',
  'Other',
];

interface SupplierCancelOrderDialogProps {
  open: boolean;
  orderLabel: string;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void>;
}

export function SupplierCancelOrderDialog({
  open,
  orderLabel,
  isSubmitting,
  onClose,
  onConfirm,
}: SupplierCancelOrderDialogProps) {
  const [selectedReason, setSelectedReason] = useState<string>(PRESET_REASONS[0]);
  const [customReason, setCustomReason] = useState<string>('');

  const isOther = selectedReason === 'Other';
  const finalReason = isOther ? customReason.trim() : selectedReason;
  const canSubmit = finalReason.length > 0 && !isSubmitting;

  const handleConfirm = async () => {
    if (!canSubmit) return;
    await onConfirm(finalReason);
    setSelectedReason(PRESET_REASONS[0]);
    setCustomReason('');
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !isSubmitting && onClose()}>
      <DialogContent className="border-white/10 bg-[#141416] text-white sm:max-w-md p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-bold text-white">
            <XCircle className="h-5 w-5 text-rose-400" />
            Cancel Order {orderLabel}
          </DialogTitle>
          <DialogDescription className="text-xs text-zinc-400">
            Select a reason for cancelling. Card/online payments will be refunded automatically, and the customer and courier will be notified immediately.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2.5 py-2">
          {PRESET_REASONS.map((reason) => {
            const active = selectedReason === reason;
            return (
              <button
                key={reason}
                type="button"
                disabled={isSubmitting}
                onClick={() => setSelectedReason(reason)}
                className={`w-full flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition-colors ${
                  active
                    ? 'border-rose-500/60 bg-rose-500/15 text-rose-200'
                    : 'border-white/10 bg-[#0A0A0A] text-zinc-300 hover:bg-white/5'
                }`}
              >
                <span>{reason}</span>
                <span
                  className={`h-3.5 w-3.5 rounded-full border flex items-center justify-center ${
                    active ? 'border-rose-400' : 'border-zinc-600'
                  }`}
                >
                  {active && <span className="h-2 w-2 rounded-full bg-rose-400" />}
                </span>
              </button>
            );
          })}

          {isOther && (
            <textarea
              rows={3}
              disabled={isSubmitting}
              value={customReason}
              onChange={(e) => setCustomReason(e.target.value)}
              placeholder="Enter cancellation reason (e.g., Fresh milk out of stock)..."
              className="mt-2 w-full rounded-xl border border-white/15 bg-[#0A0A0A] p-3 text-xs text-white placeholder-zinc-500 focus:border-rose-400 focus:outline-none"
            />
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={onClose}
            className="border-white/10 bg-transparent text-zinc-300 hover:bg-white/5 text-xs"
          >
            Keep Order
          </Button>
          <Button
            type="button"
            disabled={!canSubmit}
            onClick={handleConfirm}
            className="bg-rose-600 text-white hover:bg-rose-500 font-semibold text-xs"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                Cancelling...
              </>
            ) : (
              'Confirm Cancel'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
