import {siteOrigin} from "@/lib/siteOrigin";
import {adminHome,adminPage} from "@/lib/adminAccess";
import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { staffCanOpen } from "@/lib/access";
import { getOutletAccessState } from "@/lib/subscription";

const PROTECTED_PREFIXES = [
  "/super-admin",
  "/portal",
  "/owner",
  "/pos",
  "/captain",
  "/kds",
  "/kiosk",
  "/token-display",
  "/owner-mobile",
  "/support",
];

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

async function fetchSupabaseRest<T>(path: string): Promise<T | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  const headers: Record<string, string> = {
    apikey: key,
    Accept: "application/json",
  };
  if (key.startsWith("eyJ")) {
    headers["Authorization"] = `Bearer ${key}`;
  }

  try {
    const res = await fetch(`${url.replace(/\/$/, "")}/rest/v1/${path}`, {
      headers,
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if(pathname==="/"){
    const host=request.nextUrl.hostname.toLowerCase();
    const hosts=JSON.parse(process.env.VERIFIED_STOREFRONTS||"{}");
    if(Object.hasOwn(hosts,host)&&/^[a-z0-9-]+$/.test(hosts[host])){
      const result=await fetchSupabaseRest<Array<{id:string}>>("brand_outlets?plan=eq.Enterprise&slug=eq."+hosts[host]+"&custom_domain=eq."+encodeURIComponent(host)+"&select=id");
      if(result?.length===1)return NextResponse.redirect(new URL("/r/"+hosts[host],request.url));
      return new NextResponse("Storefront unavailable",{status:404});
    }
  }
  const needsAuthCheck = isProtectedPath(pathname) || pathname === "/login";
  if (!needsAuthCheck) {
    return NextResponse.next();
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return new NextResponse("Workspace unavailable", { status: 503 });
  }

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({
          request: {
            headers: request.headers,
          },
        });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Unauthenticated visitor trying to access a protected portal
  if (isProtectedPath(pathname) && !user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (!user) {
    return response;
  }

  const verified=await supabase.rpc("session_verified");
  if(verified.error)return new NextResponse("Access verification unavailable",{status:503});
  if(!verified.data)return NextResponse.redirect(new URL("/verify",request.url));
  // Authenticated user — look up role & outlet access in Supabase
  const profiles = await fetchSupabaseRest<
    Array<{
      id: string;
      admin_permissions?: string[];
      role: "sub_admin" | "super_admin" | "owner" | "staff";
      outlet_id: string | null;
      staff_role: string | null;
      active: boolean;
    }>
  >(`user_profiles?id=eq.${encodeURIComponent(user.id)}&select=id,role,outlet_id,active,staff_role,admin_permissions&limit=1`);

  const profile = profiles?.[0] ?? null;

  if(profile?.active && profile.role==="sub_admin"){
    if(pathname==="/login" && request.nextUrl.searchParams.has("error"))return response;
    if(pathname.startsWith("/super-admin") && adminPage(profile,pathname))return response;
    if(pathname.startsWith("/super-admin/"))return new NextResponse("Access denied. This module has not been assigned to your account.",{status:403});
    return NextResponse.redirect(new URL(adminHome(profile),siteOrigin()||request.url));
  }
  // If user is on /login and already has a valid active profile, send them straight to their portal
  if (pathname === "/login") {
    const hasErrorParam = request.nextUrl.searchParams.has("error");
    if (!hasErrorParam && profile && profile.active) {
      if (profile.role === "super_admin") {
        return NextResponse.redirect(new URL("/super-admin", request.url));
      }
      if (profile.outlet_id) {
        const outlets = await fetchSupabaseRest<
          Array<{
            id: string;
            status: string;
            trial_ends_at: string | null;
            subscription_ends_at: string | null;
          }>
        >(
          `brand_outlets?id=eq.${encodeURIComponent(profile.outlet_id)}&select=id,status,trial_ends_at,subscription_ends_at&limit=1`
        );
        const access = getOutletAccessState(outlets?.[0] ?? null);
        if (!access.allowed) {
          return NextResponse.redirect(new URL("/subscription-expired", request.url));
        }
      }
      return NextResponse.redirect(new URL("/portal", request.url));
    }
    return response;
  }

  // Protected path checks
  if (!profile || !profile.active) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("error", "inactive");
    return NextResponse.redirect(loginUrl);
  }

  if (profile.role === "staff" && pathname !== "/portal" && !staffCanOpen(profile.staff_role,pathname)) {
    return NextResponse.redirect(new URL("/portal",request.url));
  }
  // Super Admin route enforcement
  if (
    (pathname === "/super-admin" || pathname.startsWith("/super-admin/")) &&
    profile.role !== "super_admin"
  ) {
    return NextResponse.redirect(new URL("/portal", request.url));
  }

  // Non-super-admin outlet subscription & 30-day trial expiry enforcement
  if (profile.role !== "super_admin") {
    if (!profile.outlet_id) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("error", "no_outlet");
      return NextResponse.redirect(loginUrl);
    }

    const outlets = await fetchSupabaseRest<
      Array<{
        id: string;
        status: string;
        plan: "Core POS" | "Growth Suite" | "Enterprise";
        addons: string[] | null;
        trial_ends_at: string | null;
        subscription_ends_at: string | null;
      }>
    >(
      `brand_outlets?id=eq.${encodeURIComponent(profile.outlet_id)}&select=id,status,plan,addons,trial_ends_at,subscription_ends_at&limit=1`
    );

    const outlet = outlets?.[0] ?? null;
    const access = getOutletAccessState(outlet);

    if (!access.allowed) {
      return NextResponse.redirect(new URL("/subscription-expired", request.url));
    }

    // Strict package-level route gating on the server
    if (outlet) {
      const plan = outlet.plan;
      const addons = Array.isArray(outlet.addons) ? outlet.addons : [];
      const hasGrowth = plan === "Growth Suite" || plan === "Enterprise";
      const hasEnterprise = plan === "Enterprise";

      const routeAllowed = (() => {
        if (pathname === "/kds" || pathname.startsWith("/kds/")) {
          return hasGrowth || addons.includes("KDS");
        }
        if (pathname === "/captain" || pathname.startsWith("/captain/")) {
          return hasGrowth || addons.includes("Captain App");
        }
        if (pathname === "/token-display" || pathname.startsWith("/token-display/")) {
          return hasGrowth || addons.includes("Token Display");
        }
        if (pathname === "/kiosk" || pathname.startsWith("/kiosk/")) {
          return hasEnterprise || addons.includes("Self-Order Kiosk");
        }
        if (pathname === "/owner-mobile" || pathname.startsWith("/owner-mobile/")) {
          return hasEnterprise;
        }
        if (pathname === "/owner/inventory" || pathname.startsWith("/owner/inventory/")) {
          return hasGrowth || addons.includes("Inventory Pro");
        }
        if (pathname === "/owner/coupons" || pathname.startsWith("/owner/coupons/")) {
          return hasGrowth;
        }
        if (pathname === "/owner/customers" || pathname.startsWith("/owner/customers/")) {
          return hasGrowth;
        }
        return true;
      })();

      if (!routeAllowed) {
        return NextResponse.redirect(new URL("/portal", request.url));
      }
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/",
    "/login",
    "/super-admin/:path*",
    "/portal/:path*",
    "/owner/:path*",
    "/pos/:path*",
    "/captain/:path*",
    "/kds/:path*",
    "/kiosk/:path*",
    "/token-display/:path*",
    "/owner-mobile/:path*",
    "/support/:path*",
  ],
};
