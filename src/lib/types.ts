export type UserRole = "vendor" | "customer";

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
