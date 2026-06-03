import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type CurrencyCode = 'IDR' | 'USD' | 'EUR' | 'SGD' | 'MYR' | 'JPY' | 'CNY';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  locale: string;
  name: string;
  exchangeRate: number; // rate from IDR
}

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  IDR: { code: 'IDR', symbol: 'Rp',  locale: 'id-ID', name: 'Rupiah Indonesia',  exchangeRate: 1 },
  USD: { code: 'USD', symbol: '$',   locale: 'en-US', name: 'US Dollar',         exchangeRate: 0.000063 },
  EUR: { code: 'EUR', symbol: '€',   locale: 'de-DE', name: 'Euro',              exchangeRate: 0.000058 },
  SGD: { code: 'SGD', symbol: 'S$',  locale: 'en-SG', name: 'Singapore Dollar',  exchangeRate: 0.000085 },
  MYR: { code: 'MYR', symbol: 'RM',  locale: 'ms-MY', name: 'Malaysian Ringgit', exchangeRate: 0.00030 },
  JPY: { code: 'JPY', symbol: '¥',   locale: 'ja-JP', name: 'Japanese Yen',      exchangeRate: 0.0097 },
  CNY: { code: 'CNY', symbol: '¥',   locale: 'zh-CN', name: 'Chinese Yuan',      exchangeRate: 0.00046 },
};

interface CurrencyState {
  currency: CurrencyCode;
  setCurrency: (c: CurrencyCode) => void;
  format: (amountIDR: number, opts?: { compact?: boolean }) => string;
}

export const useCurrencyStore = create<CurrencyState>()(
  persist(
    (set, get) => ({
      currency: 'IDR',
      setCurrency: (c) => set({ currency: c }),
      format: (amountIDR, opts = {}) => {
        const cfg = CURRENCIES[get().currency];
        const converted = amountIDR * cfg.exchangeRate;
        const { compact } = opts;

        if (compact) {
          if (get().currency === 'IDR') {
            if (converted >= 1e9) return `${cfg.symbol}${(converted / 1e9).toFixed(1)}M`;
            if (converted >= 1e6) return `${cfg.symbol}${(converted / 1e6).toFixed(1)}jt`;
            if (converted >= 1e3) return `${cfg.symbol}${(converted / 1e3).toFixed(0)}rb`;
          } else {
            if (converted >= 1e6) return `${cfg.symbol}${(converted / 1e6).toFixed(1)}M`;
            if (converted >= 1e3) return `${cfg.symbol}${(converted / 1e3).toFixed(1)}K`;
          }
        }

        try {
          return new Intl.NumberFormat(cfg.locale, {
            style: 'currency',
            currency: cfg.code,
            maximumFractionDigits: cfg.code === 'IDR' ? 0 : 2,
          }).format(converted);
        } catch {
          return `${cfg.symbol}${converted.toLocaleString(cfg.locale)}`;
        }
      },
    }),
    { name: 'erp-currency' }
  )
);
