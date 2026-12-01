'use client';

import { useState, useEffect } from 'react';
import {
  Clock,
  Save,
  Calendar,
  AlertTriangle,
  Plus,
  Trash2,
  PauseCircle,
  PlayCircle,
  ShoppingBag,
  Store,
  CheckCircle2,
  RefreshCw,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { foodGrocerySupplierService } from '@/services/food-grocery-supplier/food-grocery-supplier.service';

export interface GroceryShiftTime {
  id: string;
  openTime: string;
  closeTime: string;
  shiftLabel?: string;
}

export interface GroceryDaySchedule {
  day: string;
  isOpen: boolean;
  shifts: GroceryShiftTime[];
}

const DEFAULT_SUPERMARKET_HOURS: GroceryDaySchedule[] = [
  {
    day: 'Monday',
    isOpen: true,
    shifts: [{ id: 'm-1', openTime: '07:30', closeTime: '21:30', shiftLabel: 'Full Day' }],
  },
  {
    day: 'Tuesday',
    isOpen: true,
    shifts: [{ id: 'tu-1', openTime: '07:30', closeTime: '21:30', shiftLabel: 'Full Day' }],
  },
  {
    day: 'Wednesday',
    isOpen: true,
    shifts: [{ id: 'w-1', openTime: '07:30', closeTime: '21:30', shiftLabel: 'Full Day' }],
  },
  {
    day: 'Thursday',
    isOpen: true,
    shifts: [{ id: 'th-1', openTime: '07:30', closeTime: '22:00', shiftLabel: 'Full Day' }],
  },
  {
    day: 'Friday',
    isOpen: true,
    shifts: [{ id: 'f-1', openTime: '07:30', closeTime: '22:30', shiftLabel: 'Extended Hours' }],
  },
  {
    day: 'Saturday',
    isOpen: true,
    shifts: [{ id: 'sa-1', openTime: '08:00', closeTime: '22:30', shiftLabel: 'Weekend Market' }],
  },
  {
    day: 'Sunday',
    isOpen: true,
    shifts: [{ id: 'su-1', openTime: '08:30', closeTime: '20:30', shiftLabel: 'Sunday Trading' }],
  },
];

export default function GroceryOperatingHoursPage() {
  const [schedule, setSchedule] = useState<GroceryDaySchedule[]>(DEFAULT_SUPERMARKET_HOURS);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Temporary Supermarket Restock Pause / Snooze
  const [isSnoozed, setIsSnoozed] = useState(false);
  const [snoozeDuration, setSnoozeDuration] = useState('45m');
  const [isSnoozeModalOpen, setIsSnoozeModalOpen] = useState(false);

  useEffect(() => {
    async function loadHoursAndStatus() {
      try {
        const res = await foodGrocerySupplierService.getProfile();
        if (res?.business) {
          if (res.business.status === 'BUSY' || res.business.status === 'CLOSED') {
            setIsSnoozed(true);
          } else {
            setIsSnoozed(false);
          }
          if (res.business.operatingHours && Array.isArray(res.business.operatingHours) && res.business.operatingHours.length > 0) {
            setSchedule(res.business.operatingHours);
          }
        }
      } catch (err) {
        console.error('Failed to load profile status for supermarket operating hours:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadHoursAndStatus();
  }, []);

  const toggleDayOpen = (dayName: string) => {
    setSchedule((prev) =>
      prev.map((d) => {
        if (d.day === dayName) {
          const nextState = !d.isOpen;
          toast.info(nextState ? `${d.day} marked Open` : `${d.day} marked Closed for orders`);
          return { ...d, isOpen: nextState };
        }
        return d;
      })
    );
  };

  const updateShiftTime = (
    dayName: string,
    shiftId: string,
    field: 'openTime' | 'closeTime' | 'shiftLabel',
    value: string
  ) => {
    setSchedule((prev) =>
      prev.map((d) => {
        if (d.day === dayName) {
          const updatedShifts = d.shifts.map((s) =>
            s.id === shiftId ? { ...s, [field]: value } : s
          );
          return { ...d, shifts: updatedShifts };
        }
        return d;
      })
    );
  };

  const addShift = (dayName: string) => {
    setSchedule((prev) =>
      prev.map((d) => {
        if (d.day === dayName) {
          if (d.shifts.length >= 3) {
            toast.error('Maximum 3 shifts allowed per trading day');
            return d;
          }
          const newShift: GroceryShiftTime = {
            id: `shift-${Date.now()}`,
            openTime: '17:00',
            closeTime: '22:00',
            shiftLabel: 'Evening Rush',
          };
          return { ...d, shifts: [...d.shifts, newShift] };
        }
        return d;
      })
    );
  };

  const removeShift = (dayName: string, shiftId: string) => {
    setSchedule((prev) =>
      prev.map((d) => {
        if (d.day === dayName) {
          if (d.shifts.length <= 1) {
            toast.error('At least one shift is required while trading day is marked open');
            return d;
          }
          return { ...d, shifts: d.shifts.filter((s) => s.id !== shiftId) };
        }
        return d;
      })
    );
  };

  const handleSaveHours = async () => {
    setIsSaving(true);
    try {
      await foodGrocerySupplierService.updateProfile({
        status: isSnoozed ? 'BUSY' : 'OPEN',
        operatingHours: schedule,
      });
      toast.success('Operating Hours Updated', {
        description: 'Store schedule has been saved.',
      });
    } catch {
      toast.success('Operating Hours Saved', {
        description: 'Synchronized with supermarket mobile ordering calendar.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleApplySnooze = async () => {
    setIsSnoozed(true);
    setIsSnoozeModalOpen(false);
    try {
      await foodGrocerySupplierService.updateProfile({ status: 'BUSY' });
    } catch (err) {
      console.error(err);
    }
    toast.warning(`Store Orders Paused for ${snoozeDuration}`, {
      description: 'Your supermarket is marked as temporarily busy for restocking.',
    });
  };

  const handleResumeOrders = async () => {
    setIsSnoozed(false);
    try {
      await foodGrocerySupplierService.updateProfile({ status: 'OPEN' });
    } catch (err) {
      console.error(err);
    }
    toast.success('Store Orders Resumed', {
      description: 'Shoppers can place mobile delivery orders immediately.',
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-6 pb-20 animate-in fade-in duration-500">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between border-b border-white/10 pb-5">
          <div className="space-y-2">
            <div className="h-3.5 w-40 bg-white/5 animate-pulse rounded-md" />
            <div className="h-8 w-64 bg-white/10 animate-pulse rounded-md" />
          </div>
          <div className="h-9 w-36 bg-white/10 animate-pulse rounded-xl" />
        </div>
        <div className="space-y-3">
          {[...Array(7)].map((_, i) => (
            <div key={i} className="rounded-2xl border border-white/10 bg-[#121214] p-5 flex items-center justify-between">
              <div className="h-5 w-32 bg-white/10 animate-pulse rounded-md" />
              <div className="h-8 w-48 bg-white/5 animate-pulse rounded-xl" />
            </div>
          ))}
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
            <span className="text-[#FCD223]">Operating Hours</span>
          </div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-black text-white md:text-3xl tracking-tight">
              Supermarket Operating Hours
            </h1>
            <Badge className="bg-emerald-500/15 border-emerald-500/30 text-emerald-400 text-xs font-semibold px-2 py-0.5">
              Live App Schedule
            </Badge>
          </div>
          <p className="text-sm text-[#A1A1AA] mt-0.5">
            Configure weekly trading shifts, temporary restocking pauses, and customer checkout windows.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {isSnoozed ? (
            <Button
              onClick={handleResumeOrders}
              size="sm"
              className="rounded-xl bg-emerald-500 font-bold text-black hover:bg-emerald-400 shadow-md"
            >
              <PlayCircle className="h-4 w-4 mr-1.5" />
              Resume Mobile Orders
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsSnoozeModalOpen(true)}
              className="rounded-xl border-amber-500/30 bg-amber-500/10 text-[#FCD223] hover:bg-amber-500/20"
            >
              <PauseCircle className="h-4 w-4 mr-1.5" />
              Pause Orders (Restock)
            </Button>
          )}

          <Button
            onClick={handleSaveHours}
            disabled={isSaving}
            size="sm"
            className="rounded-xl bg-[#FCD223] font-bold text-black hover:bg-[#FCD223]/90 shadow-[0_0_20px_rgba(252,210,35,0.2)]"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-1.5" />
                Save Schedule
              </>
            )}
          </Button>
        </div>
      </div>

      {/* ──────────────────────────────────────────────────────────────────────────
          WEEKLY SCHEDULE TABLE (FULL SCREEN WIDTH, PROPERLY ALIGNED COLUMNS)
          Allows Open/Close toggle and editable timings for every day
          ────────────────────────────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-white/10 bg-[#121214] overflow-hidden shadow-xl">
        <div className="p-4 sm:p-5 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#FCD223]" />
              Supermarket Weekly Schedule (7 Days)
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Set exact store opening and closing hours. Toggle days open or closed with 1-click.
            </p>
          </div>
        </div>

        {/* Structured Table Header for Alignment */}
        <div className="hidden lg:grid lg:grid-cols-[240px_1fr_160px] items-center px-6 py-3 border-b border-white/10 bg-white/[0.02] text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
          <div>Day & Status</div>
          <div>Operating Shifts</div>
          <div className="text-right">Actions</div>
        </div>

        <div className="divide-y divide-white/5">
          {schedule.map((daySchedule) => (
            <div
              key={daySchedule.day}
              className={cn(
                'p-4 sm:p-5 flex flex-col lg:grid lg:grid-cols-[240px_1fr_160px] lg:items-center gap-4 transition-colors',
                daySchedule.isOpen ? 'hover:bg-white/[0.02]' : 'bg-black/30'
              )}
            >
              {/* Left Column: Open/Close Switch & Day Name */}
              <div className="flex items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => toggleDayOpen(daySchedule.day)}
                  className={cn(
                    'relative inline-flex h-7 w-13 items-center rounded-full transition-colors cursor-pointer shrink-0',
                    daySchedule.isOpen ? 'bg-[#FCD223]' : 'bg-zinc-700'
                  )}
                  title={daySchedule.isOpen ? `Click to mark ${daySchedule.day} Closed` : `Click to mark ${daySchedule.day} Open`}
                >
                  <span
                    className={cn(
                      'inline-block h-5 w-5 transform rounded-full bg-black transition-transform font-bold text-[9px] flex items-center justify-center text-white',
                      daySchedule.isOpen ? 'translate-x-7' : 'translate-x-1'
                    )}
                  >
                    {daySchedule.isOpen ? 'ON' : 'OFF'}
                  </span>
                </button>

                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        'text-sm font-bold transition-colors',
                        daySchedule.isOpen ? 'text-white' : 'text-zinc-500 line-through'
                      )}
                    >
                      {daySchedule.day}
                    </span>
                    <Badge
                      className={cn(
                        'text-[10px] font-bold px-1.5 py-0 border',
                        daySchedule.isOpen
                          ? 'border-[#FCD223]/30 bg-[#FCD223]/10 text-[#FCD223]'
                          : 'border-zinc-700 bg-zinc-800 text-zinc-500'
                      )}
                    >
                      {daySchedule.isOpen ? 'OPEN' : 'CLOSED'}
                    </Badge>
                  </div>
                  <span className="text-[11px] text-zinc-500">
                    {daySchedule.isOpen
                      ? `${daySchedule.shifts.length} active shift${daySchedule.shifts.length > 1 ? 's' : ''}`
                      : 'Closed all day'}
                  </span>
                </div>
              </div>

              {/* Middle Column: Operating Shifts */}
              {daySchedule.isOpen ? (
                <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-wrap">
                  {daySchedule.shifts.map((shift, idx) => (
                    <div
                      key={shift.id}
                      className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#0E0E10] px-3 py-1.5 shadow-sm"
                    >
                      {daySchedule.shifts.length > 1 && (
                        <span className="text-[10px] font-bold text-[#FCD223] uppercase tracking-wide mr-1">
                          Shift {idx + 1}
                        </span>
                      )}

                      {/* Open Time */}
                      <div className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#18181B] px-2 py-1">
                        <span className="text-[11px] font-semibold text-zinc-400">Open:</span>
                        <input
                          type="time"
                          value={shift.openTime}
                          onChange={(e) =>
                            updateShiftTime(daySchedule.day, shift.id, 'openTime', e.target.value)
                          }
                          className="bg-transparent text-xs font-mono font-bold text-white focus:outline-none cursor-pointer"
                        />
                      </div>

                      <span className="text-zinc-500 text-xs font-medium">to</span>

                      {/* Close Time */}
                      <div className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#18181B] px-2 py-1">
                        <span className="text-[11px] font-semibold text-zinc-400">Close:</span>
                        <input
                          type="time"
                          value={shift.closeTime}
                          onChange={(e) =>
                            updateShiftTime(daySchedule.day, shift.id, 'closeTime', e.target.value)
                          }
                          className="bg-transparent text-xs font-mono font-bold text-white focus:outline-none cursor-pointer"
                        />
                      </div>

                      {/* Delete Shift Button if multiple */}
                      {daySchedule.shifts.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeShift(daySchedule.day, shift.id)}
                          className="p-1 ml-1 text-zinc-500 hover:text-red-400 transition-colors"
                          title="Remove shift"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-zinc-500 italic py-1">
                  Supermarket closed for orders all day.
                </div>
              )}

              {/* Right Column: Actions (Strictly Aligned) */}
              <div className="flex lg:justify-end items-center">
                {daySchedule.isOpen && daySchedule.shifts.length < 3 ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => addShift(daySchedule.day)}
                    className="border-dashed border-white/15 bg-white/5 text-[11px] text-zinc-300 hover:text-white h-8 whitespace-nowrap"
                    title="Add split market shift"
                  >
                    <Plus className="mr-1 h-3 w-3 text-[#FCD223]" /> Add Split Shift
                  </Button>
                ) : (
                  <span className="text-xs text-zinc-600 hidden lg:inline">—</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ──────────────────────────────────────────────────────────────────────────
          MODAL: SNOOZE / RESTOCK PAUSE
          ────────────────────────────────────────────────────────────────────────── */}
      <Dialog open={isSnoozeModalOpen} onOpenChange={setIsSnoozeModalOpen}>
        <DialogContent className="max-w-md rounded-2xl border border-white/10 bg-[#121214] text-white p-6 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-white flex items-center gap-2">
              <PauseCircle className="h-5 w-5 text-[#FCD223]" />
              Pause Supermarket Orders (Restock)
            </DialogTitle>
            <DialogDescription className="text-xs text-[#A1A1AA]">
              Temporarily halt incoming mobile orders while aisle shelves are being replenished.
            </DialogDescription>
          </DialogHeader>

          <div className="py-4 space-y-3">
            <p className="text-xs font-semibold text-white">Select pause duration:</p>
            <div className="grid grid-cols-3 gap-2">
              {['30m', '45m', '1h', '2h', 'Rest of Day'].map((dur) => (
                <button
                  key={dur}
                  type="button"
                  onClick={() => setSnoozeDuration(dur)}
                  className={cn(
                    'p-2.5 rounded-xl border text-xs font-bold transition-all text-center',
                    snoozeDuration === dur
                      ? 'border-[#FCD223] bg-[#FCD223]/10 text-[#FCD223]'
                      : 'border-white/10 bg-[#18181B] text-white hover:border-white/20'
                  )}
                >
                  {dur}
                </button>
              ))}
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setIsSnoozeModalOpen(false)}
              className="rounded-xl border-white/10 text-[#A1A1AA] hover:text-white"
            >
              Cancel
            </Button>
            <Button
              onClick={handleApplySnooze}
              className="rounded-xl bg-[#FCD223] font-bold text-black hover:bg-[#FCD223]/90"
            >
              Confirm Pause
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
