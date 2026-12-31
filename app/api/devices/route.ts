import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function config() {
  const baseUrl = process.env.RENDER_API_URL?.replace(/\/$/, "");
  const apiKey = process.env.DROIDCLOUD_API_KEY;
  if (!baseUrl || !apiKey) throw new Error("Backend environment variables are missing");
  return { baseUrl, apiKey };
}

async function backendResult(response: Response) {
  const raw = await response.text();
  let data: unknown;
  try {
    data = raw ? JSON.parse(raw) : {};
  } catch {
    data = {
      error: "Backend returned a non-JSON response",
      backendStatus: response.status,
      backendResponse: raw.slice(0, 1000),
    };
  }
  return NextResponse.json(data, { status: response.status });
}

export async function GET() {
  try {
    const { baseUrl, apiKey } = config();
    const response = await fetch(`${baseUrl}/devices`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: "no-store",
    });
    return await backendResult(response);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Backend request failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { baseUrl, apiKey } = config();
    const payload = await request.json();
    const response = await fetch(`${baseUrl}/devices`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
    return await backendResult(response);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Backend request failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
