import type { ProfileDataItem, ProfileDataSpace, ProfileDataValue, ProfileDataWarning, ProfileDataWritten } from './index.js';

export interface BeautyGoServerOptions {
  /** Her secret key (`bgs_…`). On your server only: never in a page, never in a URL. */
  secretKey: string;
  baseUrl?: string;
  fetch?: typeof fetch;
  /** Called for each warning instead of `console.warn`. */
  onWarning?: (warning: ProfileDataWarning) => void;
}
/** A photo of her portfolio, as the server client returns it. */
export interface PortfolioMedia {
  id: string;
  url: string;
  description: string | null;
  serviceIds: string[];
}
/** Her portfolio limit: it depends on her plan (Free 10, Essentiel 30, Boost 60, Studio 150). */
export interface PortfolioQuota {
  limit: number;
  used: number;
  plan: 'free' | 'essentiel' | 'boost' | 'studio' | string;
  /** `false` at or above her limit: remove photos, or she changes plan. */
  canAdd: boolean;
}
export type PortfolioContentType = 'image/jpeg' | 'image/png' | 'image/webp' | 'image/heic' | 'image/heif' | 'image/gif';

export interface BeautyGoServer {
  /** Her portfolio: add and remove. Her photo library is private: the SDK never sees it. */
  portfolio: {
    list(): Promise<{ items: PortfolioMedia[]; quota: PortfolioQuota | null }>;
    quota(): Promise<PortfolioQuota>;
    /**
     * Throws a `BeautyGoError` with code `quota_du_portfolio_atteint` (409) and `limit`, `used`,
     * `plan` when her plan's limit is reached.
     */
    upload(
      file: Uint8Array | ArrayBuffer | Blob,
      options?: { contentType?: PortfolioContentType; description?: string; serviceIds?: string[] },
    ): Promise<PortfolioMedia>;
    remove(mediaId: string): Promise<boolean>;
  };
  profile: {
    data: {
      read(): Promise<Record<string, ProfileDataValue>>;
      read(key: null | undefined, options?: { space?: ProfileDataSpace }): Promise<Record<string, ProfileDataValue>>;
      read(key: string): Promise<ProfileDataValue | undefined>;
      list(options?: { space?: ProfileDataSpace }): Promise<ProfileDataItem[]>;
      write(
        key: string,
        value: ProfileDataValue,
        options: { space: ProfileDataSpace; ifVersion?: number; onlyIfAbsent?: boolean },
      ): Promise<ProfileDataWritten>;
      remove(key: string, options?: { ifVersion?: number }): Promise<boolean>;
    };
  };
}
/** Server-side only: refuses to run in a browser. */
export function createBeautyGoServer(options: BeautyGoServerOptions): BeautyGoServer;

// ── Helpers every website ends up writing (pure functions) ──────────────────

/** Today at the venue, `YYYY-MM-DD`. Pass the site (its `provider.timezone`) or a time zone name. */
export function venueDay(siteOrTimeZone: Site | string | null | undefined, now?: Date): string;

export interface OpeningStatus {
  open: boolean;
  /** When open: the end of the current range, `HH:MM`. */
  closesAt: string | null;
  /** When closed: the next opening, `HH:MM`. `null` when she is closed all week. */
  opensAt: string | null;
  /** 0 = later today, 1 = tomorrow… */
  opensInDays: number | null;
  opensOn: Weekday | null;
}
/** Is she open right now? Pass `{ timeZone: site.provider.timezone }`. `null` when there is no schedule. */
export function openingStatus(hours: Hours | null | undefined, options?: { timeZone?: string | null; now?: Date }): OpeningStatus | null;

/** The first free slot of a `slots()` answer (one day or a range). */
export function nextSlot(answer: DaySlots | RangeSlots | null | undefined): { date: string | null; slot: Slot } | null;

/** The portfolio photos that show this service. */
export function photosOf(site: Site, serviceId: string): Site['portfolio'];
/** The shop products that go with this service. */
export function productsOf(site: Site, serviceId: string): Product[];
/** The offers that apply to this service: those on every service, and those limited to it. */
export function offersOf(site: Site, serviceId: string): Offer[];
/** Where she works, all services together: at a venue, at the client's, or both. */
export function venues(site: Site | null | undefined): { salon: boolean; home: boolean };

/** What a service costs. `fixed` false: write "from min to max". `null` when no price is set. */
export function priceOf(service: Service): { fixed: boolean; min: number; max: number; currency: string | null } | null;
/** How long a service takes, in minutes. */
export function durationOf(service: Service): { fixed: boolean; min: number; max: number } | null;
/** `45 €`, `12,90 €`, `5 000 F CFA`: the currency's own decimals, none when the amount is whole. */
export function formatPrice(amount: number | null | undefined, currency?: string | null, locale?: Locale | string): string;
/** `45 min`, `1 h`, `1 h 30`. */
export function formatDuration(minutes: number | null | undefined): string;
