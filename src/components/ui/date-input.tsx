'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export interface DateInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  min?: string;
  max?: string;
  disabled?: boolean;
  className?: string;
}

export function DateInput({
  value,
  onChange,
  placeholder = 'DD/MM/YYYY',
  min,
  max,
  disabled,
  className,
}: DateInputProps) {
  return (
    <input
      type={value ? 'date' : 'text'}
      placeholder={placeholder}
      value={value}
      min={min}
      max={max}
      disabled={disabled}
      onFocus={(e) => {
        e.currentTarget.type = 'date';
        if (typeof e.currentTarget.showPicker === 'function') {
          try {
            e.currentTarget.showPicker();
          } catch {
            // Ignore if browser blocks programmatic showPicker
          }
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.value) {
          e.currentTarget.type = 'text';
        }
      }}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        'w-full rounded-lg border border-[#3F3F46] bg-[#0A0A0A] px-3 py-2 text-xs text-white placeholder-[#52525B] [color-scheme:dark] focus:border-[#FACC15] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
    />
  );
}
