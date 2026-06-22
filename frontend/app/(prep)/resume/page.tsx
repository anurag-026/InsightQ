import type { Metadata } from "next";
import { ResumeView } from "@/components/features/study/ResumeView";

export const metadata: Metadata = {
  title: "Resume",
  description: "Anurag Mishra — Core Java Developer resume.",
};

export default function ResumePage() {
  return <ResumeView />;
}
