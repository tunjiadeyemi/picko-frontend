export type TryOnCategory = "upper_body" | "lower_body" | "dresses" | "accessory";

export type ProductTypeOption = {
  value: string;
  label: string;
  category: TryOnCategory;
  group: string;
};

export const PRODUCT_TYPES: ProductTypeOption[] = [
  { value: "shirt", label: "Shirt", category: "upper_body", group: "Upper" },
  { value: "t-shirt", label: "T-shirt", category: "upper_body", group: "Upper" },
  { value: "blouse", label: "Blouse", category: "upper_body", group: "Upper" },
  { value: "hoodie", label: "Hoodie", category: "upper_body", group: "Upper" },
  { value: "jacket", label: "Jacket", category: "upper_body", group: "Upper" },
  { value: "coat", label: "Coat", category: "upper_body", group: "Upper" },
  { value: "sweater", label: "Sweater", category: "upper_body", group: "Upper" },
  { value: "pants", label: "Pants", category: "lower_body", group: "Lower" },
  { value: "jeans", label: "Jeans", category: "lower_body", group: "Lower" },
  { value: "skirt", label: "Skirt", category: "lower_body", group: "Lower" },
  { value: "shorts", label: "Shorts", category: "lower_body", group: "Lower" },
  { value: "dress", label: "Dress", category: "dresses", group: "Full" },
  { value: "jumpsuit", label: "Jumpsuit", category: "dresses", group: "Full" },
  { value: "bag", label: "Bag", category: "accessory", group: "Accessories" },
  { value: "backpack", label: "Backpack", category: "accessory", group: "Accessories" },
  { value: "hat", label: "Hat", category: "accessory", group: "Accessories" },
  { value: "scarf", label: "Scarf", category: "accessory", group: "Accessories" },
  { value: "belt", label: "Belt", category: "accessory", group: "Accessories" },
  { value: "rings", label: "Rings", category: "accessory", group: "Jewelry" },
  { value: "necklace", label: "Necklace", category: "accessory", group: "Jewelry" },
  { value: "earrings", label: "Earrings", category: "accessory", group: "Jewelry" },
  { value: "bracelet", label: "Bracelet", category: "accessory", group: "Jewelry" },
  { value: "sneakers", label: "Sneakers", category: "accessory", group: "Footwear" },
  { value: "boots", label: "Boots", category: "accessory", group: "Footwear" },
  { value: "heels", label: "Heels", category: "accessory", group: "Footwear" },
  { value: "sandals", label: "Sandals", category: "accessory", group: "Footwear" },
];

export function getProductType(value: string): ProductTypeOption | undefined {
  return PRODUCT_TYPES.find((t) => t.value === value);
}

/** CatVTON only supports garments worn on the body (not bags/jewelry/shoes). */
export function supportsTryOn(productType: string): boolean {
  const category = getProductType(productType)?.category;
  return (
    category === "upper_body" ||
    category === "lower_body" ||
    category === "dresses"
  );
}

/** CatVTON cloth_type style labels */
export function toCatVtonClothType(category: TryOnCategory): string {
  switch (category) {
    case "upper_body":
      return "upper";
    case "lower_body":
      return "lower";
    case "dresses":
      return "overall";
    default:
      return "upper";
  }
}
