import { NextResponse } from "next/server"

/**
 * Parses JSON body from a Request. Returns parsed body or an error NextResponse.
 */
export async function parseJsonBody(
  req: Request
): Promise<{ ok: true; body: unknown } | { ok: false; response: NextResponse }> {
  try {
    const body = await req.json()
    return { ok: true, body }
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: "Invalid JSON body." }, { status: 400 }),
    }
  }
}
