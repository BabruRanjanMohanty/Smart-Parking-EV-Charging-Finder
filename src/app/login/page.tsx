import { redirect } from "next/navigation";
import LoginForm from "@/components/LoginForm";
import { getServerSession } from "@/lib/auth";
import { UserRole } from "@/types";

export const dynamic = "force-dynamic";

export default async function LoginPage(props: {
  searchParams: Promise<{ role?: string }>;
}) {
  const session = await getServerSession();
  const params = await props.searchParams;
  const initialRole: UserRole = params.role === "admin" ? "admin" : "user";

  if (session) {
    redirect(session.role === "admin" ? "/admin" : "/");
  }

  return <LoginForm initialRole={initialRole} />;
}
