export type UserRole = "vendor" | "customer";
export type ScanStatus = "pending" | "clean" | "infected" | "failed";

export type AuthUser = {
  id: string;
  email: string;
  role: UserRole;
  displayName: string | null;
};

export type Profile = {
  id: string;
  email: string;
  role: UserRole;
  displayName: string | null;
  fittingsObjectKey: string | null;
  fittingsScanStatus: ScanStatus | null;
  fittingsImageUrl: string | null;
  fittingsUpdatedAt: string | null;
  plan?: "free" | "pro";
  subscriptionStatus?: string | null;
  preferredAesthetic?:
    | "minimal"
    | "glam"
    | "street"
    | "romantic"
    | "office"
    | "evening"
    | null;
};

export type GalleryAesthetic = NonNullable<Profile["preferredAesthetic"]>;

export type GalleryItem = {
  id: string;
  title: string;
  imageUrl: string;
  sourceUrl?: string;
  sourceType: "unsplash" | "stock" | "brand" | "artwork" | "other";
  credit: string;
  attribution?: string;
  aesthetics: GalleryAesthetic[];
  tags?: string[];
};

export type GalleryFeed = {
  aesthetic: GalleryAesthetic | "mixed";
  personalized: boolean;
  source: "unsplash" | "url-catalog";
  query?: string | null;
  items: GalleryItem[];
};

export type Product = {
  id: string;
  vendorId: string;
  title: string;
  priceCents: number;
  currency: string;
  imageObjectKey: string;
  imageUrl: string | null;
  productType: string;
  scanStatus: ScanStatus;
  createdAt: string;
};

export type TryOnResult = {
  id: string;
  userId: string;
  productId: string | null;
  resultObjectKey: string | null;
  resultUrl?: string | null;
  status: "pending" | "succeeded" | "failed";
  errorMessage: string | null;
  createdAt: string;
};

export type ResolveResult = {
  source: "product" | "instagram" | "twitter" | "image" | "unknown";
  imageUrl: string;
  images?: string[];
  title: string | null;
  pageUrl: string;
  warnings: string[];
  /** Instagram / X handle without @ when known */
  handle?: string | null;
  /** Display name from oEmbed / page meta */
  authorName?: string | null;
};

/** Vendor / wedding vendor category on a Service pin. */
export type ServiceCategory =
  | "photographer"
  | "florist"
  | "venue"
  | "caterer"
  | "dj"
  | "makeup"
  | "planner"
  | "dress"
  | "other";

export type ServiceSlot = ServiceCategory;

export type MoodboardTile =
  | { kind: "garment"; label: string; imageUrl: string }
  | { kind: "swatch"; label: string; color: string }
  | { kind: "tip" | "wear_with" | "occasion" | "describe"; label: string; body: string };

export type ShopMatch = {
  id: string;
  title: string;
  productType: string;
  priceCents: number;
  currency: string;
  imageUrl: string | null;
};

export type OutfitZone = "top" | "bottom" | "shoes" | "bag";
export type OutfitSlot = OutfitZone | "layer";
export type CollageDensity = "sparse" | "editorial" | "scrapbook";
export type SeasonFilter = "any" | "warm" | "evening" | "rain";

/** Saved outfit look snapshot within one moodboard. */
export type MoodboardLook = {
  id: string;
  name: string;
  layout: MoodboardLayoutItem[];
  vibeTags?: string[];
  season?: SeasonFilter;
  createdAt: string;
};

/** Line on a To-do / Goals checklist card. */
export type MoodboardChecklistLine = {
  id: string;
  text: string;
  done: boolean;
};

/** Freeform editor item — positions are % of the board (0–100). */
export type MoodboardLayoutItem = {
  id: string;
  type:
    | "image"
    | "text"
    | "swatch"
    | "frame"
    | "line"
    | "arrow"
    | "icon"
    | "checklist"
    | "service";
  x: number;
  y: number;
  w: number;
  h: number;
  z: number;
  imageUrl?: string;
  /** Pre-crop / pre-BG-remove source for before/after */
  originalImageUrl?: string;
  text?: string;
  label?: string;
  color?: string;
  /** Frame / text card background */
  bg?: string;
  /** To-do vs Goals checklist card */
  listKind?: "todo" | "goals";
  /** Checklist lines (type === "checklist") */
  checklistItems?: MoodboardChecklistLine[];
  /** Line/arrow stroke */
  stroke?: string;
  strokeWidth?: number;
  /** Emoji character, or custom icon asset url / data-url */
  icon?: string;
  /** CSS font-family for text items */
  fontFamily?: string;
  /** Mirror image horizontally */
  flipX?: boolean;
  /** Degrees; used for scrapbook / editorial tilt */
  rotate?: number;
  /** How the image fills its frame after resize (default cover) */
  objectFit?: "cover" | "contain";
  /** Image card chrome — polaroid = padded frame + caption strip */
  cardStyle?: "plain" | "polaroid";
  /** Outfit zone guide frame */
  zone?: OutfitSlot;
  /** Piece assigned to an outfit slot */
  slot?: OutfitSlot;
  /** Wedding / service zone guide frame */
  serviceSlot?: ServiceSlot;
  /** Service pin category */
  serviceCategory?: ServiceCategory;
  /** @handle without leading @ */
  serviceHandle?: string;
  /** Deep link (Instagram profile/post, website) */
  serviceUrl?: string;
  /** Short booking / contact notes on a service pin */
  serviceNotes?: string;
  /** Styling note linked to another item */
  linkedToId?: string;
  isStickyNote?: boolean;
  /** Hero/cover image for captioned export */
  isCover?: boolean;
  /** Decorative / backdrop — not selectable or resizable */
  locked?: boolean;
  /**
   * Sacred reference pin — selectable but not moved/resized/edited.
   * Pair with working-copy duplicates for messy edits.
   */
  isReference?: boolean;
  /** 0–1 opacity (default 1). Underlay mode typically ~0.35 */
  opacity?: number;
  /** Ghost under sketches / working layers */
  underlay?: boolean;
  /** Artist / photographer credit line */
  credit?: string;
  /** Portfolio or profile URL for credit */
  creditUrl?: string;
  /** Storyboard frame index (1-based) when using sequence template */
  sequenceIndex?: number;
};

export type MoodboardResult = {
  title: string;
  aesthetic: string;
  source: string;
  imageUrl: string;
  palette: string[];
  tiles: MoodboardTile[];
  description: string;
  garmentCategory: "upper_body" | "lower_body" | "dresses" | "accessory";
  tryOnSupported: boolean;
  shopMatches: ShopMatch[];
  references: Array<{
    imageUrl: string;
    title: string | null;
    source: string;
  }>;
  tryOnHint: string;
  shareSlug?: string;
  /** Secret for ?k= edit links on shared boards */
  editKey?: string;
  /** Editable freeform layout; if missing, editor seeds from tiles */
  layout?: MoodboardLayoutItem[];
  /** Named looks saved on this board */
  looks?: MoodboardLook[];
  activeLookId?: string;
  vibeTags?: string[];
  season?: SeasonFilter;
  density?: CollageDensity;
  /** Cover / caption for IG-style export */
  coverCaption?: string;
  /** Client-mode feedback left on the shared view link */
  clientFeedback?: string;
};

export type SavedMoodboard = {
  id: string;
  shareSlug: string;
  sharePath: string;
};
