import type { Metadata } from "next";
import { HowStub } from "@/components/how/how-stub";

export const metadata: Metadata = { title: "How it works" };

export default function HowItWorks() {
  return <HowStub />;
}
