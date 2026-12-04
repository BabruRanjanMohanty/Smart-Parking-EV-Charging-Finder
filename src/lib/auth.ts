import crypto from "crypto";
import { cookies } from "next/headers";
import { AuthSession, UserRole } from "@/types";

export const AUTH_COOKIE_NAME = "voltpark_auth";

const SESSION_SECRET =
  process.env.VOLTPARK_AUTH_SECRET || "voltpark-city-demo-secret-2026";

export const DEMO_ACCOUNTS: Record<
  UserRole,
  { email: string; password: string; name: string }
> = {
  user: {
    email: "driver@voltpark.in",
    password: "user123",
    name: "Aarav Sharma",
  },
  admin: {
    email: "admin@voltpark.in",
    password: "admin123",
    name: "City Operations Admin",
  },
};

function signPayload(payloadB64: string): string {
  return crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(payloadB64)
    .digest("base64url");
}

export function createSessionToken(session: AuthSession): string {
  const payloadB64 = Buffer.from(JSON.stringify(session), "utf-8").toString(
    "base64url"
  );
  const sig = signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}

export function verifySessionToken(
  token: string | undefined
): AuthSession | null {
  if (!token || !token.includes(".")) return null;
  const [payloadB64, sig] = token.split(".");
  if (!payloadB64 || !sig) return null;

  const expectedSig = signPayload(payloadB64);
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf-8")
    ) as AuthSession;
    if (
      !parsed.email ||
      (parsed.role !== "user" && parsed.role !== "admin")
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function getServerSession(): Promise<AuthSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}
