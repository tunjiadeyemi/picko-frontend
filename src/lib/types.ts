export type UserRole = "vendor" | "customer";

export type Profile = {
  id: string;
  role: UserRole;
  display_name: string | null;
  fittings_image_url: string | null;
  fittings_updated_at: string | null;
  created_at: string;
};

export type Product = {
  id: string;
  vendor_id: string;
  title: string;
  price_cents: number;
  currency: string;
  image_url: string;
  product_type: string;
  created_at: string;
};

export type TryOn = {
  id: string;
  user_id: string;
  product_id: string;
  result_image_url: string | null;
  status: "pending" | "succeeded" | "failed";
  error_message: string | null;
  created_at: string;
};
