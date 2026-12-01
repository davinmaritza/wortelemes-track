import { getStoredWhatsAppNumber } from '@/lib/storage/profileStorage';

/**
 * Format angka menjadi mata uang Rupiah tanpa desimal.
 */
export function formatRupiah(val: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(val);
}

/**
 * Build a WhatsApp URL with a formatted message; return null when no number is configured.
 */
export function buildWhatsAppOrderUrl(message: string): string | null {
  const phone = getStoredWhatsAppNumber().replace(/[^0-9]/g, '');
  if (!phone) return null;
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
