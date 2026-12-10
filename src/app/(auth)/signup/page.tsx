import type { Metadata } from "next";
import { AuthPending } from "@/components/app/auth-pending";

export const metadata: Metadata = { title: "Create account" };

export default function SignupPage() {
  return <AuthPending mode="signup" />;
}
