import type { Metadata } from "next";
import { AuthPending } from "@/components/app/auth-pending";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return <AuthPending mode="login" />;
}
