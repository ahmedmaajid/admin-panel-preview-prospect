import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";

export async function POST(request) {
  const body = await request.json();

  try {
    await connectDB();
  } catch {
    return NextResponse.json({ message: "The database is unavailable. Please try again." }, { status: 503 });
  }

  console.log(body);

  return NextResponse.json({
    orders: { message: "Created!", data: body },
  });
}
