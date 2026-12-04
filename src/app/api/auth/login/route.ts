import { NextRequest, NextResponse } from "next/server";
import {
  AUTH_COOKIE_NAME,
  createSessionToken,
  DEMO_ACCOUNTS,
} from "@/lib/auth";
import { AuthSession, UserRole } from "@/types";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      role = "user",
      email = "",
      password = "",
      name = "",
    } = body as {
      role?: UserRole;
      email?: string;
      password?: string;
      name?: string;
    };

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    let resolvedName = name.trim();

    if (role === "admin") {
      const admin = DEMO_ACCOUNTS.admin;
      if (normalizedEmail !== admin.email || password !== admin.password) {
        return NextResponse.json(
          {
            error:
              "Invalid admin credentials. Use admin@voltpark.in / admin123.",
          },
          { status: 401 }
        );
      }
      resolvedName = admin.name;
    } else {
      const demoUser = DEMO_ACCOUNTS.user;
      if (normalizedEmail === demoUser.email) {
        if (password !== demoUser.password) {
          return NextResponse.json(
            { error: "Incorrect password for demo driver account." },
            { status: 401 }
          );
        }
        resolvedName = resolvedName || demoUser.name;
      } else if (password.length < 4) {
        return NextResponse.json(
          { error: "Password must be at least 4 characters." },
          { status: 400 }
        );
      } else {
        resolvedName =
          resolvedName || normalizedEmail.split("@")[0] || "EV Driver";
      }
    }

    const session: AuthSession = {
      email: normalizedEmail,
      name: resolvedName,
      role: role === "admin" ? "admin" : "user",
      issuedAt: Date.now(),
    };

    const isHttps =
      request.headers.get("x-forwarded-proto") === "https" ||
      request.nextUrl.protocol === "https:";
    const token = createSessionToken(session);
    const res = NextResponse.json({ session });
    res.cookies.set(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
      secure: isHttps,
    });
    return res;
  } catch {
    return NextResponse.json(
      { error: "Invalid login request." },
      { status: 400 }
    );
  }
}
