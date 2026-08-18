import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format } from 'date-fns';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-QA', {
    style: 'currency',
    currency: 'QAR',
    minimumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(dateStr: string) {
  try {
    return format(new Date(dateStr), 'MMM dd, yyyy');
  } catch (e) {
    return dateStr;
  }
}
