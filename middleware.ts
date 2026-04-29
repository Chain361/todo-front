import { withAuth } from "next-auth/middleware";
import { NextRequest } from "next/server";

export default withAuth(
  function middleware(req: NextRequest) {
    // Middleware runs after auth check passes
    // If user is not authenticated, NextAuth automatically redirects to signin
    return;
  },
  {
    callbacks: {
      authorized({ token }) {
        // Allow access if token exists (user is authenticated)
        return !!token;
      },
    },
    // Redirect to signin page if not authenticated
    pages: {
      signIn: "/api/auth/signin",
    },
  }
);

// Configure which routes should be protected
// Protect all routes except auth and public assets
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api/auth (auth routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public (public assets)
     */
    "/((?!api/auth|_next/static|_next/image|favicon.ico|public).*)",
  ],
};
