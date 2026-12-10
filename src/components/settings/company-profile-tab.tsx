'use client';

import { useState, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { settingsService } from '@/services/settings/settings.service';
import type { CompanyProfile } from '@/types';
import { ImageCropperModal } from '@/components/ui/image-cropper-modal';
import { Camera } from 'lucide-react';
import dynamic from 'next/dynamic';
import { Upload, Image } from 'antd';
import type { UploadFile } from 'antd';
import { useAuthStore } from '@/stores/auth.store';
import { PhoneInput } from '@/components/ui/phone-input';
import { capitalizeWords } from '@/lib/utils';

const LocationPicker = dynamic(() => import('@/components/settings/location-picker'), {
  ssr: false,
  loading: () => <div className="h-[300px] w-full rounded-lg bg-[#27272A] animate-pulse flex items-center justify-center text-[#A1A1AA]">Loading Map...</div>
});

const REPRESENTATIVE_ROLE_OPTIONS = [
  'Owner',
  'Director',
  'Authorised Representative',
  'Beneficial Owner',
] as const;

export function CompanyProfileTab() {
  const [form, setForm] = useState<CompanyProfile>({
    companyName: '',
    ownerName: '',
    representativeRole: '',
    dateOfBirth: '',
    nationality: '',
    countryOfResidence: '',
    registrationNumber: '',
    vatNumber: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    country: '',
    postalCode: '',
    latitude: null,
    longitude: null,
    defaultDriverCommission: 0,
    logoUrl: '',
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [cropperImageSrc, setCropperImageSrc] = useState<string | null>(null);
  const [isCropperOpen, setIsCropperOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewImage, setPreviewImage] = useState('');

  const { user, setUser } = useAuthStore();

  useEffect(() => {
    let isMounted = true;
    const loadProfile = async () => {
      try {
        const data = await settingsService.getCompanyProfile();
        if (isMounted && data && (data as any).id) {
          const s = data as any;
          setForm({
            companyName: s.companyName || user?.companyName || '',
            ownerName: s.ownerName || (user as any)?.ownerName || '',
            representativeRole: s.representativeRole || (user as any)?.representativeRole || '',
            dateOfBirth: s.dateOfBirth || (user as any)?.dateOfBirth || '',
            nationality: s.nationality || (user as any)?.nationality || '',
            countryOfResidence: s.countryOfResidence || (user as any)?.countryOfResidence || '',
            registrationNumber: s.registrationNo || user?.registrationNo || '',
            vatNumber: s.vatNumber || user?.vatNumber || '',
            email: s.email || user?.email || '',
            phone: s.contactPhone || user?.contactPhone || '',
            address: s.address || user?.address || '',
            city: s.city || user?.city || '',
            country: s.country || user?.country || '',
            postalCode: s.postalCode || user?.postalCode || '',
            latitude: s.latitude !== undefined && s.latitude !== null ? Number(s.latitude) : (user?.latitude ? Number(user.latitude) : null),
            longitude: s.longitude !== undefined && s.longitude !== null ? Number(s.longitude) : (user?.longitude ? Number(user.longitude) : null),
            defaultDriverCommission: s.defaultDriverCommission || user?.defaultDriverCommission || 0,
            logoUrl: s.logoUrl || user?.logoUrl || '',
          });
          setIsLoading(false);
          return;
        }
      } catch (err) {
        console.error('Failed to load company profile from API:', err);
      }

      if (isMounted && user) {
        setForm({
          companyName: user.companyName || '',
          ownerName: (user as any).ownerName || '',
          representativeRole: (user as any).representativeRole || '',
          dateOfBirth: (user as any).dateOfBirth || '',
          nationality: (user as any).nationality || '',
          countryOfResidence: (user as any).countryOfResidence || '',
          registrationNumber: user.registrationNo || '',
          vatNumber: user.vatNumber || '',
          email: user.email || '',
          phone: user.contactPhone || '',
          address: user.address || '',
          city: user.city || '',
          country: user.country || '',
          postalCode: user.postalCode || '',
          latitude: user.latitude !== undefined && user.latitude !== null ? Number(user.latitude) : null,
          longitude: user.longitude !== undefined && user.longitude !== null ? Number(user.longitude) : null,
          defaultDriverCommission: user.defaultDriverCommission || 0,
          logoUrl: user.logoUrl || '',
        });
        setIsLoading(false);
      }
    };

    loadProfile();

    return () => {
      isMounted = false;
    };
  }, [user]);

  const handleChange = (field: keyof CompanyProfile, value: any) => {
    if (field === 'companyName' && typeof value === 'string') {
      value = capitalizeWords(value).slice(0, 30);
    } else if (field === 'ownerName' && typeof value === 'string') {
      value = capitalizeWords(value).slice(0, 20);
    } else if ((field === 'nationality' || field === 'countryOfResidence') && typeof value === 'string') {
      value = capitalizeWords(value).slice(0, 50);
    } else if (field === 'address' && typeof value === 'string') {
      value = capitalizeWords(value).slice(0, 30);
    } else if (field === 'city' && typeof value === 'string') {
      value = capitalizeWords(value);
    } else if (field === 'country' && typeof value === 'string') {
      value = capitalizeWords(value).slice(0, 15);
    } else if (field === 'postalCode' && typeof value === 'string') {
      value = value.replace(/[^a-zA-Z0-9 -]/g, '').slice(0, 8).toUpperCase();
    } else if ((field === 'registrationNumber' || field === 'vatNumber') && typeof value === 'string') {
      value = value.replace(/[^a-zA-Z0-9]/g, '').slice(0, 15).toUpperCase();
    }
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    // Validate required fields
    for (const field of fields) {
      if (field.key === 'phone') {
        const match = form.phone?.match(/^(\+\d{1,4})\s?(.*)$/);
        const number = match ? match[2] : form.phone;
        if (!number || number.trim() === '') {
          toast.error(`${field.label} is required`);
          return;
        }
      } else if (!form[field.key]) {
        toast.error(`${field.label} is required`);
        return;
      }
    }

    if (!form.logoUrl) {
      toast.error('Company Logo is required');
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        companyName: form.companyName,
        ownerName: form.ownerName,
        ...(form.representativeRole
          ? { representativeRole: form.representativeRole }
          : {}),
        dateOfBirth: form.dateOfBirth,
        nationality: form.nationality,
        countryOfResidence: form.countryOfResidence,
        email: form.email?.trim(),
        contactPhone: form.phone,
        vatNumber: form.vatNumber,
        registrationNo: form.registrationNumber,
        address: form.address,
        city: form.city,
        country: form.country,
        postalCode: form.postalCode,
        latitude: form.latitude,
        longitude: form.longitude,
        defaultDriverCommission: Number(form.defaultDriverCommission) || 0,
        logoUrl: form.logoUrl,
      };
      const response = await settingsService.updateCompanyProfile(payload as any) as any;
      if (user && response) {
        setUser({ ...user, ...response });
      }
      toast.success('Company profile updated');
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Failed to update profile';
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.addEventListener('load', () => {
        setCropperImageSrc(reader.result?.toString() || null);
        setIsCropperOpen(true);
      });
      reader.readAsDataURL(file);
    }
  };

  const handleCropComplete = (croppedImageBase64: string) => {
    handleChange('logoUrl', croppedImageBase64);
    setIsCropperOpen(false);
    setCropperImageSrc(null);
  };

  if (isLoading) {
    return (
      <div>
        <div className="flex items-start justify-between mb-8 border-b border-[#27272A] pb-6">
          <div className="space-y-2">
            <div className="h-6 w-48 rounded bg-[#27272A] animate-pulse" />
            <div className="h-4 w-72 rounded bg-[#27272A] animate-pulse" />
          </div>
          <div className="flex flex-col items-center gap-3">
            <div className="h-[104px] w-[104px] rounded-full bg-[#27272A] animate-pulse" />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i}>
              <div className="mb-1.5 h-4 w-24 rounded bg-[#27272A] animate-pulse" />
              <div className="h-[42px] w-full rounded-lg bg-[#27272A] animate-pulse" />
            </div>
          ))}
        </div>
        <div className="mt-8 flex justify-end">
          <div className="h-10 w-32 rounded-lg bg-[#27272A] animate-pulse" />
        </div>
      </div>
    );
  }

  const fields: { label: string; key: keyof CompanyProfile; type?: string }[] = [
    { label: 'Representative Role', key: 'representativeRole' },
    { label: 'Company Name', key: 'companyName' },
    { label: 'Registration Number', key: 'registrationNumber' },
    { label: 'VAT Number', key: 'vatNumber' },
    { label: 'Owner / Authorized Person Name', key: 'ownerName' },
    { label: 'Date of Birth', key: 'dateOfBirth', type: 'date' },
    { label: 'Nationality', key: 'nationality' },
    { label: 'Country of Residence', key: 'countryOfResidence' },
    { label: 'Email', key: 'email', type: 'email' },
    { label: 'Phone', key: 'phone', type: 'tel' },
    { label: 'Address', key: 'address' },
    { label: 'City', key: 'city' },
    { label: 'Country', key: 'country' },
    { label: 'Postal Code', key: 'postalCode' },
  ];

  if (user?.registeredService === 'CAB') {
    fields.push({ label: 'Company Percentage (%)', key: 'defaultDriverCommission', type: 'number' });
  }

  return (
    <div>
      <div className="flex items-start justify-between mb-8 border-b border-[#27272A] pb-6">
        <div>
          <h3 className="mb-1 text-lg font-semibold text-white">Company Profile</h3>
          <p className="text-sm text-[#71717A]">Manage your company details and contact information</p>
        </div>

        <div className="flex flex-col items-center gap-3">
          <Upload
            listType="picture-circle"
            accept=".png,.jpeg,.jpg,image/png,image/jpeg"
            fileList={form.logoUrl ? [{ uid: '-1', name: 'logo.png', status: 'done', url: form.logoUrl }] : []}
            onPreview={(file) => {
              setPreviewImage(file.url || file.preview as string);
              setPreviewOpen(true);
            }}
            onRemove={() => {
              handleChange('logoUrl', '');
            }}
            beforeUpload={(file) => {
              const allowedMimes = ['image/jpeg', 'image/png', 'image/jpg'];
              const fileName = file.name.toLowerCase();
              const hasAllowedExt = fileName.endsWith('.jpg') || fileName.endsWith('.jpeg') || fileName.endsWith('.png');

              if (!allowedMimes.includes(file.type) && !hasAllowedExt) {
                toast.error('Only PNG, JPEG, and JPG images are allowed');
                return Upload.LIST_IGNORE;
              }

              if (file.size > 15 * 1024 * 1024) {
                toast.error('Image size must be less than 15MB');
                return Upload.LIST_IGNORE;
              }

              const reader = new FileReader();
              reader.addEventListener('load', () => {
                setCropperImageSrc(reader.result?.toString() || null);
                setIsCropperOpen(true);
              });
              reader.readAsDataURL(file);
              return false; // Prevent auto upload
            }}
          >
            {!form.logoUrl && (
              <div className="flex flex-col items-center justify-center text-[#A1A1AA] hover:text-[#FACC15] transition-colors">
                <Camera className="h-6 w-6 mb-2" />
                <span className="text-xs font-medium">Upload</span>
              </div>
            )}
          </Upload>
          <span className="text-[10px] text-[#71717A]">PNG, JPEG, JPG — max 15MB</span>

          {previewImage && (
            <Image
              wrapperStyle={{ display: 'none' }}
              preview={{
                visible: previewOpen,
                onVisibleChange: (visible) => setPreviewOpen(visible),
                afterOpenChange: (visible) => !visible && setPreviewImage(''),
              }}
              src={previewImage}
              alt="Preview"
            />
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {fields.map(({ label, key, type }) => {
          if (key === 'representativeRole') {
            return (
              <div key={key}>
                <label className="mb-1.5 block text-sm font-medium text-[#A1A1AA]">
                  {label}
                </label>
                <select
                  value={(form.representativeRole as string) || ''}
                  onChange={(e) => handleChange('representativeRole', e.target.value)}
                  className="w-full rounded-lg border border-[#27272A] bg-[#0A0A0A] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#FACC15] transition-colors"
                >
                  <option value="">Select Representative Role</option>
                  {REPRESENTATIVE_ROLE_OPTIONS.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </div>
            );
          }

          if (key === 'phone') {
            return (
              <div key={key}>
                <label className="mb-1.5 block text-sm font-medium text-[#A1A1AA]">
                  {label}
                </label>
                <PhoneInput
                  value={form.phone}
                  onChange={(val) => handleChange('phone', val)}
                  placeholder="Enter Mobile Number"
                />
              </div>
            );
          }

          return (
            <div key={key}>
              <label className="mb-1.5 block text-sm font-medium text-[#A1A1AA]">
                {label}
              </label>
              <input
                type={type || 'text'}
                value={form[key] as string | number}
                placeholder={`Enter ${label}`}
                onChange={(e) => handleChange(key, e.target.value)}
                className={`w-full rounded-lg border border-[#27272A] bg-[#0A0A0A] px-3.5 py-2.5 text-sm text-white placeholder-[#52525B] placeholder:normal-case outline-none focus:border-[#FACC15] transition-colors ${['registrationNumber', 'vatNumber', 'postalCode'].includes(key) ? 'uppercase' : ''} ${type === 'date' ? '[color-scheme:dark]' : ''}`}
                min={type === 'number' ? 0 : undefined}
                max={type === 'number' ? 100 : type === 'date' ? new Date().toISOString().split('T')[0] : undefined}
                maxLength={
                  key === 'companyName' || key === 'address'
                    ? 30
                    : key === 'ownerName'
                      ? 20
                      : key === 'nationality' || key === 'countryOfResidence'
                        ? 50
                        : key === 'registrationNumber' || key === 'vatNumber' || key === 'country'
                          ? 15
                          : key === 'postalCode'
                            ? 8
                            : undefined
                }
              />
            </div>
          );
        })}
      </div>


      {(user?.registeredService === 'CAR_RENTAL' ||
        user?.registeredService === 'RENTAL' ||
        user?.registeredService === 'BIKE_RENTAL' ||
        user?.registeredService === 'AIRPORT_TRANSFER' ||
        user?.registeredService === 'RESTAURANT' ||
        user?.registeredService === 'GROCERY_STORE') && (
          <div className="mt-8">
            <label className="mb-2 block text-sm font-medium text-[#A1A1AA]">
              {user?.registeredService === 'RESTAURANT'
                ? 'Restaurant Map Location (Pinpoint for Distance & Delivery Calculation)'
                : user?.registeredService === 'GROCERY_STORE'
                  ? 'Store Map Location (Pinpoint for Distance & Delivery Calculation)'
                  : 'Company Map Location (Pinpoint for Distance Calculation)'}
            </label>
            <div className="border border-[#27272A] rounded-lg overflow-hidden">
              <LocationPicker
                latitude={form.latitude}
                longitude={form.longitude}
                onChange={(lat, lng) => {
                  handleChange('latitude', lat);
                  handleChange('longitude', lng);
                }}
              />
            </div>
          </div>
        )}

      <div className="mt-8 flex justify-end">
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="rounded-lg bg-[#FACC15] px-6 py-2.5 text-sm font-semibold text-black hover:bg-[#EAB308] transition-colors disabled:opacity-60"
        >
          {isSaving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
      {isCropperOpen && cropperImageSrc && (
        <ImageCropperModal
          imageSrc={cropperImageSrc}
          onClose={() => {
            setIsCropperOpen(false);
            setCropperImageSrc(null);
            if (fileInputRef.current) fileInputRef.current.value = '';
          }}
          onCropComplete={handleCropComplete}
        />
      )}
    </div>
  );
}
