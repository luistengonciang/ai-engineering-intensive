// Server-side proxy to the FastAPI backend.
//
// The browser calls THIS route (/api/predict); this code — running on the
// server — calls the model backend. That indirection is the pattern from
// Module 12: any secret (an LLM API key, a private backend URL, auth
// tokens) lives here on the server and NEVER ships to the client.

import { NextRequest, NextResponse } from "next/server";

// configured server-side; not exposed to the browser
const BACKEND_URL = process.env.BACKEND_URL ?? "http://127.0.0.1:8000";

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ detail: "invalid JSON body" }, { status: 400 });
  }

  try {
    const res = await fetch(`${BACKEND_URL}/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      // in a real app you'd add: Authorization: `Bearer ${process.env.API_KEY}`
      body: JSON.stringify(body),
      cache: "no-store",
    });

    const data = await res.json();
    // forward the backend's status (e.g. 422 for validation errors)
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json(
      { detail: "forecast service unavailable" },
      { status: 502 }
    );
  }
}
