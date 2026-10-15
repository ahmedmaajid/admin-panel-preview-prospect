"use client";

import { usePathname } from "next/navigation";

export default function StorefrontOnly({ children }) {
  const pathname = usePathname();
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return null;
  return children;
}
