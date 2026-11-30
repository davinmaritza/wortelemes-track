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
 * Bangun URL WhatsApp dengan pesan terformat; kembalikan null jika nomor belum diatur.
 */
export function buildWhatsAppOrderUrl(message: string): string | null {
  const phone = getStoredWhatsAppNumber().replace(/[^0-9]/g, '');
  if (!phone) return null;
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
