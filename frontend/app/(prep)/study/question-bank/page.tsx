import type { Metadata } from "next";
import { QuestionBankView } from "@/components/features/study/QuestionBankView";

export const metadata: Metadata = {
  title: "Legacy Question Bank",
  description:
    "230 resume-tailored interview questions across 14 sections with expandable answers.",
};

export default function QuestionBankPage() {
  return <QuestionBankView />;
}
