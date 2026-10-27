import { getPersonalisationFonts } from "@/lib/font-catalogue";

export async function GET() {
  try { return Response.json({ fonts: await getPersonalisationFonts() }, { headers: { "Cache-Control": "no-store" } }); }
  catch { return Response.json({ message: "Fonts are temporarily unavailable." }, { status: 503, headers: { "Cache-Control": "no-store" } }); }
}
