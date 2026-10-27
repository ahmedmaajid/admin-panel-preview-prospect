import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import AdminPortal from "@/components/admin/AdminPortal";
import { activeAdminFromToken } from "@/lib/admin-request";

export const metadata = {
  title: "Admin",
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

async function ProtectedAdminPortal() {
  const cookieStore = await cookies();
  let active = null;
  try {
    active = await activeAdminFromToken(cookieStore.get("admin_session")?.value);
  } catch {
    active = null;
  }
  if (!active) redirect("/admin/login");
  return <AdminPortal />;
}

function AdminLoading() {
  return (
    <main className="grid min-h-screen place-items-center bg-[#f7f7f5] font-montreal text-sm text-black/55">
      <p>Opening admin…</p>
    </main>
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <ProtectedAdminPortal />
    </Suspense>
  );
}
