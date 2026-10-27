"use client";

import Link from "next/link";
import { useStorefrontCategories } from "@/lib/use-storefront-categories";

export default function CategoryLinks() {
  return useStorefrontCategories().map(category => <Link key={category.id} href={category.href}>{category.label}</Link>);
}
