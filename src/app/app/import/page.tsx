import type { Metadata } from "next";
import { ComingSoon } from "@/components/app/coming-soon";

export const metadata: Metadata = { title: "Import" };

export default function ImportPage() {
  return <ComingSoon title="Import" />;
}
