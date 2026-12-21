export type StockStatus = "in_stock" | "out_of_stock";

export type ProductSpecification = { label: string; value: string };

export type Product = {
  id: string;
  productCode: string;
  name: string;
  slug: string;
  price: number;
  originalPrice: number | null;
  description: string;
  image: string;
  images: string[];
  category: string;
  fabric: string;
  sareeType: string;
  color: string;
  occasion: string;
  specifications: ProductSpecification[];
  stockStatus: StockStatus;
  published: boolean;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
};

export const initialProducts: Omit<Product, "createdAt" | "updatedAt">[] = [
  {
    id: "saree-red-banarasi",
    productCode: "SH-001",
    name: "Red Banarasi Silk Saree",
    slug: "red-banarasi-saree",
    price: 12999,
    originalPrice: 15999,
    description:
      "A festive red Banarasi silk saree with a rich woven gold border, made for celebrations and special occasions.",
    image: "/images/red-banarasi.svg",
    images: ["/images/red-banarasi.svg"],
    category: "Banarasi Silk",
    fabric: "Silk",
    sareeType: "Banarasi",
    color: "Red",
    occasion: "Wedding, Festive",
    specifications: [],
    stockStatus: "in_stock",
    published: true,
    featured: true,
  },
  {
    id: "saree-blue-kanjivaram",
    productCode: "SH-002",
    name: "Blue Kanjivaram Silk Saree",
    slug: "blue-kanjivaram-saree",
    price: 18999,
    originalPrice: null,
    description:
      "A deep blue Kanjivaram-inspired silk saree with traditional gold detailing and a graceful drape.",
    image: "/images/blue-kanjivaram.svg",
    images: ["/images/blue-kanjivaram.svg"],
    category: "Kanjivaram Silk",
    fabric: "Silk",
    sareeType: "Kanjivaram",
    color: "Blue",
    occasion: "Wedding, Festive",
    specifications: [],
    stockStatus: "in_stock",
    published: true,
    featured: true,
  },
  {
    id: "saree-pink-georgette",
    productCode: "SH-003",
    name: "Pink Georgette Saree",
    slug: "pink-georgette-saree",
    price: 6499,
    originalPrice: null,
    description:
      "A lightweight pink georgette saree with delicate embellishment, easy to style for parties and gatherings.",
    image: "/images/pink-georgette.svg",
    images: ["/images/pink-georgette.svg"],
    category: "Georgette",
    fabric: "Georgette",
    sareeType: "Georgette",
    color: "Pink",
    occasion: "Party, Festive",
    specifications: [],
    stockStatus: "in_stock",
    published: true,
    featured: true,
  },
  {
    id: "saree-green-chiffon",
    productCode: "SH-004",
    name: "Green Chiffon Saree",
    slug: "green-chiffon-saree",
    price: 4999,
    originalPrice: null,
    description:
      "An airy green chiffon saree with a subtle finish for an elegant, comfortable everyday or occasion look.",
    image: "/images/green-chiffon.svg",
    images: ["/images/green-chiffon.svg"],
    category: "Chiffon",
    fabric: "Chiffon",
    sareeType: "Chiffon",
    color: "Green",
    occasion: "Everyday",
    specifications: [],
    stockStatus: "out_of_stock",
    published: true,
    featured: false,
  },
  {
    id: "saree-yellow-wedding",
    productCode: "SH-005",
    name: "Yellow Wedding Saree",
    slug: "yellow-wedding-saree",
    price: 15999,
    originalPrice: null,
    description:
      "A radiant yellow wedding saree with ornate traditional accents, designed for joyful wedding festivities.",
    image: "/images/yellow-wedding.svg",
    images: ["/images/yellow-wedding.svg"],
    category: "Wedding",
    fabric: "Silk blend",
    sareeType: "Wedding",
    color: "Yellow",
    occasion: "Wedding",
    specifications: [],
    stockStatus: "in_stock",
    published: true,
    featured: false,
  },
];
