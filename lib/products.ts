export type StockStatus = "in_stock" | "out_of_stock";

export type Product = {
  id: string;
  name: string;
  slug: string;
  price: number;
  description: string;
  image: string;
  imagePublicId?: string | null;
  category: string;
  stockStatus: StockStatus;
  published: boolean;
  createdAt: string;
  updatedAt: string;
};

export const initialProducts: Omit<Product, "createdAt" | "updatedAt">[] = [
  {
    id: "saree-red-banarasi",
    name: "Red Banarasi Silk Saree",
    slug: "red-banarasi-saree",
    price: 12999,
    description:
      "A festive red Banarasi silk saree with a rich woven gold border, made for celebrations and special occasions.",
    image: "/images/red-banarasi.svg",
    category: "Banarasi Silk",
    stockStatus: "in_stock",
    published: true,
  },
  {
    id: "saree-blue-kanjivaram",
    name: "Blue Kanjivaram Silk Saree",
    slug: "blue-kanjivaram-saree",
    price: 18999,
    description:
      "A deep blue Kanjivaram-inspired silk saree with traditional gold detailing and a graceful drape.",
    image: "/images/blue-kanjivaram.svg",
    category: "Kanjivaram Silk",
    stockStatus: "in_stock",
    published: true,
  },
  {
    id: "saree-pink-georgette",
    name: "Pink Georgette Saree",
    slug: "pink-georgette-saree",
    price: 6499,
    description:
      "A lightweight pink georgette saree with delicate embellishment, easy to style for parties and gatherings.",
    image: "/images/pink-georgette.svg",
    category: "Georgette",
    stockStatus: "in_stock",
    published: true,
  },
  {
    id: "saree-green-chiffon",
    name: "Green Chiffon Saree",
    slug: "green-chiffon-saree",
    price: 4999,
    description:
      "An airy green chiffon saree with a subtle finish for an elegant, comfortable everyday or occasion look.",
    image: "/images/green-chiffon.svg",
    category: "Chiffon",
    stockStatus: "out_of_stock",
    published: true,
  },
  {
    id: "saree-yellow-wedding",
    name: "Yellow Wedding Saree",
    slug: "yellow-wedding-saree",
    price: 15999,
    description:
      "A radiant yellow wedding saree with ornate traditional accents, designed for joyful wedding festivities.",
    image: "/images/yellow-wedding.svg",
    category: "Wedding",
    stockStatus: "in_stock",
    published: true,
  },
];
