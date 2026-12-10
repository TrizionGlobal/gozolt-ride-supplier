'use client';

import { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { toast } from 'sonner';
import { fleetService } from '@/services/fleet/fleet.service';
import { DateInput } from '@/components/ui/date-input';
import { capitalizeWords } from '@/lib/utils';
import { VehicleStatus, type FleetVehicleDetail, type UpdateVehiclePayload } from '@/types';

const vehicleTypes = ['GO', 'STANDARD', 'COMFORT', 'GREEN', 'PRIME', 'PREMIUM_XL', 'VAN', 'CHAUFFEUR'];
const fuelTypes = ['PETROL', 'DIESEL', 'ELECTRIC', 'HYBRID', 'LPG'];

const statusStyles: Record<VehicleStatus, { label: string; bg: string; text: string }> = {
  [VehicleStatus.ACTIVE]: { label: 'Active', bg: 'bg-[#10B981]/15', text: 'text-[#10B981]' },
  [VehicleStatus.PENDING_APPROVAL]: { label: 'Pending', bg: 'bg-[#F59E0B]/15', text: 'text-[#F59E0B]' },
  [VehicleStatus.MAINTENANCE]: { label: 'Maintenance', bg: 'bg-[#3B82F6]/15', text: 'text-[#3B82F6]' },
  [VehicleStatus.SUSPENDED]: { label: 'Suspended', bg: 'bg-[#EF4444]/15', text: 'text-[#EF4444]' },
  [VehicleStatus.DECOMMISSIONED]: { label: 'Decommissioned', bg: 'bg-[#71717A]/15', text: 'text-[#71717A]' },
};

interface DetailsTabProps {
  vehicle: FleetVehicleDetail;
  isEditing?: boolean;
  onCancelEdit?: () => void;
  onUpdated?: (updated: FleetVehicleDetail) => void;
}

export function DetailsTab({
  vehicle,
  isEditing = false,
  onCancelEdit,
  onUpdated,
}: DetailsTabProps) {
  const style = statusStyles[vehicle.status] || statusStyles[VehicleStatus.ACTIVE];
  const [isSaving, setIsSaving] = useState(false);

  const [form, setForm] = useState({
    plateNumber: vehicle.plateNumber || '',
    make: vehicle.make || '',
    model: vehicle.model || '',
    year: vehicle.year ? String(vehicle.year) : '',
    color: vehicle.color || '',
    type: vehicle.type || '',
    fuelType: vehicle.fuelType || '',
    seats: vehicle.seats ? String(vehicle.seats) : '',
    complianceDocType: (vehicle.complianceDocType || '') as '' | 'OPERATOR_LICENSE' | 'PUBLIC_LIABILITY_INSURANCE',
    operatorLicenceCategory: vehicle.operatorLicenceCategory || '',
    operatorLicenceNumber: vehicle.operatorLicenceNumber || '',
    operatorLicenceIssueDate: vehicle.operatorLicenceIssueDate || '',
    operatorLicenceExpiryDate: vehicle.operatorLicenceExpiryDate || '',
    publicLiabilityPolicyNumber: vehicle.publicLiabilityPolicyNumber || '',
    publicLiabilityProvider: vehicle.publicLiabilityProvider || '',
    publicLiabilityIssueDate: vehicle.publicLiabilityIssueDate || '',
    publicLiabilityExpiryDate: vehicle.publicLiabilityExpiryDate || '',
    publicLiabilityCoverageType: vehicle.publicLiabilityCoverageType || '',
  });

  useEffect(() => {
    setForm({
      plateNumber: vehicle.plateNumber || '',
      make: vehicle.make || '',
      model: vehicle.model || '',
      year: vehicle.year ? String(vehicle.year) : '',
      color: vehicle.color || '',
      type: vehicle.type || '',
      fuelType: vehicle.fuelType || '',
      seats: vehicle.seats ? String(vehicle.seats) : '',
      complianceDocType: (vehicle.complianceDocType || '') as '' | 'OPERATOR_LICENSE' | 'PUBLIC_LIABILITY_INSURANCE',
      operatorLicenceCategory: vehicle.operatorLicenceCategory || '',
      operatorLicenceNumber: vehicle.operatorLicenceNumber || '',
      operatorLicenceIssueDate: vehicle.operatorLicenceIssueDate || '',
      operatorLicenceExpiryDate: vehicle.operatorLicenceExpiryDate || '',
      publicLiabilityPolicyNumber: vehicle.publicLiabilityPolicyNumber || '',
      publicLiabilityProvider: vehicle.publicLiabilityProvider || '',
      publicLiabilityIssueDate: vehicle.publicLiabilityIssueDate || '',
      publicLiabilityExpiryDate: vehicle.publicLiabilityExpiryDate || '',
      publicLiabilityCoverageType: vehicle.publicLiabilityCoverageType || '',
    });
  }, [vehicle, isEditing]);

  const updateForm = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.plateNumber.trim() || !form.make.trim() || !form.model.trim() || !form.year.trim() || !form.color.trim() || !form.type || !form.fuelType || !form.seats.trim()) {
      toast.error('Please fill in all required vehicle fields');
      return;
    }

    const parsedYear = parseInt(form.year, 10);
    if (form.year.length !== 4 || isNaN(parsedYear) || parsedYear < 1900 || parsedYear > new Date().getFullYear() + 1) {
      toast.error('Please enter a valid 4-digit year');
      return;
    }

    const parsedSeats = parseInt(form.seats, 10);
    if (isNaN(parsedSeats) || parsedSeats < 1) {
      toast.error('Seats must be at least 1');
      return;
    }

    if (form.complianceDocType === 'OPERATOR_LICENSE') {
      if (!form.operatorLicenceCategory || !form.operatorLicenceNumber.trim() || !form.operatorLicenceIssueDate || !form.operatorLicenceExpiryDate) {
        toast.error('Please fill in all required Operator Licence fields');
        return;
      }
    } else if (form.complianceDocType === 'PUBLIC_LIABILITY_INSURANCE') {
      if (!form.publicLiabilityPolicyNumber.trim() || !form.publicLiabilityProvider.trim() || !form.publicLiabilityIssueDate || !form.publicLiabilityExpiryDate || !form.publicLiabilityCoverageType.trim()) {
        toast.error('Please fill in all required Public Liability Insurance fields');
        return;
      }
    }

    const payload: UpdateVehiclePayload = {
      plateNumber: form.plateNumber.trim().toUpperCase(),
      make: form.make.trim(),
      model: form.model.trim(),
      year: parsedYear,
      color: capitalizeWords(form.color.trim()).slice(0, 25),
      type: form.type,
      fuelType: form.fuelType,
      seats: parsedSeats,
    };

    if (form.complianceDocType === 'OPERATOR_LICENSE') {
      payload.complianceDocType = 'OPERATOR_LICENSE';
      payload.operatorLicenceCategory = form.operatorLicenceCategory;
      payload.operatorLicenceNumber = form.operatorLicenceNumber.trim().toUpperCase();
      payload.operatorLicenceIssueDate = form.operatorLicenceIssueDate;
      payload.operatorLicenceExpiryDate = form.operatorLicenceExpiryDate;
    } else if (form.complianceDocType === 'PUBLIC_LIABILITY_INSURANCE') {
      payload.complianceDocType = 'PUBLIC_LIABILITY_INSURANCE';
      payload.publicLiabilityPolicyNumber = form.publicLiabilityPolicyNumber.trim();
      payload.publicLiabilityProvider = form.publicLiabilityProvider.trim();
      payload.publicLiabilityIssueDate = form.publicLiabilityIssueDate;
      payload.publicLiabilityExpiryDate = form.publicLiabilityExpiryDate;
      payload.publicLiabilityCoverageType = form.publicLiabilityCoverageType.trim();
      payload.insurancePolicyNumber = form.publicLiabilityPolicyNumber.trim();
    }

    setIsSaving(true);
    try {
      const updated = await fleetService.updateVehicle(vehicle.id, payload);
      toast.success('Vehicle details updated');
      onUpdated?.(updated);
    } catch (err: any) {
      const message = err?.response?.data?.message || 'Failed to update vehicle details';
      toast.error(Array.isArray(message) ? message[0] : message);
    } finally {
      setIsSaving(false);
    }
  };

  if (isEditing) {
    return (
      <form onSubmit={handleSave} className="space-y-6 rounded-xl border border-[#27272A] bg-[#0D0D0D] p-6">
        <div className="flex items-center justify-between border-b border-[#27272A] pb-4">
          <h2 className="text-base font-semibold text-white">Edit Vehicle Details</h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs text-[#A1A1AA]">
              License Plate<span className="text-[#EF4444]">*</span>
            </label>
            <input
              type="text"
              value={form.plateNumber}
              onChange={(e) => updateForm('plateNumber', e.target.value.toUpperCase())}
              className="w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 text-sm text-white placeholder-[#52525B] focus:border-[#FFE500] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs text-[#A1A1AA]">
              Make<span className="text-[#EF4444]">*</span>
            </label>
            <input
              type="text"
              value={form.make}
              onChange={(e) => updateForm('make', capitalizeWords(e.target.value))}
              className="w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 text-sm text-white placeholder-[#52525B] focus:border-[#FFE500] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs text-[#A1A1AA]">
              Model<span className="text-[#EF4444]">*</span>
            </label>
            <input
              type="text"
              value={form.model}
              onChange={(e) => updateForm('model', capitalizeWords(e.target.value))}
              className="w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 text-sm text-white placeholder-[#52525B] focus:border-[#FFE500] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs text-[#A1A1AA]">
              Year<span className="text-[#EF4444]">*</span>
            </label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={form.year}
              onChange={(e) => updateForm('year', e.target.value.replace(/\D/g, '').slice(0, 4))}
              className="w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 text-sm text-white placeholder-[#52525B] focus:border-[#FFE500] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs text-[#A1A1AA]">
              Color<span className="text-[#EF4444]">*</span>
            </label>
            <input
              type="text"
              maxLength={25}
              value={form.color}
              onChange={(e) => updateForm('color', capitalizeWords(e.target.value).slice(0, 25))}
              className="w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 text-sm text-white placeholder-[#52525B] focus:border-[#FFE500] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs text-[#A1A1AA]">
              Type<span className="text-[#EF4444]">*</span>
            </label>
            <div className="relative">
              <select
                value={form.type}
                onChange={(e) => updateForm('type', e.target.value)}
                className="w-full appearance-none rounded-lg border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 pr-9 text-sm text-white focus:border-[#FFE500] focus:outline-none"
              >
                <option value="">Select...</option>
                {vehicleTypes.map((t) => (
                  <option key={t} value={t}>
                    {t.replace('_', ' ')}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs text-[#A1A1AA]">
              Fuel Type<span className="text-[#EF4444]">*</span>
            </label>
            <div className="relative">
              <select
                value={form.fuelType}
                onChange={(e) => updateForm('fuelType', e.target.value)}
                className="w-full appearance-none rounded-lg border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 pr-9 text-sm text-white focus:border-[#FFE500] focus:outline-none"
              >
                <option value="">Select...</option>
                {fuelTypes.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs text-[#A1A1AA]">
              Seats<span className="text-[#EF4444]">*</span>
            </label>
            <input
              type="number"
              min={1}
              value={form.seats}
              onChange={(e) => updateForm('seats', e.target.value)}
              className="w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 text-sm text-white placeholder-[#52525B] focus:border-[#FFE500] focus:outline-none"
            />
          </div>
        </div>

        <div className="border-t border-[#27272A] pt-5">
          <h3 className="mb-4 text-sm font-semibold text-white">Operator Licence / Public Liability Insurance</h3>
          <div className="mb-4">
            <label className="mb-1.5 block text-xs text-[#A1A1AA]">Select Document Type</label>
            <div className="relative">
              <select
                value={form.complianceDocType}
                onChange={(e) => updateForm('complianceDocType', e.target.value)}
                className="w-full appearance-none rounded-lg border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 pr-9 text-sm text-white focus:border-[#FFE500] focus:outline-none"
              >
                <option value="">Select...</option>
                <option value="OPERATOR_LICENSE">Transport Malta LPTV1/LPTV2 Operator Licence</option>
                <option value="PUBLIC_LIABILITY_INSURANCE">Public Liability Insurance</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
            </div>
          </div>

          {form.complianceDocType === 'OPERATOR_LICENSE' && (
            <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#27272A] bg-[#09090B]/50 p-4 md:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs text-[#A1A1AA]">
                  Licence Category: LPTV1/LPTV2<span className="text-[#EF4444]">*</span>
                </label>
                <div className="relative">
                  <select
                    value={form.operatorLicenceCategory}
                    onChange={(e) => updateForm('operatorLicenceCategory', e.target.value)}
                    className="w-full appearance-none rounded-lg border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 pr-9 text-sm text-white focus:border-[#FFE500] focus:outline-none"
                  >
                    <option value="">Select...</option>
                    <option value="LPTV1">LPTV1</option>
                    <option value="LPTV2">LPTV2</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs text-[#A1A1AA]">
                  Operator Licence Number<span className="text-[#EF4444]">*</span>
                </label>
                <input
                  type="text"
                  maxLength={25}
                  value={form.operatorLicenceNumber}
                  onChange={(e) =>
                    updateForm(
                      'operatorLicenceNumber',
                      e.target.value.replace(/[^a-zA-Z0-9\-\/]/g, '').toUpperCase().slice(0, 25),
                    )
                  }
                  placeholder="Enter Operator Licence Number"
                  className="w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 text-sm text-white placeholder-[#52525B] focus:border-[#FFE500] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs text-[#A1A1AA]">
                  Issue Date<span className="text-[#EF4444]">*</span>
                </label>
                <DateInput
                  value={form.operatorLicenceIssueDate}
                  onChange={(val) => updateForm('operatorLicenceIssueDate', val)}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs text-[#A1A1AA]">
                  Expiry Date<span className="text-[#EF4444]">*</span>
                </label>
                <DateInput
                  value={form.operatorLicenceExpiryDate}
                  onChange={(val) => updateForm('operatorLicenceExpiryDate', val)}
                />
              </div>
            </div>
          )}

          {form.complianceDocType === 'PUBLIC_LIABILITY_INSURANCE' && (
            <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#27272A] bg-[#09090B]/50 p-4 md:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs text-[#A1A1AA]">
                  Insurance Policy #<span className="text-[#EF4444]">*</span>
                </label>
                <input
                  type="text"
                  value={form.publicLiabilityPolicyNumber}
                  onChange={(e) => updateForm('publicLiabilityPolicyNumber', e.target.value)}
                  placeholder="Enter Policy #"
                  className="w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 text-sm text-white placeholder-[#52525B] focus:border-[#FFE500] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs text-[#A1A1AA]">
                  Insurance Provider<span className="text-[#EF4444]">*</span>
                </label>
                <input
                  type="text"
                  value={form.publicLiabilityProvider}
                  onChange={(e) => updateForm('publicLiabilityProvider', capitalizeWords(e.target.value))}
                  placeholder="Enter Insurance Provider"
                  className="w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 text-sm text-white placeholder-[#52525B] focus:border-[#FFE500] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs text-[#A1A1AA]">
                  Issue Date<span className="text-[#EF4444]">*</span>
                </label>
                <DateInput
                  value={form.publicLiabilityIssueDate}
                  onChange={(val) => updateForm('publicLiabilityIssueDate', val)}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs text-[#A1A1AA]">
                  Insurance Expiry<span className="text-[#EF4444]">*</span>
                </label>
                <DateInput
                  value={form.publicLiabilityExpiryDate}
                  onChange={(val) => updateForm('publicLiabilityExpiryDate', val)}
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-1.5 block text-xs text-[#A1A1AA]">
                  Coverage Type<span className="text-[#EF4444]">*</span>
                </label>
                <input
                  type="text"
                  value={form.publicLiabilityCoverageType}
                  onChange={(e) => updateForm('publicLiabilityCoverageType', capitalizeWords(e.target.value))}
                  placeholder="e.g. Public Liability / Passenger Liability"
                  className="w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 text-sm text-white placeholder-[#52525B] focus:border-[#FFE500] focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-[#27272A] pt-4">
          <button
            type="button"
            onClick={onCancelEdit}
            disabled={isSaving}
            className="rounded-lg border border-[#3F3F46] bg-[#18181B] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#27272A] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="rounded-lg bg-[#FFE500] px-5 py-2 text-sm font-semibold text-black transition-colors hover:bg-[#FFE500]/90 disabled:opacity-50"
          >
            {isSaving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    );
  }

  const details = [
    { label: 'Plate', value: vehicle.plateNumber },
    { label: 'Make', value: vehicle.make },
    { label: 'Model', value: vehicle.model },
    { label: 'Year', value: vehicle.year ? String(vehicle.year) : '—' },
    { label: 'Color', value: vehicle.color || '—' },
    { label: 'Type', value: vehicle.type },
    { label: 'Fuel', value: vehicle.fuelType },
    { label: 'Seats', value: vehicle.seats ? String(vehicle.seats) : '—' },
    { label: 'Status', value: style.label, badge: true },
    { label: 'Driver', value: vehicle.assignedDriverName || 'Not Assigned' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-x-8 gap-y-5 rounded-xl border border-[#27272A] bg-[#0D0D0D] p-6 sm:grid-cols-2 lg:grid-cols-3">
        {details.map((item) => (
          <div key={item.label} className="space-y-1">
            <p className="text-xs text-[#71717A]">{item.label}</p>
            {item.badge ? (
              <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${style.bg} ${style.text}`}>
                {item.value}
              </span>
            ) : (
              <p className="text-sm font-medium text-white">{item.value}</p>
            )}
          </div>
        ))}
      </div>

      {vehicle.complianceDocType === 'OPERATOR_LICENSE' && (
        <div className="rounded-xl border border-[#27272A] bg-[#0D0D0D] p-6">
          <h3 className="mb-4 text-sm font-semibold text-white">Transport Malta LPTV1/LPTV2 Operator Licence</h3>
          <div className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1">
              <p className="text-xs text-[#71717A]">Licence Category</p>
              <p className="text-sm font-medium text-white">{vehicle.operatorLicenceCategory || '—'}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-[#71717A]">Operator Licence Number</p>
              <p className="text-sm font-medium text-white">{vehicle.operatorLicenceNumber || '—'}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-[#71717A]">Issue Date</p>
              <p className="text-sm font-medium text-white">{vehicle.operatorLicenceIssueDate || '—'}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-[#71717A]">Expiry Date</p>
              <p className="text-sm font-medium text-white">{vehicle.operatorLicenceExpiryDate || '—'}</p>
            </div>
          </div>
        </div>
      )}

      {vehicle.complianceDocType === 'PUBLIC_LIABILITY_INSURANCE' && (
        <div className="rounded-xl border border-[#27272A] bg-[#0D0D0D] p-6">
          <h3 className="mb-4 text-sm font-semibold text-white">Public Liability Insurance</h3>
          <div className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1">
              <p className="text-xs text-[#71717A]">Insurance Policy #</p>
              <p className="text-sm font-medium text-white">{vehicle.publicLiabilityPolicyNumber || '—'}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-[#71717A]">Insurance Provider</p>
              <p className="text-sm font-medium text-white">{vehicle.publicLiabilityProvider || '—'}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-[#71717A]">Coverage Type</p>
              <p className="text-sm font-medium text-white">{vehicle.publicLiabilityCoverageType || '—'}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-[#71717A]">Issue Date</p>
              <p className="text-sm font-medium text-white">{vehicle.publicLiabilityIssueDate || '—'}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-[#71717A]">Insurance Expiry</p>
              <p className="text-sm font-medium text-white">{vehicle.publicLiabilityExpiryDate || '—'}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
