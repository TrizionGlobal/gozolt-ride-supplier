'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { CheckCircle2, Building2, FileText, Banknote, ShieldCheck, Zap, CreditCard } from 'lucide-react';
import { RegistrationStepper } from '@/components/auth/registration-stepper';
import { Step1CompanyInfo, type Step1FormData } from '@/components/auth/step1-company-info';
import {
  Step2IdentityVerification,
  type VeriffVerificationData,
} from '@/components/auth/step2-identity-verification';
import { Step2Documents, type DocumentFile } from '@/components/auth/step2-documents';
import { Step3BankInfo, type Step3FormData } from '@/components/auth/step3-bank-info';
import { Step4Terms } from '@/components/auth/step4-terms';
import { RegistrationComplete } from '@/components/auth/registration-complete';
import { supplierRegister } from '@/services/auth/auth.service';
import { useAuthStore } from '@/stores/auth.store';
import { isSupplierService, SUPPLIER_SERVICE_NAMES, type SupplierService } from '@/types/supplier-service';
import { apiClient } from '@/lib/api-client';
import {
  saveDraftDocuments,
  loadDraftDocuments,
  clearDraftDocuments,
} from '@/lib/reg-draft-db';

const CAB_REGISTRATION_STEPS = [
  { number: 1, label: 'Company Information' },
  { number: 2, label: 'Representative Identity Verification' },
  { number: 3, label: 'Business Documents' },
  { number: 4, label: 'Bank Information' },
  { number: 5, label: 'Terms & Verification' },
];

const STANDARD_REGISTRATION_STEPS = [
  { number: 1, label: 'Company Information' },
  { number: 2, label: 'Business Documents' },
  { number: 3, label: 'Bank Information' },
  { number: 4, label: 'Terms & Verification' },
];



const defaultStep1: Partial<Step1FormData> = {
  representativeRole: '',
  companyName: '',
  registrationNo: '',
  vatNumber: '',
  tinNumber: '',
  ownerName: '',
  dateOfBirth: '',
  nationality: '',
  countryOfResidence: '',
  email: '',
  contactPhone: '',
  address: '',
  city: '',
  country: '',
  postalCode: '',
  defaultDriverCommission: 0,
  latitude: null,
  longitude: null,
  password: '',
  confirmPassword: '',
};

const defaultStep3: Partial<Step3FormData> = {
  supplierAccountHolder: '',
  supplierBankName: '',
  supplierAccountNumber: '',
  supplierSwiftCode: '',
};

export default function RegisterPage() {
  const router = useRouter();

  const [flow, setFlow] = useState<'REGISTRATION' | 'SUCCESS_PROMPT'>('REGISTRATION');
  const [currentStep, setCurrentStep] = useState(1);
  const [supplierId, setSupplierId] = useState<string | null>(null);
  const [registrationComplete, setRegistrationComplete] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedService, setSelectedService] = useState<SupplierService | null>(null);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const serviceFromUrl = urlParams.get('service');
    const savedService = localStorage.getItem('gozolt-selected-service');

    const service = isSupplierService(serviceFromUrl)
      ? serviceFromUrl
      : isSupplierService(savedService)
        ? savedService
        : null;

    if (!service) {
      router.replace('/');
      return;
    }

    localStorage.setItem('gozolt-selected-service', service);
    setSelectedService(service);
  }, [router]);

  const { isAuthenticated, user, isLoading: isAuthLoading } = useAuthStore();

  useEffect(() => {
    if (!isAuthLoading && isAuthenticated && user) {
      const service = user.registeredService;
      const subscription = user.subscription;
      const hasActiveSub = Boolean(
        subscription?.currentPeriodEnd &&
        new Date(subscription.currentPeriodEnd) > new Date()
      );

      if (service === 'AIRPORT_TRANSFER') {
        router.push('/airport-transfers/dashboard');
      } else if (service === 'QUICK_SERVICES') {
        router.push('/quick-services/dashboard');
      } else if (service === 'CAB') {
        const cabAccessMode =
          typeof window !== 'undefined'
            ? localStorage.getItem('cab-access-mode')
            : null;
        if (!hasActiveSub && cabAccessMode !== 'COMMISSION') {
          router.push('/subscription?service=CAB');
        } else {
          router.push('/dashboard');
        }
      } else if (service === 'CAR_RENTAL' || service === 'RENTAL') {
        router.push('/car-rentals/dashboard');
      } else if (service === 'BIKE_RENTAL') {
        router.push('/bike-rentals/dashboard');
      } else if (service === 'RESTAURANT') {
        router.push('/restaurants/dashboard');
      } else if (service === 'GROCERY_STORE') {
        router.push('/grocery-stores/dashboard');
      }
    }
  }, [isAuthenticated, isAuthLoading, user, router]);

  // Step 1 state
  const [step1Data, setStep1Data] = useState<Partial<Step1FormData>>(defaultStep1);

  // Step 2 state (Veriff Representative Identity Verification)
  const [veriffData, setVeriffData] = useState<VeriffVerificationData | null>(null);

  // Step 3 state (Documents)
  const [documents, setDocuments] = useState<DocumentFile[]>([]);

  // Step 4 / 3 state (Bank)
  const [step3Data, setStep3Data] = useState<Partial<Step3FormData>>(defaultStep3);
  const [draftHydrated, setDraftHydrated] = useState(false);

  const isCab = selectedService === 'CAB';
  const steps = isCab ? CAB_REGISTRATION_STEPS : STANDARD_REGISTRATION_STEPS;

  // Hydrate saved draft (including uploaded document File blobs from IndexedDB) on refresh
  useEffect(() => {
    if (!selectedService || typeof window === 'undefined') return;
    const draftKey = `gozolt-reg-draft-${selectedService}`;
    let cancelled = false;

    const hydrate = async () => {
      try {
        const raw = sessionStorage.getItem(draftKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed.step1Data) {
            setStep1Data((prev) => ({ ...prev, ...parsed.step1Data }));
          }
          if (parsed.veriffData) {
            setVeriffData(parsed.veriffData);
            if (parsed.veriffData.sessionId) {
              apiClient
                .get<VeriffVerificationData>(`/auth/veriff/session/${parsed.veriffData.sessionId}`)
                .then((res) => {
                  if (!cancelled && res.data?.sessionId) {
                    setVeriffData((prev) => ({
                      ...prev,
                      ...res.data,
                      verificationUrl: prev?.verificationUrl || (res.data as any).url,
                    }));
                  }
                })
                .catch(() => { });
            }
          }
          if (parsed.step3Data) {
            setStep3Data((prev) => ({ ...prev, ...parsed.step3Data }));
          }
          if (typeof parsed.currentStep === 'number' && parsed.currentStep >= 1) {
            const maxStep = selectedService === 'CAB' ? 5 : 4;
            setCurrentStep(Math.min(parsed.currentStep, maxStep));
          }
        }

        const savedDocs = await loadDraftDocuments(draftKey);
        if (!cancelled && savedDocs.length > 0) {
          setDocuments(savedDocs);
        }
      } catch {
        // ignore corrupted draft
      } finally {
        if (!cancelled) setDraftHydrated(true);
      }
    };

    hydrate();
    return () => {
      cancelled = true;
    };
  }, [selectedService]);

  // Persist draft to sessionStorage whenever fields/step change
  useEffect(() => {
    if (!selectedService || !draftHydrated || typeof window === 'undefined') return;
    const draftKey = `gozolt-reg-draft-${selectedService}`;
    try {
      sessionStorage.setItem(
        draftKey,
        JSON.stringify({
          currentStep,
          step1Data,
          veriffData,
          step3Data,
        }),
      );
    } catch {
      // ignore storage quota errors
    }
  }, [selectedService, draftHydrated, currentStep, step1Data, veriffData, step3Data]);

  // Persist uploaded document File blobs to IndexedDB whenever documents change
  useEffect(() => {
    if (!selectedService || !draftHydrated || typeof window === 'undefined') return;
    const draftKey = `gozolt-reg-draft-${selectedService}`;
    saveDraftDocuments(draftKey, documents);
  }, [selectedService, draftHydrated, documents]);



  const handleStep1Next = async (data: Step1FormData) => {
    try {
      setIsLoading(true);
      const res = await apiClient.get(`/auth/supplier/check-email?email=${encodeURIComponent(data.email)}`);

      if (res.data) {
        if (!res.data.isAvailable) {
          const serviceName = res.data.registeredService?.replace(/_/g, ' ') || 'another service';
          toast.error(`This email is already registered for ${serviceName}. Please use a different email.`);
          setIsLoading(false);
          return;
        }
      }
    } catch (error) {
      console.error('Email check error:', error);
    }

    setIsLoading(false);
    setStep1Data(data);
    setCurrentStep(2);
  };

  const handleStep3Next = (data: Step3FormData) => {
    setStep3Data(data);
    setCurrentStep(isCab ? 5 : 4);
  };

  const handleRegistrationSubmit = async () => {
    try {
      setIsLoading(true);

      const formData = new FormData();

      // Get the service selected on the landing page
      const selectedService = localStorage.getItem('gozolt-selected-service');

      // Stop registration if no service was selected
      if (!selectedService) {
        toast.error('Please select a service.');
        router.push('/');
        return;
      }

      // Send the selected service to the backend
      formData.append('serviceType', selectedService);

      if (selectedService === 'QUICK_SERVICES') {
        const quickServices = localStorage.getItem(
          'gozolt-selected-quick-services'
        );

        if (!quickServices) {
          toast.error(
            'Please select at least one Quick Service.'
          );

          router.push(
            '/quick-services-selection'
          );

          return;
        }

        formData.append(
          'quickServices',
          quickServices
        );
      }

      // Append Step 1 Text fields
      Object.entries(step1Data).forEach(([key, value]) => {
        if (value && key !== 'confirmPassword') {
          if (key === 'logo' && typeof value === 'string' && value.startsWith('data:image')) {
            const arr = value.split(',');
            const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/jpeg';
            const bstr = atob(arr[1]);
            let n = bstr.length;
            const u8arr = new Uint8Array(n);
            while (n--) {
              u8arr[n] = bstr.charCodeAt(n);
            }
            const file = new File([u8arr], 'logo.png', { type: mime });
            formData.append('logo', file);
          } else if (key === 'contactPhone') {
            formData.append(key, (value as string).replace(/\s+/g, ''));
          } else {
            formData.append(key, value as string);
          }
        }
      });

      // Append Step 3 Text fields
      Object.entries(step3Data).forEach(([key, value]) => {
        if (value) {
          formData.append(key, value);
        }
      });

      // Append Veriff Identity Verification metadata
      if (veriffData?.sessionId) {
        formData.append('veriffSessionId', veriffData.sessionId);
        formData.append('veriffStatus', veriffData.status);
        formData.append('veriffDocumentCountry', veriffData.documentCountry);
        formData.append('veriffDocumentType', veriffData.documentType);
      }

      // Append Step 3 Documents
      documents.forEach((doc) => {
        if (doc.file) {
          formData.append(doc.type, doc.file, doc.fileName || doc.file.name || 'document');
        }
      });

      // Send to API
      const res = await supplierRegister(formData);

      if (typeof window !== 'undefined' && selectedService) {
        const draftKey = `gozolt-reg-draft-${selectedService}`;
        sessionStorage.removeItem(draftKey);
        clearDraftDocuments(draftKey);
      }
      toast.success('Registration successful!');
      setSupplierId(res.supplierId);
      setFlow('SUCCESS_PROMPT');
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Registration failed');
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };



  // Show completion screen
  if (registrationComplete) {
    return <RegistrationComplete />;
  }

  return (
    <div className="w-full py-2 max-w-[750px]">

      {flow === 'REGISTRATION' && (
        <>
          {selectedService && (
            <div className="mb-6 rounded-lg border border-[#FCD223]/30 bg-[#FCD223]/10 px-4 py-3 text-center">
              <p className="text-xs text-[#A1A1AA]">
                Registering for
              </p>
              <p className="mt-1 text-base font-bold text-[#FCD223]">
                {SUPPLIER_SERVICE_NAMES[selectedService]}
              </p>
            </div>
          )}
          <RegistrationStepper currentStep={currentStep} steps={steps} />

          {currentStep === 1 && (
            <Step1CompanyInfo defaultValues={step1Data} onNext={handleStep1Next} selectedService={selectedService} />
          )}

          {isCab ? (
            <>
              {currentStep === 2 && (
                <Step2IdentityVerification
                  ownerName={step1Data.ownerName}
                  email={step1Data.email}
                  value={veriffData}
                  onChange={setVeriffData}
                  onNext={() => setCurrentStep(3)}
                  onPrevious={() => setCurrentStep(1)}
                />
              )}

              {currentStep === 3 && (
                <Step2Documents
                  documents={documents}
                  onDocumentsChange={setDocuments}
                  onNext={() => setCurrentStep(4)}
                  onPrevious={() => setCurrentStep(2)}
                />
              )}

              {currentStep === 4 && (
                <Step3BankInfo
                  defaultValues={step3Data}
                  onNext={handleStep3Next}
                  onPrevious={() => setCurrentStep(3)}
                />
              )}

              {currentStep === 5 && (
                <Step4Terms
                  isLoading={isLoading}
                  onSubmit={handleRegistrationSubmit}
                  onPrevious={() => setCurrentStep(4)}
                />
              )}
            </>
          ) : (
            <>
              {currentStep === 2 && (
                <Step2Documents
                  documents={documents}
                  onDocumentsChange={setDocuments}
                  onNext={() => setCurrentStep(3)}
                  onPrevious={() => setCurrentStep(1)}
                />
              )}

              {currentStep === 3 && (
                <Step3BankInfo
                  defaultValues={step3Data}
                  onNext={handleStep3Next}
                  onPrevious={() => setCurrentStep(2)}
                />
              )}

              {currentStep === 4 && (
                <Step4Terms
                  isLoading={isLoading}
                  onSubmit={handleRegistrationSubmit}
                  onPrevious={() => setCurrentStep(3)}
                />
              )}
            </>
          )}
        </>
      )}

      {flow === 'SUCCESS_PROMPT' && (
        <div className="relative overflow-hidden rounded-2xl border border-[#27272A] bg-[#0A0A0A] p-10 text-center shadow-2xl">
          {/* Subtle background glow */}
          <div className="absolute -top-24 left-1/2 h-48 w-48 -translate-x-1/2 rounded-full bg-[#FACC15] opacity-[0.15] blur-[80px]"></div>

          <div className="relative z-10">
            <div className="mx-auto mb-8 flex h-20 w-20 items-center justify-center rounded-full border border-green-500/20 bg-green-500/10 text-green-500 shadow-[0_0_30px_rgba(34,197,94,0.15)]">
              <CheckCircle2 className="h-10 w-10" />
            </div>

            <h2 className="mb-4 text-3xl font-black tracking-tight text-white">
              Application Submitted
            </h2>

            <div className="mx-auto mb-10 max-w-[600px] space-y-4 rounded-xl border border-[#27272A] bg-[#111111] p-6 text-sm text-[#A1A1AA]">
              <p className="leading-relaxed">
                Your supplier registration is currently under review by the <span className="font-semibold text-white">Gozolt Verification Team</span>.
              </p>
              <div className="h-px w-full bg-[#27272A]"></div>
              <p className="leading-relaxed text-[#D4D4D8]">
                Once your company details and documentation pass our compliance checks, we will notify you at your registered email address.
              </p>
              <div className="mt-4 flex items-center justify-center gap-2 rounded-lg bg-[#1A1A1A] py-2.5 text-xs font-medium text-[#FACC15]">
                <ShieldCheck className="h-4 w-4" />
                Verification typically completes within 24 hours.
              </div>
            </div>

            <button
              onClick={() => router.push('/login')}
              className="mx-auto flex items-center justify-center gap-2 rounded-full bg-[#FACC15] px-8 py-3 text-sm font-bold text-black transition-all hover:scale-105 hover:bg-[#EAB308] hover:shadow-[0_0_20px_rgba(250,204,21,0.3)] active:scale-95"
            >
              Return to Login
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
