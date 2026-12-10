import { prisma } from "@/lib/prisma";

export const DEFAULT_CATEGORIES = [
  { name: "Mobile Phones & Tablets", slug: "phones", iconName: "Smartphone" },
  { name: "Laptops & Computers", slug: "laptops", iconName: "Laptop" },
  { name: "Vehicles & Cars", slug: "vehicles", iconName: "Car" },
  { name: "Electronics & Video", slug: "electronics", iconName: "Tv" },
  { name: "Home, Furniture & Mitad", slug: "home", iconName: "Home" },
  { name: "Fashion & Watches", slug: "fashion", iconName: "Watch" },
  { name: "Real Estate & Rentals", slug: "real-estate", iconName: "Building" },
];

export async function ensureCategoriesSeeded() {
  for (const cat of DEFAULT_CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: cat,
    });
  }
}
