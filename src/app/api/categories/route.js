import connectDB from "@/lib/mongodb";
import Category from "@/models/Category";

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
    return Response.json({ categories }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ message: "Unable to load categories." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
