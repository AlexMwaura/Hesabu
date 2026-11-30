import { NextResponse, type NextRequest } from "next/server";
import { OWNER_COOKIE } from "@/lib/api";

export async function POST(req: NextRequest) {
  const res = NextResponse.redirect(new URL("/login", req.url), 303);
  res.cookies.delete(OWNER_COOKIE);
  return res;
}
