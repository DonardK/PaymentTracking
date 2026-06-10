import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const AUTH_REFRESH_TIMEOUT_MS = 5_000;

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const isPublic =
    pathname.startsWith("/login") || pathname.startsWith("/auth/callback");

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    if (isPublic) return NextResponse.next();
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options),
        );
      },
    },
  });

  // Route protection uses the session cookie (no network). getUser() only runs when
  // a session exists, to refresh tokens, and is capped so middleware cannot hang.
  const {
    data: { session },
  } = await supabase.auth.getSession();
  let user = session?.user ?? null;

  if (session) {
    try {
      const refreshed = await Promise.race([
        supabase.auth.getUser(),
        new Promise<null>((resolve) =>
          setTimeout(() => resolve(null), AUTH_REFRESH_TIMEOUT_MS),
        ),
      ]);
      if (refreshed?.data.user) {
        user = refreshed.data.user;
      }
    } catch {
      // Keep the user from the session cookie if Supabase is unreachable.
    }
  }

  if (!user && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  if (user && pathname.startsWith("/login")) {
    const url = request.nextUrl.clone();
    url.pathname = "/statistika";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|_next/data|sw\\.js|workbox-.+|manifest\\.webmanifest|manifest\\.json|icons/|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
