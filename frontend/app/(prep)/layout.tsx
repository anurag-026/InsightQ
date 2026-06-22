import { StudyShell } from "@/components/features/study/StudyShell";

export default function PrepHubLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <StudyShell>{children}</StudyShell>;
}
