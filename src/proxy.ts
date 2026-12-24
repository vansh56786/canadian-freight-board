
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({
    request,
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });

          response = NextResponse.next({
            request,
          });

          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;

  const isPublicPage =
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/forgot-password" ||
    pathname === "/auth/callback";

  const isAuthPage =
    pathname === "/login" ||
    pathname === "/register";

  const isAdminRoute =
    pathname === "/admin" ||
    pathname.startsWith("/admin/");

  const isVerified =
    !error && !!user && !!user.email_confirmed_at;

  if (!isVerified && !isPublicPage) {
    const loginUrl = new URL("/login", request.url);
    const redirectResponse = NextResponse.redirect(loginUrl);

    response.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie);
    });

    return redirectResponse;
  }

  if (isVerified && isAuthPage) {
    const dashboardUrl = new URL("/", request.url);
    const redirectResponse = NextResponse.redirect(dashboardUrl);

    response.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie);
    });

    return redirectResponse;
  }

  // Server-side admin role verification
  if (isVerified && isAdminRoute) {
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("user_role")
      .eq("user_id", user.id)
      .maybeSingle();

    if (profileError || profile?.user_role !== "admin") {
      const dashboardUrl = new URL("/", request.url);
      const redirectResponse = NextResponse.redirect(dashboardUrl);

      response.cookies.getAll().forEach((cookie) => {
        redirectResponse.cookies.set(cookie);
      });

      return redirectResponse;
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
