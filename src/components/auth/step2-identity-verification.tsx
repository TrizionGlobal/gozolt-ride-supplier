'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck,
  ArrowLeft,
  ChevronRight,
  ExternalLink,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  Globe,
  FileBadge,
} from 'lucide-react';
import { apiClient } from '@/lib/api-client';
import { toast } from 'sonner';

export type VeriffDocType =
  | 'PASSPORT'
  | 'ID_CARD'
  | 'RESIDENCE_PERMIT'
  | 'DRIVERS_LICENSE';

export interface VeriffVerificationData {
  sessionId: string;
  status: string;
  documentCountry: string;
  documentType: VeriffDocType;
  verificationUrl?: string;
  reason?: string | null;
}

const VERIFF_COUNTRIES = [
  { code: 'MT', name: 'Malta' },
  { code: 'IN', name: 'India' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'IT', name: 'Italy' },
  { code: 'DE', name: 'Germany' },
  { code: 'FR', name: 'France' },
  { code: 'ES', name: 'Spain' },
  { code: 'PT', name: 'Portugal' },
  { code: 'NL', name: 'Netherlands' },
  { code: 'BE', name: 'Belgium' },
  { code: 'IE', name: 'Ireland' },
  { code: 'GR', name: 'Greece' },
  { code: 'PL', name: 'Poland' },
  { code: 'AT', name: 'Austria' },
  { code: 'SE', name: 'Sweden' },
  { code: 'US', name: 'United States' },
  { code: 'CA', name: 'Canada' },
  { code: 'AU', name: 'Australia' },
  { code: 'AE', name: 'United Arab Emirates' },
];

const VERIFF_DOCUMENT_TYPES: { value: VeriffDocType; label: string }[] = [
  { value: 'PASSPORT', label: 'Passport' },
  { value: 'ID_CARD', label: 'ID Card' },
  { value: 'RESIDENCE_PERMIT', label: 'Residence Permit' },
  { value: 'DRIVERS_LICENSE', label: "Driver's license" },
];

interface Step2IdentityVerificationProps {
  ownerName?: string;
  email?: string;
  value: VeriffVerificationData | null;
  onChange: (data: VeriffVerificationData | null) => void;
  onNext: () => void;
  onPrevious: () => void;
}

export function Step2IdentityVerification({
  ownerName,
  email,
  value,
  onChange,
  onNext,
  onPrevious,
}: Step2IdentityVerificationProps) {
  const [documentCountry, setDocumentCountry] = useState(value?.documentCountry || '');
  const [documentType, setDocumentType] = useState<VeriffDocType | ''>(value?.documentType || '');
  const [starting, setStarting] = useState(false);
  const [polling, setPolling] = useState(false);

  useEffect(() => {
    if (value?.documentCountry && !documentCountry) {
      setDocumentCountry(value.documentCountry);
    }
    if (value?.documentType && !documentType) {
      setDocumentType(value.documentType);
    }
  }, [value?.documentCountry, value?.documentType, documentCountry, documentType]);

  const isCompleted =
    value?.status === 'approved' || value?.status === 'submitted';
  const isFailed =
    value?.status === 'declined' ||
    value?.status === 'resubmission_requested' ||
    value?.status === 'expired';

  const checkStatus = useCallback(
    async (sessionId: string, silent = true) => {
      try {
        if (!silent) setPolling(true);
        const res = await apiClient.get<VeriffVerificationData>(
          `/auth/veriff/session/${sessionId}`,
        );
        const nextData: VeriffVerificationData = {
          sessionId: res.data.sessionId,
          status: res.data.status,
          documentCountry: res.data.documentCountry || documentCountry,
          documentType: (res.data.documentType as VeriffDocType) || documentType,
          verificationUrl: value?.verificationUrl,
          reason: res.data.reason,
        };
        onChange(nextData);

        if (nextData.status === 'approved' || nextData.status === 'submitted') {
          if (!silent) toast.success('Identity verification submitted via Veriff!');
        } else if (!silent && nextData.status === 'declined') {
          toast.error(nextData.reason || 'Verification declined. Please retry.');
        }
      } catch {
        if (!silent) toast.error('Could not check Veriff verification status');
      } finally {
        if (!silent) setPolling(false);
      }
    },
    [documentCountry, documentType, onChange, value?.verificationUrl],
  );

  // Poll Veriff status while session is active
  useEffect(() => {
    if (!value?.sessionId || isCompleted || isFailed) return;
    const timer = setInterval(() => {
      checkStatus(value.sessionId, true);
    }, 3500);
    return () => clearInterval(timer);
  }, [value?.sessionId, isCompleted, isFailed, checkStatus]);

  const handleStartVerification = async () => {
    if (!documentCountry) {
      toast.error('Please select a document country');
      return;
    }
    if (!documentType) {
      toast.error('Please select a document type');
      return;
    }

    const parts = (ownerName || 'Supplier Representative').trim().split(/\s+/);
    const firstName = parts[0] || 'Supplier';
    const lastName = parts.slice(1).join(' ') || firstName;

    setStarting(true);
    try {
      const res = await apiClient.post<{
        sessionId: string;
        url: string;
        status: string;
        documentCountry: string;
        documentType: VeriffDocType;
      }>('/auth/veriff/session', {
        firstName,
        lastName,
        email,
        documentCountry,
        documentType,
        callbackUrl:
          typeof window !== 'undefined' && window.location.protocol === 'https:'
            ? window.location.href
            : undefined,
      });

      onChange({
        sessionId: res.data.sessionId,
        status: res.data.status || 'created',
        documentCountry: res.data.documentCountry,
        documentType: res.data.documentType,
        verificationUrl: res.data.url,
      });
      if (res.data.url && typeof window !== 'undefined') {
        window.open(res.data.url, '_blank', 'noopener,noreferrer');
      }
    } catch (err: any) {
      const msg =
        err?.response?.data?.message || 'Failed to start Veriff verification session';
      toast.error(msg);
    } finally {
      setStarting(false);
    }
  };

  const handleNext = () => {
    if (!isCompleted) {
      toast.error('Please complete Representative Identity Verification with Veriff first.');
      return;
    }
    onNext();
  };

  return (
    <div className="space-y-6 rounded-2xl border border-[#27272A] bg-[#0A0A0A] p-6 sm:p-8">
      <div>
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#FACC15]/30 bg-[#FACC15]/10 text-[#FACC15]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">
              Representative Identity Verification
            </h2>
            <p className="text-xs text-[#A1A1AA]">
              Verify the authorized representative&apos;s identity document securely via Veriff.
            </p>
          </div>
        </div>
      </div>

      {/* Document Country & Document Type */}
      <div className="rounded-xl border border-[#27272A] bg-[#141414] p-5 space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#D4D4D8]">
              <Globe className="h-3.5 w-3.5 text-[#FACC15]" />
              Document country
            </label>
            <select
              value={documentCountry}
              disabled={isCompleted}
              onChange={(e) => setDocumentCountry(e.target.value)}
              className="h-10 w-full rounded-lg border border-[#27272A] bg-[#0A0A0A] px-3 text-sm text-white focus:border-[#FACC15] focus:outline-none disabled:opacity-60"
            >
              <option value="" className="bg-[#141414] text-[#71717A]">
                Select Country
              </option>
              {VERIFF_COUNTRIES.map((c) => (
                <option key={c.code} value={c.code} className="bg-[#141414]">
                  {c.name} ({c.code})
                </option>
              ))}
            </select>
            <p className="mt-1 text-[11px] text-[#71717A]">
              Country that issued the representative&apos;s identity document
            </p>
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#D4D4D8]">
              <FileBadge className="h-3.5 w-3.5 text-[#FACC15]" />
              Document type
            </label>
            <select
              value={documentType}
              disabled={isCompleted}
              onChange={(e) => setDocumentType(e.target.value as VeriffDocType | '')}
              className="h-10 w-full rounded-lg border border-[#27272A] bg-[#0A0A0A] px-3 text-sm text-white focus:border-[#FACC15] focus:outline-none disabled:opacity-60"
            >
              <option value="" className="bg-[#141414] text-[#71717A]">
                Select Document Type
              </option>
              {VERIFF_DOCUMENT_TYPES.map((t) => (
                <option key={t.value} value={t.value} className="bg-[#141414]">
                  {t.label}
                </option>
              ))}
            </select>
            <p className="mt-1 text-[11px] text-[#71717A]">
              This determines the Veriff verification capture flow
            </p>
          </div>
        </div>

        <p className="border-t border-[#27272A] pt-3 text-xs leading-relaxed text-[#A1A1AA]">
          By starting this session you consent that your identity document and selfie may be
          recorded and processed through Veriff for representative KYC verification.
        </p>
      </div>

      {/* Current Veriff Session Status */}
      {value?.sessionId && (
        <div
          className={`rounded-xl border p-4 text-sm ${isCompleted
            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
            : isFailed
              ? 'border-red-500/30 bg-red-500/10 text-red-300'
              : 'border-[#FACC15]/30 bg-[#FACC15]/10 text-[#FACC15]'
            }`}
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              {isCompleted ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
              ) : isFailed ? (
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
              ) : (
                <Loader2 className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-[#FACC15]" />
              )}
              <div>
                <p className="font-semibold">
                  {isCompleted
                    ? 'Identity Verification Completed'
                    : isFailed
                      ? `Verification ${value.status.replace(/_/g, ' ')}`
                      : 'Veriff Session In Progress'}
                </p>
                <p className="mt-0.5 text-xs opacity-80">
                  {VERIFF_DOCUMENT_TYPES.find((t) => t.value === value.documentType)?.label} (
                  {value.documentCountry})
                </p>
                {value.reason && <p className="mt-1 text-xs">{value.reason}</p>}
              </div>
            </div>

            {!isCompleted && (
              <div className="flex flex-wrap items-center gap-2">
                {value.verificationUrl && (
                  <a
                    href={value.verificationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-[#FACC15] px-3 py-1.5 text-xs font-semibold text-black hover:bg-[#E5B800]"
                  >
                    Open Veriff
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                <button
                  type="button"
                  disabled={polling}
                  onClick={() => checkStatus(value.sessionId, false)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#27272A] bg-[#141414] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1E1E1E]"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${polling ? 'animate-spin' : ''}`} />
                  Check Status
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Action Button to Start or Retry Veriff */}
      {!isCompleted && (
        <div className="flex justify-center">
          <button
            type="button"
            disabled={starting}
            onClick={handleStartVerification}
            className="inline-flex items-center gap-2 rounded-xl bg-[#FACC15] px-6 py-3 text-sm font-bold text-black transition-all hover:bg-[#E5B800] disabled:opacity-50"
          >
            {starting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Starting Veriff Session...
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4" />
                {isFailed || value?.sessionId
                  ? 'Restart Veriff Verification'
                  : 'Verify Identity with Veriff'}
              </>
            )}
          </button>
        </div>
      )}

      {/* Navigation Buttons */}
      <div className="flex items-center justify-between border-t border-[#27272A] pt-5">
        <button
          type="button"
          onClick={onPrevious}
          className="inline-flex items-center gap-2 rounded-lg border border-[#27272A] bg-[#141414] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1E1E1E]"
        >
          <ArrowLeft className="h-4 w-4" />
          Previous
        </button>

        <button
          type="button"
          onClick={handleNext}
          disabled={!isCompleted}
          className="inline-flex items-center gap-2 rounded-lg bg-[#FACC15] px-5 py-2.5 text-sm font-bold text-black transition-colors hover:bg-[#E5B800] disabled:cursor-not-allowed disabled:bg-[#27272A] disabled:text-[#71717A]"
        >
          Next
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
