import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const baseUrl = process.env.RENDER_API_URL?.replace(/\/$/, "");
  if (!baseUrl) {
    return NextResponse.json({ status: "error", message: "RENDER_API_URL is not configured" }, { status: 503 });
  }

  try {
    const response = await fetch(`${baseUrl}/health`, { cache: "no-store" });
    const data = await response.json();
    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json({ status: "error", message: "Render backend is unreachable" }, { status: 502 });
  }
}
