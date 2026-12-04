import type { Metadata } from "next";
import { ComingSoon } from "@/components/app/coming-soon";

export const metadata: Metadata = { title: "Developers" };

export default function DevelopersPage() {
  return <ComingSoon title="Developers" />;
}
