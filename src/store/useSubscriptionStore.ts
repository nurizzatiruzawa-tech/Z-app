import { create } from 'zustand';
import { Platform } from 'react-native';
import {
  CURRENCIES,
  getCurrencySymbol,
  formatCurrency,
  CurrencyOption,
} from '@/utils/currency';
import {
  getSubscriptions as fetchSubsApi,
  addSubscription as addSubApi,
  updateSubscription as updateSubApi,
  toggleSubscription as toggleSubApi,
  deleteSubscription as deleteSubApi,
  getStoredToken,
  getStoredUser,
} from '@/services/services';

export { CURRENCIES, getCurrencySymbol, formatCurrency, CurrencyOption };

export interface SubscriptionItem {
  id: number | string;
  userId: string;
  name: string;
  price: number;
  currency: string;
  category: string;
  billingCycle: 'monthly' | 'yearly' | 'weekly';
  renewalDate: string; // YYYY-MM-DD
  daysLeft: number;
  isActive: boolean;
  remindDaysBefore: number;
  paymentMethod?: string;
  cardColor: string;
  iconColor: string;
  logoType?: 'adobe' | 'spotify' | 'notion' | 'dropbox' | 'openai' | 'medium' | 'generic';
  notes?: string | null;
}

export const SUBSCRIPTION_CATEGORIES = [
  { id: 'All', label: 'All', color: '#F1654C' },
  { id: 'Design', label: 'Design', color: '#F7D267' },
  { id: 'Productivity', label: 'Productivity', color: '#BFDCF6' },
  { id: 'AI & Tech', label: 'AI & Tech', color: '#10B981' },
  { id: 'Music', label: 'Music', color: '#22c55e' },
  { id: 'Cloud', label: 'Cloud', color: '#38bdf8' },
  { id: 'Entertainment', label: 'Entertainment', color: '#f87171' },
] as const;

export const POPULAR_PRESETS = [
  {
    name: 'Netflix',
    price: 15.49,
    currency: 'MYR',
    category: 'Entertainment',
    billingCycle: 'monthly' as const,
    renewalDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
    remindDaysBefore: 3,
    paymentMethod: 'Mastercard •••• 8821',
    iconColor: '#E50914',
    cardColor: '#FEE2E2',
    notes: 'Premium 4K streaming plan',
  },
  {
    name: 'Spotify',
    price: 5.99,
    currency: 'MYR',
    category: 'Music',
    billingCycle: 'monthly' as const,
    renewalDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
    remindDaysBefore: 2,
    paymentMethod: 'Apple Pay',
    iconColor: '#1DB954',
    cardColor: '#D7F0DC',
    notes: 'Student Premium subscription',
  },
  {
    name: 'Adobe Creative Cloud',
    price: 77.49,
    currency: 'MYR',
    category: 'Design',
    billingCycle: 'monthly' as const,
    renewalDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
    remindDaysBefore: 3,
    paymentMethod: 'Mastercard •••• 8821',
    iconColor: '#000000',
    cardColor: '#F7D267',
    notes: 'All Apps photography & design suite',
  },
  {
    name: 'Open AI',
    price: 42.25,
    currency: 'MYR',
    category: 'Productivity',
    billingCycle: 'monthly' as const,
    renewalDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
    remindDaysBefore: 3,
    paymentMethod: 'Visa •••• 4242',
    iconColor: '#0f172a',
    cardColor: '#BFDCF6',
    notes: 'ChatGPT Plus & API usage credits',
  },
  {
    name: 'Notion',
    price: 12.0,
    currency: 'MYR',
    category: 'Productivity',
    billingCycle: 'monthly' as const,
    renewalDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
    remindDaysBefore: 2,
    paymentMethod: 'Visa •••• 4242',
    iconColor: '#000000',
    cardColor: '#EFE8DE',
    notes: 'Workspace Plus plan',
  },
  {
    name: 'Dropbox',
    price: 10.0,
    currency: 'MYR',
    category: 'Cloud',
    billingCycle: 'monthly' as const,
    renewalDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
    remindDaysBefore: 5,
    paymentMethod: 'Google Pay',
    iconColor: '#0061FF',
    cardColor: '#D8E8F8',
    notes: 'Cloud backup storage',
  },
];

export const PAYMENT_METHODS = [
  'Visa •••• 4242',
  'Mastercard •••• 8821',
  'Apple Pay',
  'Google Pay',
  'PayPal',
  'FPX / Online Banking',
  'Cash / Debit',
] as const;

export type SubscriptionItemInput = Omit<
  SubscriptionItem,
  'id' | 'userId' | 'isActive' | 'daysLeft' | 'cardColor'
> & {
  isActive?: boolean;
  daysLeft?: number;
  cardColor?: string;
  paymentMethod?: string;
};

interface SubscriptionState {
  subscriptions: SubscriptionItem[];
  selectedCategory: string;
  searchQuery: string;
  activeFilter: 'all' | 'active' | 'inactive';
  currency: string;
  isLoading: boolean;
  error: string | null;

  setSelectedCategory: (category: string) => void;
  setSearchQuery: (query: string) => void;
  setActiveFilter: (filter: 'all' | 'active' | 'inactive') => void;
  setCurrency: (currency: string) => void;
  initCurrency: () => Promise<void>;
  clearSubscriptions: () => void;

  fetchSubscriptions: (userId?: string) => Promise<void>;
  addSubscription: (
    item: SubscriptionItemInput,
    userId?: string
  ) => Promise<void>;
  updateSubscription: (id: number | string, item: Partial<SubscriptionItem>) => Promise<void>;
  deleteSubscription: (id: number | string) => Promise<void>;
  toggleActive: (id: number | string) => Promise<void>;

  getTotalMonthlySpend: () => number;
  getTotalYearlySpend: () => number;
  getActiveCount: () => number;
}

const STORAGE_CURRENCY_KEY = 'recurly_preferred_currency';

function resolveLogoType(name: string): SubscriptionItem['logoType'] {
  const lower = name.toLowerCase();
  if (lower.includes('adobe')) return 'adobe';
  if (lower.includes('spotify')) return 'spotify';
  if (lower.includes('notion')) return 'notion';
  if (lower.includes('dropbox')) return 'dropbox';
  if (lower.includes('open') || lower.includes('chatgpt') || lower.includes('gpt')) return 'openai';
  if (lower.includes('medium')) return 'medium';
  return 'generic';
}

const PASTEL_PALETTE = ['#F7D267', '#BFDCF6', '#C4E4D8', '#D7F0DC', '#EFE8DE', '#D8E8F8', '#FEE2E2'];

function isLightHex(hex?: string): boolean {
  if (!hex || !hex.startsWith('#') || (hex.length !== 7 && hex.length !== 4)) return false;
  let r = 0, g = 0, b = 0;
  if (hex.length === 4) {
    r = parseInt(hex[1] + hex[1], 16);
    g = parseInt(hex[2] + hex[2], 16);
    b = parseInt(hex[3] + hex[3], 16);
  } else {
    r = parseInt(hex.slice(1, 3), 16);
    g = parseInt(hex.slice(3, 5), 16);
    b = parseInt(hex.slice(5, 7), 16);
  }
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.72;
}

function resolveCardColor(category: string, name: string, rawColor?: string): string {
  if (rawColor && isLightHex(rawColor)) {
    return rawColor;
  }
  const lower = name.toLowerCase();
  if (lower.includes('adobe')) return '#F7D267';
  if (lower.includes('open') || lower.includes('chatgpt')) return '#D7F0DC';
  if (lower.includes('medium')) return '#C4E4D8';
  if (lower.includes('spotify')) return '#D7F0DC';
  if (lower.includes('notion')) return '#EFE8DE';
  if (lower.includes('dropbox') || lower.includes('icloud') || lower.includes('google')) return '#D8E8F8';
  if (lower.includes('netflix') || lower.includes('youtube')) return '#FEE2E2';
  if (lower.includes('canva') || lower.includes('figma')) return '#E0E7FF';
  if (lower.includes('claude')) return '#FEF3C7';
  const catLower = (category || '').toLowerCase();
  if (catLower.includes('design')) return '#F7D267';
  if (catLower.includes('entertainment')) return '#FEE2E2';
  if (catLower.includes('cloud')) return '#D8E8F8';
  if (catLower.includes('music')) return '#D7F0DC';
  return PASTEL_PALETTE[name.length % PASTEL_PALETTE.length];
}

function calculateDaysLeft(renewalDateStr?: string): number {
  if (!renewalDateStr) return 30;
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(renewalDateStr);
    target.setHours(0, 0, 0, 0);
    const diffMs = target.getTime() - today.getTime();
    const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    return days >= 0 ? days : 0;
  } catch {
    return 30;
  }
}

export const useSubscriptionStore = create<SubscriptionState>((set, get) => ({
  subscriptions: [], // Zero dummy data — starts clean for every new user
  selectedCategory: 'All',
  searchQuery: '',
  activeFilter: 'all',
  currency: 'MYR',
  isLoading: false,
  error: null,

  setSelectedCategory: (category) => set({ selectedCategory: category }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setActiveFilter: (filter) => set({ activeFilter: filter }),
  clearSubscriptions: () =>
    set({
      subscriptions: [],
      selectedCategory: 'All',
      searchQuery: '',
      activeFilter: 'all',
      error: null,
      isLoading: false,
    }),

  setCurrency: (currency) => {
    set({ currency });
    try {
      if (Platform.OS !== 'web') {
        import('expo-secure-store').then((SecureStore) => {
          SecureStore.setItemAsync(STORAGE_CURRENCY_KEY, currency).catch(() => {});
        }).catch(() => {});
      } else if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(STORAGE_CURRENCY_KEY, currency);
      }
    } catch {
      // Ignored
    }
  },

  initCurrency: async () => {
    try {
      if (Platform.OS !== 'web') {
        const SecureStore = await import('expo-secure-store');
        const saved = await SecureStore.getItemAsync(STORAGE_CURRENCY_KEY);
        if (saved) {
          set({ currency: saved });
        }
      } else if (typeof window !== 'undefined' && window.localStorage) {
        const saved = window.localStorage.getItem(STORAGE_CURRENCY_KEY);
        if (saved) {
          set({ currency: saved });
        }
      }
    } catch {
      // Ignored
    }
  },

  // Muat turun senarai subscriptions sebenar daripada pangkalan data Laravel (MySQL) via Axios
  fetchSubscriptions: async (userId) => {
    const storedUser = await getStoredUser();
    const resolvedUserId = userId || (storedUser?.id ? String(storedUser.id) : undefined);

    if (resolvedUserId === 'demo_user') {
      set({ isLoading: false, error: null });
      return;
    }

    const token = await getStoredToken();
    if (!token) {
      set({ subscriptions: [], isLoading: false, error: null });
      return;
    }

    set({ isLoading: true, error: null });
    try {
      const data = await fetchSubsApi();
      if (Array.isArray(data)) {
        const parsed: SubscriptionItem[] = data.map((d: any) => {
          const subName = d.name || 'Subscription';
          const subCat = d.category || 'Entertainment';
          const renewal = d.renewal_date || d.next_billing_date || d.renewalDate || new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0];
          return {
            id: d.id,
            userId: d.user_id ? String(d.user_id) : (resolvedUserId || 'active_user'),
            name: subName,
            price: typeof d.price === 'string' ? parseFloat(d.price) : Number(d.price) || 0,
            currency: d.currency || get().currency || 'MYR',
            category: subCat,
            billingCycle: (d.billing_cycle || d.billingCycle || 'monthly') as any,
            renewalDate: renewal,
            daysLeft: typeof d.days_left === 'number' ? d.days_left : (typeof d.daysLeft === 'number' ? d.daysLeft : calculateDaysLeft(renewal)),
            isActive: d.is_active !== undefined ? Boolean(d.is_active) : (d.isActive !== undefined ? Boolean(d.isActive) : true),
            remindDaysBefore: d.remind_days_before || d.remindDaysBefore || 3,
            paymentMethod: d.payment_method || d.paymentMethod || 'Visa •••• 4242',
            cardColor: resolveCardColor(subCat, subName, d.card_color),
            iconColor: d.icon_color || d.iconColor || '#0f172a',
            logoType: (d.logo_type && d.logo_type !== 'generic') ? d.logo_type : resolveLogoType(subName),
            notes: d.notes || null,
          };
        });
        set({ subscriptions: parsed, isLoading: false, error: null });
        return;
      }
      set({ subscriptions: [], isLoading: false });
    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 401) {
        set({
          subscriptions: [],
          isLoading: false,
          error: 'Sesi log masuk telah tamat. Sila Sign Out dan Sign In semula.',
        });
        return;
      }
      console.warn('Axios fetchSubscriptions failed:', err.message);
      set({ isLoading: false, error: err.message || 'Gagal memuatkan langganan dari server.' });
    }
  },

  // Tambah subscription terus ke pangkalan data Laravel via Axios
  addSubscription: async (item, userId = 'active_user') => {
    const tempId = Date.now();
    const cardColor = resolveCardColor(item.category, item.name, item.cardColor);
    const logoType = item.logoType || resolveLogoType(item.name);

    const newSub: SubscriptionItem = {
      ...item,
      id: tempId,
      userId,
      isActive: item.isActive ?? true,
      daysLeft: item.daysLeft ?? calculateDaysLeft(item.renewalDate),
      paymentMethod: item.paymentMethod || 'Visa •••• 4242',
      cardColor,
      iconColor: item.iconColor || '#0f172a',
      logoType,
    };

    set((state) => ({
      subscriptions: [newSub, ...state.subscriptions],
    }));

    const token = await getStoredToken();
    if (!token || userId === 'demo_user') {
      return;
    }

    try {
      const payload = {
        name: item.name,
        price: item.price,
        currency: item.currency || get().currency || 'MYR',
        category: item.category,
        billing_cycle: item.billingCycle,
        renewal_date: item.renewalDate,
        is_active: item.isActive ?? true,
        remind_days_before: item.remindDaysBefore || 3,
        payment_method: item.paymentMethod || 'Visa •••• 4242',
        card_color: cardColor,
        icon_color: newSub.iconColor,
        logo_type: logoType,
        notes: item.notes || null,
      };
      const created = await addSubApi(payload);
      if (created && created.id) {
        set((state) => ({
          subscriptions: state.subscriptions.map((s) =>
            s.id === tempId ? { ...s, id: created.id } : s
          ),
        }));
      }
    } catch (err) {
      console.warn('Axios addSubscription server sync error:', err);
    }
  },

  // Kemaskini subscription dalam database Laravel via Axios
  updateSubscription: async (id, updatedFields) => {
    set((state) => ({
      subscriptions: state.subscriptions.map((s) =>
        s.id === id ? { ...s, ...updatedFields } : s
      ),
    }));

    const token = await getStoredToken();
    if (!token) return;

    try {
      const payload: any = { ...updatedFields };
      if (updatedFields.billingCycle) payload.billing_cycle = updatedFields.billingCycle;
      if (updatedFields.renewalDate) payload.renewal_date = updatedFields.renewalDate;
      if (updatedFields.isActive !== undefined) payload.is_active = updatedFields.isActive;
      if (updatedFields.paymentMethod) payload.payment_method = updatedFields.paymentMethod;
      if (updatedFields.cardColor) payload.card_color = updatedFields.cardColor;
      if (updatedFields.iconColor) payload.icon_color = updatedFields.iconColor;
      if (updatedFields.logoType) payload.logo_type = updatedFields.logoType;
      await updateSubApi(id, payload);
    } catch (err) {
      console.warn('Axios updateSubscription server sync error:', err);
    }
  },

  // Padam subscription dari database Laravel via Axios
  deleteSubscription: async (id) => {
    set((state) => ({
      subscriptions: state.subscriptions.filter((s) => s.id !== id),
    }));

    const token = await getStoredToken();
    if (!token) return;

    try {
      await deleteSubApi(id);
    } catch (err) {
      console.warn('Axios deleteSubscription server sync error:', err);
    }
  },

  // Toggle status aktif / tidak aktif via Axios
  toggleActive: async (id) => {
    const sub = get().subscriptions.find((s) => s.id === id);
    if (!sub) return;
    const newStatus = !sub.isActive;

    set((state) => ({
      subscriptions: state.subscriptions.map((s) =>
        s.id === id ? { ...s, isActive: newStatus } : s
      ),
    }));

    const token = await getStoredToken();
    if (!token) return;

    try {
      await toggleSubApi(id);
    } catch (err) {
      console.warn('Axios toggleActive server sync error:', err);
    }
  },

  getTotalMonthlySpend: () => {
    const { subscriptions } = get();
    return subscriptions
      .filter((s) => s.isActive)
      .reduce((total, s) => {
        if (s.billingCycle === 'yearly') {
          return total + s.price / 12;
        } else if (s.billingCycle === 'weekly') {
          return total + s.price * 4.33;
        }
        return total + s.price;
      }, 0);
  },

  getTotalYearlySpend: () => {
    return get().getTotalMonthlySpend() * 12;
  },

  getActiveCount: () => {
    return get().subscriptions.filter((s) => s.isActive).length;
  },
}));
