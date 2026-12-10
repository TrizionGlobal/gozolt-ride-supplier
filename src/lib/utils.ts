import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Capitalizes the first letter of each space-separated word while preserving trailing spaces for controlled inputs. */
export function capitalizeWords(value: string): string {
  if (!value) return '';
  return value
    .split(' ')
    .map((word) => (word ? word.charAt(0).toUpperCase() + word.slice(1) : ''))
    .join(' ');
}

export function formatStatusLabel(status: string | null | undefined): string {
  if (!status) return 'Unknown';
  return status
    .replace(/_/g, ' ')
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

export function formatCurrency(amount?: number | string | null): string {
  const num = Number(amount);
  if (amount == null || isNaN(num)) return '€0.00';
  return `€${num.toLocaleString('en-IE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function downloadCSV(data: Record<string, unknown>[], filename: string) {
  if (data.length === 0) return;
  const headers = Object.keys(data[0]);
  const csvRows = [
    headers.join(','),
    ...data.map(row => headers.map(h => JSON.stringify(row[h] ?? '')).join(',')),
  ];
  const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export function formatDocumentType(type: string): string {
  const map: Record<string, string> = {
    COMPANY_REGISTRATION: 'Business Registration',
    VAT_CERTIFICATE: 'VAT Certificate',
    INSURANCE: 'Insurance Policy',
    TAXI_LICENSE: 'TM License',
    OPERATOR_LICENSE: 'Operator License',
    DRIVING_LICENSE: 'Driving License',
    VEHICLE_REGISTRATION: 'Registration',
    ROADWORTHINESS: 'Roadworthiness',
    POLICE_CLEARANCE: 'Police Clearance',
    PUBLIC_LIABILITY_INSURANCE: 'Public Liability Insurance',
    VAT_REGISTRATION: 'VAT Registration',
    ID_CARD: 'ID Card',
    PROFILE_PHOTO: 'Profile Photo',
    VEHICLE_PHOTO_FRONT: 'Front photograph',
    VEHICLE_PHOTO_BACK: 'Rear photograph',
    VEHICLE_PHOTO_SIDE: 'Left-side photograph',
    VEHICLE_PHOTO_RIGHT_SIDE: 'Right-side photograph',
    VEHICLE_PHOTO_INTERIOR: 'Interior photograph',
  };
  return map[type] || type.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
}

export function parseCleanDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  const clean = typeof value === 'string' ? value.replace(/(\+00:?00|Z)$/i, '') : value;
  const d = new Date(clean);
  return isNaN(d.getTime()) ? null : d;
}

export function formatOrderDateTime(value: string | Date | null | undefined): string {
  if (!value) return 'N/A';
  const d = value instanceof Date ? value : new Date(value);
  if (isNaN(d.getTime())) return 'N/A';
  return `${formatDate(d)}, ${formatTime(d)}`;
}

export function formatDate(value: string | Date | null | undefined): string {
  const d = parseCleanDate(value);
  if (!d) return 'N/A';
  const day = d.getDate().toString().padStart(2, '0');
  const month = d.toLocaleString('en-GB', { month: 'short' });
  const year = d.getFullYear();
  return `${day} ${month} ${year}`;
}

export function formatTime(value: string | Date | null | undefined): string {
  const d = parseCleanDate(value);
  if (!d) return 'N/A';
  let hours = d.getHours();
  const minutes = d.getMinutes().toString().padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12;
  return `${hours}:${minutes} ${ampm}`;
}

export function formatDateTime(value: string | Date | null | undefined): string {
  const d = parseCleanDate(value);
  if (!d) return 'N/A';
  return `${formatDate(d)}, ${formatTime(d)}`;
}

export function formatRentalCategory(category?: string | null): string {
  if (!category) return '-';
  const map: Record<string, string> = {
    GO_5P: 'GO - 5P',
    PREMIUM_5P: 'PREMIUM - 5P',
    SUV_7P: 'SUV - 7P',
    VAN_8P: 'VAN - 8P & ABOVE',
    ELECTRIC_5P: 'ELECTRIC - 5P',
  };
  return map[category] || category.replace(/_/g, ' ').toUpperCase();
}
