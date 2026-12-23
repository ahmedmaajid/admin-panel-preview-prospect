import AdminLogin from "@/components/admin/AdminLogin";

export const metadata = {
  title: "Admin sign in",
  description: "Sign in to the Admin Panel.",
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export default function AdminLoginPage() {
  return <AdminLogin />;
}
