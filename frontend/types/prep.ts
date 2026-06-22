export interface PrepGuideBlock {
  id: string;
  title: string;
  markdown: string;
}

export interface PrepQuestion {
  id: string;
  number: string;
  title: string;
  answer: string;
}

export interface PrepModule {
  slug: string;
  title: string;
  kind: "project" | "topic";
  navGroup: "Projects" | "Topics";
  description?: string;
  guideBlocks: PrepGuideBlock[];
  questions: PrepQuestion[];
}

export interface PrepModulesData {
  modules: PrepModule[];
  generatedAt: string;
}

export interface SearchableQuestion {
  id: string;
  moduleSlug: string;
  moduleTitle: string;
  number: string;
  title: string;
  source: "prep" | "legacy";
}
