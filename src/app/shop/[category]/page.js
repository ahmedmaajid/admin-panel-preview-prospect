import Link from "next/link";

const KNOWN = ["planners", "notebooks", "personalised-stationery", "gift-sets", "customised"];

function categoryName(slug) {
  return slug
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function generateStaticParams() {
  return KNOWN.map((category) => ({ category }));
}

export async function generateMetadata({ params }) {
  const { category } = await params;
  const name = categoryName(category);
  return {
    title: name,
    description: "This page is being built. Check back soon.",
    robots: { index: false },
  };
}

export default async function ShopCategoryPage({ params }) {
  const { category } = await params;
  const name = categoryName(category);

  return (
    <section className="flex min-h-[70vh] flex-col items-center justify-center bg-white px-6 text-center text-black">
      <h1 className="text-[32px] font-medium">{name}</h1>
      <p className="mt-3 text-[15px] font-normal">This page is being built. Check back soon.</p>
      <Link href="/" className="mt-8 border border-[#D6D2C4] px-5 py-3 text-[14px] font-medium text-black">
        Back to home
      </Link>
    </section>
  );
}
