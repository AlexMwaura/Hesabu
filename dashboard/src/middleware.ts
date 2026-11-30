import { NextResponse, type NextRequest } from "next/server";

const OWNER_COOKIE = "hesabu_owner";

/** Anyone without an owner cookie goes to the login page. The server still checks the key on every call. */
export function middleware(req: NextRequest) {
  if (!req.cookies.get(OWNER_COOKIE)) {
    return NextResponse.redirect(new URL("/login", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!login|logout|_next/|favicon.ico).*)"],
};
