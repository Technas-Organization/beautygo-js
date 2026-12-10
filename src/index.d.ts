/** The languages BeautyGo answers in. */
export type Locale = 'fr' | 'en' | 'pt' | 'es' | 'de' | 'it';
/** The same list at run time, e.g. to build a language menu. */
export const LOCALES: readonly Locale[];

/** The parts of `site()` a page can ask for alone: `site({ only: ['reviews'] })`. */
export type SitePart = 'services' | 'portfolio' | 'reviews' | 'products' | 'offers';
export const SITE_PARTS: readonly SitePart[];
/**
 * The language to ask for, from whatever a browser or a visitor gives you:
 * `resolveLocale(navigator.languages)`, `resolveLocale('pt-BR')` gives `'pt'`.
 * Returns `fallback` (French by default) when none of them is served.
 */
export function resolveLocale(input: string | readonly string[] | null | undefined, fallback?: Locale): Locale;

export interface BeautyGoOptions {
  /** Your site key. It starts with `bgo_pk_`. Public: safe in browser code. */
  key: string;
  baseUrl?: string;
  /**
   * The language of translated fields (names, labels, offers). One of `LOCALES`;
   * a browser tag such as `pt-BR` is accepted and read as `pt`, anything else as French.
   */
  locale?: Locale;
  /**
   * How many times a busy API (429) or a network hiccup is asked again before the error
   * reaches you. Default 2; 0 turns it off.
   */
  retries?: number;
  fetch?: typeof fetch;
  /**
   * How the sentences BeautyGo writes for you (the offers) address your clients:
   * `formal` ("à votre 3ᵉ visite", "Ihrem", "su"), the default, or `informal` ("à ta 3ᵉ visite").
   * Pick the one your own texts use.
   */
  register?: Register;
}

export type Register = 'formal' | 'informal';

export type Weekday = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';
/** Where a service takes place: at the client's (`home`), at the salon, or at the professional's own place. */
export type ServiceLocation = 'home' | 'salon' | 'stylist_home';
export type SocialPlatform =
  | 'instagram' | 'tiktok' | 'facebook' | 'youtube' | 'snapchat' | 'whatsapp' | 'pinterest' | 'linkedin' | 'x' | 'website';

export interface TeamMember {
  name: string | null;
  username: string | null;
  photo_url: string | null;
  rating: { average: number | null; count: number | null };
  /** The salon services she does: ids from `site.services[].id`. */
  service_ids: string[];
}

export interface Provider {
  /** `pro` (one professional) or `salon` (a team). */
  type: 'pro' | 'salon';
  name: string | null;
  display_name: string | null;
  business_name: string | null;
  username: string | null;
  bio: string | null;
  photo_url: string | null;
  cover_url: string | null;
  city: string | null;
  country_code: string | null;
  languages: string[];
  categories: string[];
  /** Her social pages, as addresses. `socials` says which network each one is. */
  social_links: string[];
  /** Her social pages with their network, ready for an icon. */
  socials: { platform: SocialPlatform | (string & {}); url: string }[];
  /** The venue's time zone (IANA, e.g. `Europe/Paris`): "today" and "open now" are read there. */
  timezone: string | null;
  rating: { average: number | null; count: number | null };
  /** Only when the professional (or the salon) chose to show the address. */
  address: string | null;
  /**
   * Where to put her on a map: exactly what BeautyGo's own map shows a visitor.
   * `precise` is true only for a salon whose address is shown; otherwise the point is the
   * centre of her area (about 1 km): draw an area, not a pin. Phone and e-mail are never public.
   */
  location: {
    precise: boolean;
    latitude: number | null;
    longitude: number | null;
    city: string | null;
    country_code: string | null;
  };
  /** Her page in BeautyGo: reviews, all her services, "Contact". */
  profile_url: string;
  /** Her page opened on her reviews. `null` when she has none yet. */
  reviews_url: string | null;
  /**
   * Your "Write to her" button: her page in BeautyGo with the conversation open (the visitor signs
   * in first if she has no account). A salon: its own conversation, `null` until it is published.
   */
  contact_url: string | null;
  /** Salons only: who takes appointments there. */
  team?: TeamMember[];
}

export interface Service {
  id: string;
  name: string | null;
  description: string | null;
  category: string | null;
  sub_category: string | null;
  /** The category and sub-category, written in the language you asked for. */
  category_label: string | null;
  sub_category_label: string | null;
  /** The first portfolio photo that shows this service, `null` when there is none. */
  photo_url: string | null;
  /** `fixed`: read `price`. `range`: write "from price_min to price_max" (see `priceOf`). */
  pricing_type: 'fixed' | 'range' | null;
  /** The price when it is fixed, `null` for a range. */
  price: number | null;
  price_min: number | null;
  price_max: number | null;
  /** ISO code, e.g. `EUR`, `XOF`. */
  currency: string | null;
  duration_minutes: number | null;
  duration_min_minutes: number | null;
  duration_max_minutes: number | null;
  deposit_required: boolean | null;
  /** Where it takes place: `home` (at the client's), `salon`, `stylist_home`. See `venues(site)`. */
  location_options: ServiceLocation[] | null;
  /** Opens the booking flow on this service. `null` when booking is closed. */
  booking_url: string | null;
}

/** A product of her shop, as BeautyGo sells it. */
export interface Product {
  id: string;
  name: string;
  brand: string | null;
  description: string | null;
  /** Net content as written on the product, e.g. `150 ml`. */
  size: string | null;
  category: string | null;
  /** The category, written in the language you asked for. `null` when BeautyGo has no label for it. */
  category_label: string | null;
  /** The selling price, in `currency`. */
  price: number | null;
  /** ISO code, e.g. `EUR`, `XOF`. */
  currency: string | null;
  photo_url: string | null;
  photos: string[];
  /** For sale and in stock right now. */
  available: boolean;
  /** The most one order can take (stock when it is tracked, 99 otherwise). 0 when not available. */
  max_quantity: number;
  /** The services it is used for (ids from `services`). */
  service_ids: string[];
  /** Opens this product in BeautyGo (the app if installed, the web otherwise). */
  product_url: string;
}

export interface Review {
  rating: number | null;
  comment: string | null;
  client_name: string | null;
  service_name: string | null;
  response: string | null;
  created_at: string | null;
  /** True for a sample review of the demo salon: its text starts with "Example review:" in its language. Never counted in any rating. */
  exemple?: boolean | null;
  /** Salon only: the team member the review is about (`provider.team[].username`); `null` for a pro. */
  team_member?: string | null;
}

/** An offer of hers (or of the salon), as her clients read it in BeautyGo. */
export interface Offer {
  id: string;
  /**
   * `loyalty` (a visit tier), `referral` (a friend she refers), `off_peak` (quiet hours),
   * `last_minute`, `group` (come with friends), `first_visit`, `winback`, `regulars`,
   * `happy_hour` (a fixed price at set hours). New kinds may be added: show `title` for any.
   */
  type: OfferType | (string & {});
  /** The promise, in the visitor's language, e.g. "−10 % à ta 3ᵉ visite". */
  title: string;
  /** The same promise with her name, for a sentence. */
  sentence: string;
  /** Up to three lines: when it applies ("Mardi, de 9 h à 12 h", the next tier…). */
  conditions: string[];
  /** The highest discount a client can get, for a badge. `null` when it is not a percentage. */
  percent: number | null;
  /** ISO date when the offer ends, `null` when it has no end. */
  valid_until: string | null;
  /** The services it is limited to (ids from `services`); empty = all of them. */
  service_ids: string[];
  /**
   * Where BeautyGo takes over, already on the right screen: the booking flow of the first service the
   * offer is limited to, or the "refer a friend" screen for a referral. For an offer on every service
   * it is her general booking page: prefer letting the visitor choose a service on your own site
   * (`offersOf`, `slots`), then `bookingUrl({ serviceId, slot })`. `null` when booking is closed.
   */
  booking_url: string | null;
}

export type OfferType =
  | 'loyalty' | 'referral' | 'off_peak' | 'last_minute' | 'group' | 'first_visit' | 'winback' | 'regulars' | 'happy_hour';

/** What `site({ only })` returns: the parts asked for, and what every page needs. */
export type PartialSite<P extends SitePart> = Pick<Site, 'api_version' | 'provider' | 'gift_card' | 'booking' | 'payment_methods' | P | (P extends 'products' ? 'shop' : never)>;

/**
 * A way to pay that the pro set up on her OWN account (her Stripe, later others).
 * The money goes to her: BeautyGo does not hold it. Only the name is given, never an account.
 */
export interface PaymentMethod {
  id: string;
  type: 'moyen_de_la_pro' | string;
  /** The name she chose, shown to the client as is (40 characters at most). */
  name: string;
  /** Who collects the money: `provider` = the pro herself. Say so next to the name. */
  collected_by: 'provider' | 'beautygo' | string;
}

export interface Site {
  api_version: 'v1';
  provider: Provider;
  services: Service[];
  /** `service_ids`: the services a photo shows (ids from `services`). */
  portfolio: { url: string; description?: string | null; service_ids?: string[] }[];
  reviews: Review[];
  /** Her products for sale. Salons: the products of the team. Empty when the shop is off or paused. */
  products: Product[];
  shop: {
    available: boolean;
    /** Where `checkoutUrl()` sends the visitor (it adds the cart). `null` when nothing is for sale. */
    cart_url: string | null;
  };
  booking: {
    available: boolean;
    /** Why booking is closed: `paused` (taking a break) or `closed` (the plan no longer covers it). `null` when open. */
    reason: 'paused' | 'closed' | null;
    /** The booking flow, opened on the choice of the service (`bookingUrl()` without a service). */
    url: string | null;
  };
  /** Her current offers (loyalty, quiet hours, referral…). Empty while she is paused. Managed in BeautyGo only. */
  offers: Offer[];
  /** Her "Offer a service" page: a gift card paid in BeautyGo, booked later by the person who receives it. */
  /**
   * Her own ways to pay (empty: none). ABSENT when BeautyGo could not read them:
   * unknown is not "none", so keep what you showed before. `paymentMethods(site)` reads it.
   */
  payment_methods?: PaymentMethod[];
  gift_card: {
    available: boolean;
    /** Why it is not on sale: `not_payable` (she does not take online payments), `inactive`, `no_priceable_service`, `not_offered`. */
    reason: 'not_payable' | 'inactive' | 'no_priceable_service' | 'not_offered' | string | null;
    url: string | null;
  };
}

export interface Slot {
  date?: string;
  start_time: string;
  /** At a salon, when the first free team member would finish. */
  end_time: string | null;
  /** With the venue's UTC offset, e.g. `2026-12-01T09:00:00+01:00`. */
  start_at?: string;
  end_at?: string;
  /** The quiet-hours or last-minute discount BeautyGo applies on this slot (e.g. `15`), `null` when none. */
  discount_percent?: number | null;
}

export interface DayHours {
  /** False: closed that day, whatever `ranges` says. */
  enabled: boolean;
  /** Opening ranges, `HH:MM`, e.g. morning and afternoon. */
  ranges: { start: string; end: string }[];
}

export interface Hours {
  api_version: 'v1';
  schedule: Partial<Record<Weekday, DayHours>>;
  slot_duration_minutes: number | null;
}

/** At a salon, `serviceId` is required: slots depend on who does the service. */
export type SlotsQuery =
  /** The next days from today at the venue, 1 to 31: the usual case. */
  | { days: number; serviceId?: string }
  | { date: string | Date; serviceId?: string }
  | { from: string | Date; to: string | Date; serviceId?: string };

export interface DaySlots { api_version: 'v1'; date: string; slots: Slot[] }
export interface RangeSlots { api_version: 'v1'; days: { date: string; slots: Slot[] }[] }

/** A cart line, as `checkoutUrl()` and `bookingUrl({ products })` accept it. */
export type CartItems =
  | Cart
  | { id?: string; productId?: string; quantity?: number }[]
  | Record<string, number>;

export interface Cart {
  /** Each line with its product and quantity. */
  readonly items: { product: Product; quantity: number }[];
  /** Number of units. */
  readonly count: number;
  /** Totals per currency, rounded to the cent. */
  readonly totals: { currency: string; amount: number }[];
  lines(): { id: string; quantity: number }[];
  quantityOf(productId: string): number;
  /** Returns the quantity now in the cart (bounded by `max_quantity`), 0 when it cannot be bought. */
  add(productId: string, quantity?: number): number;
  /** Sets the quantity (0 removes it). Returns the quantity kept. */
  set(productId: string, quantity: number): number;
  remove(productId: string): void;
  clear(): void;
  /** Re-bounds the cart on fresh data from `site()`. */
  refresh(site: Site): Cart;
  /** Called after every change. Returns a function that stops listening. */
  subscribe(listener: (cart: Cart) => void): () => void;
  /** The "Pay" address for this cart. */
  checkoutUrl(options?: CheckoutOptions): string | null;
}

/** Where the appointment takes place: at her salon (or her own place), or at the client's home. */
export type Venue = 'salon' | 'home';

export interface BookingOptions {
  /** Opens the booking flow on this service. Without it, on the choice of the service. */
  serviceId?: string;
  /** A slot from `slots()`: its day and time are preselected. */
  slot?: Slot;
  /** Preselects where, when the service takes place there (see `venues()`). Ignored for a salon. */
  venue?: Venue;
  /** Products on the same appointment (a professional only). */
  products?: CartItems;
}

export interface CheckoutOptions {
  /** A professional only: book this service with the products, on the same appointment. */
  serviceId?: string;
  slot?: Slot;
  venue?: Venue;
}

export interface CartOptions {
  /** Where the cart survives a reload. Default: `localStorage` in a browser, nothing on a server. */
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null;
  storageKey?: string;
}

/** One of BeautyGo's page models. */
export type Model =
  | 'azur' | 'lumiere' | 'soiree' | 'jardin' | 'affiche' | 'atelier' | 'ruban' | 'galerie' | 'carnet' | 'vitrine' | 'scene';

export declare const MODELS: readonly Model[];

/** What `page()` returns: put `css` in a `<style>`, `html` in your page, the rest in your `<head>`. */
export interface ReadyPage {
  /** The model that was rendered. */
  model: Model;
  /** Every model you can ask for. */
  models: Model[];
  /** The language of the page (one of `LOCALES`). */
  lang: Locale;
  /** Plain text, for your `<title>` and meta description. */
  title: string;
  description: string;
  /** `index, follow`, or `noindex, follow` while she is paused or hidden from the web. */
  robots: string;
  themeColor: string | null;
  /** The sharing image and the icon (her photos, else BeautyGo's). */
  image: string | null;
  icon: string | null;
  /** The schema.org JSON, as text, for a `<script type="application/ld+json">`. `null` while she is paused. */
  jsonLd: string | null;
  /** One stylesheet for the whole page. It styles `body` and `:root`: give the page its own route. */
  css: string;
  /** Header, sections and footer. No script, her texts already escaped: inject it as it is. */
  html: string;
}

export interface BeautyGo {
  /** The language asked for, `null` when none was given. */
  readonly locale: Locale | null;
  /** How the offers address your clients. */
  readonly register: Register;
  site(init?: RequestInit): Promise<Site>;
  /**
   * Only some parts of the page (plus `provider`, `gift_card` and `booking`; `shop` comes with `products`).
   * The others are absent, not empty. An unknown part throws a `TypeError`.
   */
  site<P extends SitePart>(options: RequestInit & { only: P[] }): Promise<PartialSite<P>>;
  /** The services, each with its price, duration, photo and booking link (`site().services`), read alone. */
  services(init?: RequestInit): Promise<Service[]>;
  /** The portfolio photos, with the services each one shows (`site().portfolio`), read alone. Adding photos is the server's `portfolio`. */
  photos(init?: RequestInit): Promise<Site['portfolio']>;
  /** The latest reviews (`site().reviews`), read alone. */
  reviews(init?: RequestInit): Promise<Review[]>;
  /** The products for sale (the same list as `site().products`), read alone. */
  products(init?: RequestInit): Promise<Product[]>;
  /** The current offers (`site().offers`), read alone. */
  offers(init?: RequestInit): Promise<Offer[]>;
  /** A professional's weekly hours. A salon answers `no_salon_hours`. */
  hours(init?: RequestInit): Promise<Hours>;
  /**
   * One of BeautyGo's page models, rendered for this professional, ready to drop into your page.
   * Without `model`: the one she published from the BeautyGo app. A salon answers `no_salon_page`.
   */
  page(options?: { model?: Model }, init?: RequestInit): Promise<ReadyPage>;
  slots(query: SlotsQuery, init?: RequestInit): Promise<DaySlots | RangeSlots>;
  /**
   * The address of your "Book" button. Without `serviceId`, BeautyGo opens the booking flow on the
   * choice of the service. `products`: add products to the appointment (a professional only).
   */
  bookingUrl(site: Site, options?: BookingOptions): string | null;
  /**
   * The address of "Offer this service": her gift card page, this service already chosen.
   * `null` when gift cards are not on sale (`site.gift_card.available`).
   */
  giftCardUrl(site: Site, options?: { serviceId?: string }): string | null;
  /**
   * Her own ways to pay, by name only. `[]` when she has none,
   * `null` when BeautyGo could not read them (unknown is not "none").
   */
  paymentMethods(site: Pick<Site, 'payment_methods'>): PaymentMethod[] | null;
  /**
   * The "Pay" address: BeautyGo opens the order with these products in it, prices and stock
   * read again there. The visitor's own BeautyGo cart is left as it is. `null` when nothing can be bought.
   */
  checkoutUrl(site: Site, items: CartItems, options?: CheckoutOptions): string | null;
  /** A cart kept on your website, bounded by stock. Nothing is sent until `checkoutUrl()`. */
  cart(site: Site, options?: CartOptions): Cart;
  /** Her profile data that she made PUBLIC. Read-only: the site key never writes. */
  profile: {
    data: {
      read(): Promise<Record<string, ProfileDataValue>>;
      read(key: string, init?: RequestInit): Promise<ProfileDataValue | undefined>;
    };
  };
}

export type BeautyGoErrorCode =
  | 'missing_key'
  | 'unknown_key'
  | 'origin_not_allowed'
  | 'site_not_found'
  | 'bad_request'
  | 'service_required'
  | 'no_salon_hours'
  | 'no_salon_page'
  | 'unknown_model'
  | 'unavailable'
  | 'rate_limited'
  | 'quota_du_portfolio_atteint'
  | 'portfolio_closed'
  | 'secret_key_required'
  | 'secret_key_in_browser'
  | 'network_error'
  | 'unexpected_response';

export class BeautyGoError extends Error {
  status: number;
  code: BeautyGoErrorCode | string;
  /** `quota_du_portfolio_atteint` only: her limit, how many she has, her plan. */
  limit?: number;
  used?: number;
  plan?: string;
}

export function createBeautyGo(options: BeautyGoOptions): BeautyGo;

/** A value of the professional's profile data: a string, a number, a boolean or a small JSON (2 KB at most). */
export type ProfileDataValue = string | number | boolean | ProfileDataValue[] | { [name: string]: ProfileDataValue };
export type ProfileDataSpace = 'public' | 'private';
export interface ProfileDataItem {
  key: string;
  value: ProfileDataValue;
  space: ProfileDataSpace;
  version: number;
}
/** The API stored the value but it looks like something that should not be there. Never carries the value. */
export interface ProfileDataWarning {
  cle: string;
  sorte: 'ressemble_a_un_jeton' | 'ressemble_a_un_mot_de_passe' | string;
}
export interface ProfileDataWritten extends ProfileDataItem {
  warnings: ProfileDataWarning[];
}
