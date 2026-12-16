import connectDB from "@/lib/mongodb";
import Category from "@/models/Category";
import { CATEGORY_TAGS } from "@/lib/catalogue-cache";

export async function GET() {
  try {
    await connectDB();
    const rows = await Category.find({ isActive: true }).select("name slug description image order isFeatured").sort({ order: 1, name: 1 }).lean();
    const categories = rows.map(row => ({
      id: String(row._id), label: row.name, navLabel: row.name,
      href: row.slug === "corporate-gifting" || row.slug === "corporate" ? "/corporate" : `/shop/${row.slug === "2027-year-planners" ? "planners" : row.slug}`,
      description: row.description || "", image: row.image?.url || "",
      isFeatured: Boolean(row.isFeatured),
    }));
    return Response.json({ categories }, { headers: { "Cache-Control": "public, max-age=0", "Vercel-CDN-Cache-Control": "public, s-maxage=86400, stale-while-revalidate=3600", "Vercel-Cache-Tag": CATEGORY_TAGS.join(",") } });
  } catch {
    return Response.json({ message: "Unable to load categories." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
