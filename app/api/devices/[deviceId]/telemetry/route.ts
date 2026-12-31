import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ deviceId: string }> }) {
  try {
    const { deviceId } = await context.params;
    const baseUrl = process.env.RENDER_API_URL?.replace(/\/$/, "");
    const apiKey = process.env.DROIDCLOUD_API_KEY;
    if (!baseUrl || !apiKey) {
      return NextResponse.json({ error: "Backend environment variables are missing" }, { status: 502 });
    }
    const response = await fetch(`${baseUrl}/devices/${encodeURIComponent(deviceId)}/telemetry`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: "no-store",
    });
    const raw = await response.text();
    let data: unknown;
    try { data = raw ? JSON.parse(raw) : null; }
    catch { data = { error: "Backend returned a non-JSON response", backendStatus: response.status }; }
    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json({ error: "Telemetry request failed" }, { status: 502 });
  }
}
