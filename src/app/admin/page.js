import AdminPortal from "@/components/admin/AdminPortal";

export const metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminPortal />;
}
