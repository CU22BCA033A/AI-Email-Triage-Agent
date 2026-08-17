import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";

// Renamed from `middleware` to `proxy` per the Next.js 16 convention.
// Gates dashboard pages behind a session; API routes enforce auth
// themselves (returning 401 JSON instead of an HTML redirect).
export default auth((req) => {
  const isLoggedIn = !!req.auth;
  const { pathname } = req.nextUrl;

  if (!isLoggedIn && pathname !== "/sign-in") {
    const signInUrl = new URL("/sign-in", req.nextUrl.origin);
    signInUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(signInUrl);
  }

  if (isLoggedIn && pathname === "/sign-in") {
    return NextResponse.redirect(new URL("/", req.nextUrl.origin));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
