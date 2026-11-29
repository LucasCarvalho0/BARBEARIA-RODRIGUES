import { NextRequest, NextResponse } from "next/server"

// GET /api/auth/admin-session-check — verifica se o cookie de admin está presente
export async function GET(request: NextRequest) {
  const adminCookie = request.cookies.get("br_admin_session")?.value
  return NextResponse.json({ isAdmin: adminCookie === "1" })
}
