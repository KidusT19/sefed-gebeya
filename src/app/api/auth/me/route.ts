import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { sanitizeUser } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({
      success: true,
      authenticated: false,
      user: null,
    });
  }

  return NextResponse.json({
    success: true,
    authenticated: true,
    user: sanitizeUser(user),
  });
}
