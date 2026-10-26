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
  productId: string;
  resultObjectKey: string | null;
  resultUrl?: string | null;
  status: "pending" | "succeeded" | "failed";
  errorMessage: string | null;
  createdAt: string;
};

export type ResolveResult = {
  source: "product" | "instagram" | "twitter" | "image" | "unknown";
  /** Selected / primary slide */
  imageUrl: string;
  /** All slides when the post is a carousel (or multi-photo tweet) */
  images?: string[];
  title: string | null;
  pageUrl: string;
  warnings: string[];
};

export type MoodboardTile =
  | { kind: "garment"; label: string; imageUrl: string }
  | { kind: "swatch"; label: string; color: string }
  | { kind: "tip" | "wear_with" | "occasion"; label: string; body: string };

export type MoodboardResult = {
  title: string;
  aesthetic: string;
  source: string;
  imageUrl: string;
  palette: string[];
  tiles: MoodboardTile[];
  tryOnHint: string;
};
