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
};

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
};

export type SavedMoodboard = {
  id: string;
  shareSlug: string;
  sharePath: string;
};
