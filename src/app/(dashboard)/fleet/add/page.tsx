'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Camera, Upload, ChevronDown } from 'lucide-react';
import { toast } from 'sonner';
import { fleetService } from '@/services/fleet/fleet.service';
import { documentService } from '@/services/documents/document.service';
import { DateInput } from '@/components/ui/date-input';
import { capitalizeWords } from '@/lib/utils';

const vehicleTypes = ['GO', 'STANDARD', 'COMFORT', 'GREEN', 'PRIME', 'PREMIUM_XL', 'VAN', 'CHAUFFEUR'];
const fuelTypes = ['PETROL', 'DIESEL', 'ELECTRIC', 'HYBRID', 'LPG'];

interface PhotoSlot {
  label: string;
  file: File | null;
  preview: string | null;
}

interface DocSlot {
  label: string;
  file: File | null;
  fileName: string | null;
}

export default function AddVehiclePage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form state
  const [form, setForm] = useState({
    plateNumber: '',
    make: '',
    model: '',
    year: '',
    color: '',
    type: '',
    fuelType: '',
    seats: '',
    insurancePolicy: '',
    insuranceExpiry: '',
    vrtExpiry: '',
    taxRate: '',
    currentMileage: '',
    complianceDocType: '' as '' | 'OPERATOR_LICENSE' | 'PUBLIC_LIABILITY_INSURANCE',
    operatorLicenceCategory: '',
    operatorLicenceNumber: '',
    operatorLicenceIssueDate: '',
    operatorLicenceExpiryDate: '',
    publicLiabilityPolicyNumber: '',
    publicLiabilityProvider: '',
    publicLiabilityIssueDate: '',
    publicLiabilityExpiryDate: '',
    publicLiabilityCoverageType: '',
  });
  const [complianceFile, setComplianceFile] = useState<{ file: File | null; fileName: string | null }>({
    file: null,
    fileName: null,
  });
  const complianceFileRef = useRef<HTMLInputElement | null>(null);

  // Photo uploads
  const [photos, setPhotos] = useState<PhotoSlot[]>([
    { label: 'Front photograph', file: null, preview: null },
    { label: 'Rear photograph', file: null, preview: null },
    { label: 'Left-side photograph', file: null, preview: null },
    { label: 'Right-side photograph', file: null, preview: null },
    { label: 'Interior photograph', file: null, preview: null },
  ]);

  // Document uploads
  const [docs, setDocs] = useState<DocSlot[]>([
    { label: 'Vehicle Registration', file: null, fileName: null },
    { label: 'Insurance Certificate', file: null, fileName: null },
    { label: 'VRT Certificate', file: null, fileName: null },
  ]);

  const photoRefs = useRef<(HTMLInputElement | null)[]>([]);
  const docRefs = useRef<(HTMLInputElement | null)[]>([]);

  const updateForm = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handlePhotoChange = (index: number, file: File | null) => {
    if (!file) return;

    const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    const fileName = file.name.toLowerCase();
    const hasAllowedExt = fileName.endsWith('.jpg') || fileName.endsWith('.jpeg') || fileName.endsWith('.png');

    if (!allowedMimeTypes.includes(file.type) || !hasAllowedExt) {
      toast.error('Only JPG, JPEG, and PNG images are allowed');
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      toast.error('File must be under 15MB');
      return;
    }
    const updated = [...photos];
    updated[index] = { ...updated[index], file, preview: URL.createObjectURL(file) };
    setPhotos(updated);
  };

  const handleDocChange = (index: number, file: File | null) => {
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      toast.error('File must be under 15MB');
      return;
    }
    const updated = [...docs];
    updated[index] = { ...updated[index], file, fileName: file.name };
    setDocs(updated);
  };

  const handleSubmit = async () => {
    if (
      !form.plateNumber || !form.make || !form.model || !form.year || 
      !form.color || !form.type || !form.fuelType || !form.seats ||
      !form.vrtExpiry || !form.taxRate
    ) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (!/^\d{4}$/.test(form.year)) {
      toast.error('Year must be 4 digits');
      return;
    }

    const hasAllDocs = docs.every((doc) => doc.file !== null);
    if (!hasAllDocs) {
      toast.error('Please upload all required documents (Registration, Insurance, VRT)');
      return;
    }

    const hasAllPhotos = photos.every((photo) => photo.file !== null);
    if (!hasAllPhotos) {
      toast.error('Please upload all 5 required vehicle photos');
      return;
    }

    if (!form.complianceDocType) {
      toast.error('Please select Transport Malta Operator Licence or Public Liability Insurance');
      return;
    }

    if (form.complianceDocType === 'OPERATOR_LICENSE') {
      if (
        !form.operatorLicenceCategory ||
        !form.operatorLicenceNumber.trim() ||
        !form.operatorLicenceIssueDate ||
        !form.operatorLicenceExpiryDate ||
        !complianceFile.file
      ) {
        toast.error('Please fill in all required Operator Licence fields and upload Electronic Licence Copy');
        return;
      }
    } else if (form.complianceDocType === 'PUBLIC_LIABILITY_INSURANCE') {
      if (
        !form.insurancePolicy.trim() ||
        !form.insuranceExpiry ||
        !form.publicLiabilityProvider.trim() ||
        !form.publicLiabilityIssueDate ||
        !form.publicLiabilityCoverageType.trim()
      ) {
        toast.error('Please fill in all required Public Liability Insurance fields');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const vehiclePayload = {
        type: form.type,
        make: form.make,
        model: form.model,
        year: parseInt(form.year),
        color: form.color,
        plateNumber: form.plateNumber,
        fuelType: form.fuelType,
        seats: parseInt(form.seats),
        insurancePolicyNumber: form.insurancePolicy || undefined,
        complianceDocType: form.complianceDocType,
        ...(form.complianceDocType === 'OPERATOR_LICENSE'
          ? {
              operatorLicenceCategory: form.operatorLicenceCategory,
              operatorLicenceNumber: form.operatorLicenceNumber.trim(),
              operatorLicenceIssueDate: form.operatorLicenceIssueDate,
              operatorLicenceExpiryDate: form.operatorLicenceExpiryDate,
            }
          : {
              publicLiabilityPolicyNumber: form.insurancePolicy.trim(),
              publicLiabilityProvider: form.publicLiabilityProvider.trim(),
              publicLiabilityIssueDate: form.publicLiabilityIssueDate,
              publicLiabilityExpiryDate: form.insuranceExpiry,
              publicLiabilityCoverageType: form.publicLiabilityCoverageType.trim(),
            }),
      };

      // Prepare documents
      const docPayloads = docs.map((doc, idx) => {
        let docType: any = 'OTHER';
        let expiresAt: string | undefined = undefined;

        if (idx === 0) {
          docType = 'VEHICLE_REGISTRATION';
        } else if (idx === 1) {
          docType = 'INSURANCE';
          if (form.insuranceExpiry) expiresAt = new Date(form.insuranceExpiry).toISOString();
        } else if (idx === 2) {
          docType = 'ROADWORTHINESS';
          if (form.vrtExpiry) expiresAt = new Date(form.vrtExpiry).toISOString();
        }

        return {
          type: docType,
          label: doc.label,
          file: doc.file!,
          expiresAt,
        };
      });

      // Prepare photos
      const photoPayloads = photos.map((photo, idx) => {
        let photoType: any = 'VEHICLE_PHOTO_SIDE';
        if (idx === 0) photoType = 'VEHICLE_PHOTO_FRONT';
        else if (idx === 1) photoType = 'VEHICLE_PHOTO_BACK';
        else if (idx === 2) photoType = 'VEHICLE_PHOTO_SIDE';
        else if (idx === 3) photoType = 'VEHICLE_PHOTO_RIGHT_SIDE';
        else if (idx === 4) photoType = 'VEHICLE_PHOTO_INTERIOR';

        return {
          type: photoType,
          file: photo.file!,
        };
      });

      // Send EVERYTHING in a single API call to our new Next.js route
      const complianceDocPayload = complianceFile.file
        ? [
            {
              type: form.complianceDocType,
              label:
                form.complianceDocType === 'OPERATOR_LICENSE'
                  ? 'Electronic Licence Copy'
                  : 'Public Liability Insurance Document',
              file: complianceFile.file,
              expiresAt:
                form.complianceDocType === 'OPERATOR_LICENSE'
                  ? new Date(form.operatorLicenceExpiryDate).toISOString()
                  : new Date(form.publicLiabilityExpiryDate).toISOString(),
            },
          ]
        : [];
      await fleetService.createVehicleWithDocuments(vehiclePayload, [
        ...docPayloads,
        ...complianceDocPayload,
        ...photoPayloads,
      ]);

      toast.success('Vehicle submitted for approval');
      router.push('/fleet');
    } catch (err: any) {
      const rawMsg = err?.response?.data?.message || err?.response?.data?.error || err?.message;
      const errMsg = Array.isArray(rawMsg) ? rawMsg.join(', ') : rawMsg || 'Failed to create vehicle';
      toast.error(errMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <button
          onClick={() => router.push('/fleet')}
          className="mb-4 flex items-center gap-2 text-xs text-[#A1A1AA] hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Fleet
        </button>
        <h1 className="text-xl font-bold text-white">Vehicle Details</h1>
      </div>

      {/* Form Card */}
      <div className="rounded-lg border border-[#27272A] bg-[#111111] p-6">
        {/* Section 1: Vehicle Details */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div>
            <label className="mb-1.5 block text-xs text-[#D4D4D8]">License Plate<span className="text-red-500">*</span></label>
            <input
              type="text"
              placeholder="e.g. ABC 123"
              value={form.plateNumber}
              onChange={(e) => updateForm('plateNumber', e.target.value.toUpperCase())}
              className="w-full rounded-lg border border-[#3F3F46] bg-[#0A0A0A] px-3 py-2 text-xs text-white placeholder-[#52525B] focus:border-[#FACC15] focus:outline-none uppercase"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-[#D4D4D8]">Make<span className="text-red-500">*</span></label>
            <input
              type="text"
              placeholder="e.g. TOYOTA"
              value={form.make}
              onChange={(e) => updateForm('make', e.target.value.toUpperCase())}
              className="w-full rounded-lg border border-[#3F3F46] bg-[#0A0A0A] px-3 py-2 text-xs text-white placeholder-[#52525B] focus:border-[#FACC15] focus:outline-none uppercase"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-[#D4D4D8]">Model<span className="text-red-500">*</span></label>
            <input
              type="text"
              placeholder="e.g. COROLLA"
              value={form.model}
              onChange={(e) => updateForm('model', e.target.value.toUpperCase())}
              className="w-full rounded-lg border border-[#3F3F46] bg-[#0A0A0A] px-3 py-2 text-xs text-white placeholder-[#52525B] focus:border-[#FACC15] focus:outline-none uppercase"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-[#D4D4D8]">Year<span className="text-red-500">*</span></label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              placeholder="Enter Year"
              value={form.year}
              onChange={(e) => updateForm('year', e.target.value.replace(/\D/g, '').slice(0, 4))}
              className="w-full rounded-lg border border-[#3F3F46] bg-[#0A0A0A] px-3 py-2 text-xs text-white placeholder-[#52525B] focus:border-[#FACC15] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-[#D4D4D8]">Color<span className="text-red-500">*</span></label>
            <input
              type="text"
              maxLength={25}
              placeholder="Enter Color"
              value={form.color}
              onChange={(e) => updateForm('color', capitalizeWords(e.target.value).slice(0, 25))}
              className="w-full rounded-lg border border-[#3F3F46] bg-[#0A0A0A] px-3 py-2 text-xs text-white placeholder-[#52525B] focus:border-[#FACC15] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-[#D4D4D8]">Type<span className="text-red-500">*</span></label>
            <div className="relative">
              <select
                value={form.type}
                onChange={(e) => updateForm('type', e.target.value)}
                className="w-full rounded-lg border border-[#3F3F46] bg-[#0A0A0A] px-3 py-2 pr-9 text-xs text-white focus:border-[#FACC15] focus:outline-none appearance-none cursor-pointer"
              >
                <option value="" className="bg-[#18181B] text-[#71717A]">Select...</option>
                {vehicleTypes.map((t) => (
                  <option key={t} value={t} className="bg-[#18181B] text-white">{t}</option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#71717A]" />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-[#D4D4D8]">Fuel Type<span className="text-red-500">*</span></label>
            <div className="relative">
              <select
                value={form.fuelType}
                onChange={(e) => updateForm('fuelType', e.target.value)}
                className="w-full rounded-lg border border-[#3F3F46] bg-[#0A0A0A] px-3 py-2 pr-9 text-xs text-white focus:border-[#FACC15] focus:outline-none appearance-none cursor-pointer"
              >
                <option value="" className="bg-[#18181B] text-[#71717A]">Select...</option>
                {fuelTypes.map((t) => (
                  <option key={t} value={t} className="bg-[#18181B] text-white">{t}</option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#71717A]" />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-[#D4D4D8]">Seats<span className="text-red-500">*</span></label>
            <input
              type="number"
              placeholder="Enter Seats"
              value={form.seats}
              onChange={(e) => updateForm('seats', e.target.value)}
              className="w-full rounded-lg border border-[#3F3F46] bg-[#0A0A0A] px-3 py-2 text-xs text-white placeholder-[#52525B] focus:border-[#FACC15] focus:outline-none"
            />
          </div>
        </div>

        {/* Section 2: Registration & Insurance */}
        <div className="border-t border-[#27272A] pt-6 mb-6 space-y-4">
          <h2 className="text-base font-semibold text-white">Registration & Insurance</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-xs text-[#D4D4D8]">VRT Expiry<span className="text-red-500">*</span></label>
              <DateInput
                value={form.vrtExpiry}
                onChange={(val) => updateForm('vrtExpiry', val)}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-[#D4D4D8]">Tax Rate<span className="text-red-500">*</span></label>
              <input
                type="text"
                placeholder="Enter Tax Rate"
                value={form.taxRate}
                onChange={(e) => updateForm('taxRate', e.target.value)}
                className="w-full rounded-lg border border-[#3F3F46] bg-[#0A0A0A] px-3 py-2 text-xs text-white placeholder-[#52525B] focus:border-[#FACC15] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs text-[#D4D4D8]">
              Select Document Type<span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <select
                value={form.complianceDocType}
                onChange={(e) => {
                  updateForm('complianceDocType', e.target.value);
                  setComplianceFile({ file: null, fileName: null });
                }}
                className="w-full rounded-lg border border-[#3F3F46] bg-[#0A0A0A] px-3 py-2 pr-9 text-xs text-white focus:border-[#FACC15] focus:outline-none appearance-none cursor-pointer"
              >
                <option value="" className="bg-[#18181B] text-[#71717A]">Select...</option>
                <option value="OPERATOR_LICENSE" className="bg-[#18181B] text-white">Transport Malta LPTV1/LPTV2 Operator Licence</option>
                <option value="PUBLIC_LIABILITY_INSURANCE" className="bg-[#18181B] text-white">Public Liability Insurance</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#71717A]" />
            </div>
          </div>

          {form.complianceDocType === 'OPERATOR_LICENSE' && (
            <div className="grid grid-cols-2 gap-4 rounded-xl border border-[#27272A] bg-[#0F0F10] p-4">
              <div>
                <label className="mb-1.5 block text-xs text-[#D4D4D8]">
                  Licence Category: LPTV1/LPTV2<span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <select
                    value={form.operatorLicenceCategory}
                    onChange={(e) => updateForm('operatorLicenceCategory', e.target.value)}
                    className="w-full rounded-lg border border-[#3F3F46] bg-[#0A0A0A] px-3 py-2 pr-9 text-xs text-white focus:border-[#FACC15] focus:outline-none appearance-none cursor-pointer"
                  >
                    <option value="" className="bg-[#18181B] text-[#71717A]">Select...</option>
                    <option value="LPTV1" className="bg-[#18181B] text-white">LPTV1</option>
                    <option value="LPTV2" className="bg-[#18181B] text-white">LPTV2</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#71717A]" />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs text-[#D4D4D8]">
                  Operator Licence Number<span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  maxLength={25}
                  placeholder="Enter Operator Licence Number"
                  value={form.operatorLicenceNumber}
                  onChange={(e) =>
                    updateForm(
                      'operatorLicenceNumber',
                      e.target.value.replace(/[^a-zA-Z0-9\-\/]/g, '').toUpperCase().slice(0, 25)
                    )
                  }
                  className="w-full rounded-lg border border-[#3F3F46] bg-[#0A0A0A] px-3 py-2 text-xs text-white placeholder-[#52525B] placeholder:normal-case uppercase focus:border-[#FACC15] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs text-[#D4D4D8]">
                  Issue Date<span className="text-red-500">*</span>
                </label>
                <DateInput
                  value={form.operatorLicenceIssueDate}
                  onChange={(val) => updateForm('operatorLicenceIssueDate', val)}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs text-[#D4D4D8]">
                  Expiry Date<span className="text-red-500">*</span>
                </label>
                <DateInput
                  value={form.operatorLicenceExpiryDate}
                  onChange={(val) => updateForm('operatorLicenceExpiryDate', val)}
                />
              </div>
              <div className="col-span-2">
                <label className="mb-1.5 block text-xs text-[#D4D4D8]">
                  Electronic Licence Copy<span className="text-red-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => complianceFileRef.current?.click()}
                  className="flex w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-[#3F3F46] bg-[#111111] p-4 transition-colors hover:border-[#FACC15]"
                >
                  <Upload className="h-5 w-5 text-[#52525B]" />
                  <span className="text-xs font-medium text-[#D4D4D8]">
                    {complianceFile.fileName || 'Upload Electronic Licence Copy'}
                  </span>
                  <span className="text-[10px] text-[#52525B]">PDF, JPG, PNG — max 15MB</span>
                  <input
                    ref={complianceFileRef}
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0] ?? null;
                      if (!file) return;
                      if (file.size > 15 * 1024 * 1024) {
                        toast.error('File must be under 15MB');
                        return;
                      }
                      setComplianceFile({ file, fileName: file.name });
                    }}
                  />
                </button>
              </div>
            </div>
          )}

          {form.complianceDocType === 'PUBLIC_LIABILITY_INSURANCE' && (
            <div className="grid grid-cols-2 gap-4 rounded-xl border border-[#27272A] bg-[#0F0F10] p-4">
              <div>
                <label className="mb-1.5 block text-xs text-[#D4D4D8]">
                  Insurance Policy #<span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="Enter Policy #"
                  value={form.insurancePolicy}
                  onChange={(e) => updateForm('insurancePolicy', e.target.value)}
                  className="w-full rounded-lg border border-[#3F3F46] bg-[#0A0A0A] px-3 py-2 text-xs text-white placeholder-[#52525B] focus:border-[#FACC15] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs text-[#D4D4D8]">
                  Insurance Provider<span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="Enter Insurance Provider"
                  value={form.publicLiabilityProvider}
                  onChange={(e) => updateForm('publicLiabilityProvider', e.target.value)}
                  className="w-full rounded-lg border border-[#3F3F46] bg-[#0A0A0A] px-3 py-2 text-xs text-white placeholder-[#52525B] focus:border-[#FACC15] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs text-[#D4D4D8]">
                  Issue Date<span className="text-red-500">*</span>
                </label>
                <DateInput
                  value={form.publicLiabilityIssueDate}
                  onChange={(val) => updateForm('publicLiabilityIssueDate', val)}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs text-[#D4D4D8]">
                  Insurance Expiry<span className="text-red-500">*</span>
                </label>
                <DateInput
                  value={form.insuranceExpiry}
                  onChange={(val) => updateForm('insuranceExpiry', val)}
                />
              </div>
              <div className="col-span-2">
                <label className="mb-1.5 block text-xs text-[#D4D4D8]">
                  Coverage Type<span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Public Liability / Passenger Liability"
                  value={form.publicLiabilityCoverageType}
                  onChange={(e) => updateForm('publicLiabilityCoverageType', e.target.value)}
                  className="w-full rounded-lg border border-[#3F3F46] bg-[#0A0A0A] px-3 py-2 text-xs text-white placeholder-[#52525B] focus:border-[#FACC15] focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>

        {/* Section 3: Current Mileage */}
        <div className="border-t border-[#27272A] pt-6 mb-6">
          <h2 className="mb-4 text-base font-semibold text-white">Current Mileage</h2>
          <input
            type="text"
            placeholder="Enter Current Mileage"
            value={form.currentMileage}
            onChange={(e) => updateForm('currentMileage', e.target.value)}
            className="w-full rounded-lg border border-[#3F3F46] bg-[#0A0A0A] px-3 py-2 text-xs text-white placeholder-[#52525B] focus:border-[#FACC15] focus:outline-none"
          />
        </div>

        {/* Section 4: Vehicle Photos */}
        <div className="border-t border-[#27272A] pt-6 mb-6">
          <h2 className="mb-4 text-base font-semibold text-white">Vehicle Photos<span className="text-red-500">*</span></h2>
          <div className="grid grid-cols-2 gap-4">
            {photos.map((photo, i) => (
              <button
                key={photo.label}
                type="button"
                onClick={() => photoRefs.current[i]?.click()}
                className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-[#3F3F46] bg-[#111111] p-6 transition-colors hover:border-[#FACC15] min-h-[150px]"
              >
                {photo.preview ? (
                  <img src={photo.preview} alt={photo.label} className="h-20 w-full object-contain rounded" />
                ) : (
                  <Camera className="h-8 w-8 text-[#52525B]" />
                )}
                <span className="text-xs font-medium text-[#D4D4D8]">{photo.label}</span>
                <span className="text-[10px] text-[#52525B]">JPG, JPEG, PNG — max 15MB</span>
                <input
                  ref={(el) => { photoRefs.current[i] = el; }}
                  type="file"
                  accept=".jpg, .jpeg, .png, image/jpeg, image/png"
                  className="hidden"
                  onChange={(e) => handlePhotoChange(i, e.target.files?.[0] ?? null)}
                />
              </button>
            ))}
          </div>
        </div>

        {/* Section 5: Document Uploads */}
        <div className="border-t border-[#27272A] pt-6 mb-6">
          <h2 className="mb-4 text-base font-semibold text-white">Document Uploads<span className="text-red-500">*</span></h2>
          <div className="grid grid-cols-3 gap-4">
            {docs.map((doc, i) => (
              <button
                key={doc.label}
                type="button"
                onClick={() => docRefs.current[i]?.click()}
                className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-[#3F3F46] bg-[#111111] p-4 transition-colors hover:border-[#FACC15] min-h-[100px]"
              >
                <Upload className="h-6 w-6 text-[#52525B]" />
                <span className="text-xs font-medium text-[#D4D4D8]">
                  {doc.fileName || doc.label}
                </span>
                <span className="text-[10px] text-[#52525B]">PDF, JPG, PNG — max 15MB</span>
                <input
                  ref={(el) => { docRefs.current[i] = el; }}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  className="hidden"
                  onChange={(e) => handleDocChange(i, e.target.files?.[0] ?? null)}
                />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Buttons */}
      <div className="mt-6 flex items-center justify-end gap-3">
        <button
          onClick={() => router.push('/fleet')}
          className="rounded-full border border-[#3F3F46] bg-[#27272A] px-5 py-2 text-xs text-white hover:bg-[#3F3F46] transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={handleSubmit}
          disabled={isSubmitting}
          className="rounded-full bg-[#FACC15] px-5 py-2 text-xs font-semibold text-black hover:bg-[#EAB308] transition-colors disabled:opacity-50"
        >
          {isSubmitting ? 'Submitting...' : 'Submit for Approval'}
        </button>
      </div>
    </div>
  );
}
