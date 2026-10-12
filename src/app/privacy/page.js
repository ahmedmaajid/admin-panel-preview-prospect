import Link from "next/link";

export const metadata = {
  title: "Privacy",
  description: "This page is being built. Check back soon.",
  robots: { index: false },
};

export default function PrivacyPage() {
  return (
    <section className="flex min-h-[70vh] flex-col items-center justify-center bg-white px-6 text-center text-black">
      <h1 className="text-[32px] font-medium">Privacy</h1>
      <p className="mt-3 text-[15px] font-normal">This page is being built. Check back soon.</p>
      <Link href="/" className="mt-8 border border-[#D6D2C4] px-5 py-3 text-[14px] font-medium text-black">
        Back to home
      </Link>
    </section>
  );
}
