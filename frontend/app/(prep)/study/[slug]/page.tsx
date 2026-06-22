import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectModuleView } from "@/components/features/study/ProjectModuleView";
import { TopicModuleView } from "@/components/features/study/TopicModuleView";
import {
  getPrepModule,
  PREP_MODULE_SLUGS,
} from "@/lib/constants/prep-data";

interface ModulePageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return PREP_MODULE_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: ModulePageProps): Promise<Metadata> {
  const { slug } = await params;
  const mod = getPrepModule(slug);
  if (!mod) return { title: "Not found" };
  return {
    title: mod.title,
    description: mod.description ?? `${mod.title} interview prep guide`,
  };
}

export default async function ModulePage({ params }: ModulePageProps) {
  const { slug } = await params;
  const mod = getPrepModule(slug);
  if (!mod) notFound();

  if (mod.kind === "project") {
    return <ProjectModuleView module={mod} />;
  }

  return <TopicModuleView module={mod} />;
}
