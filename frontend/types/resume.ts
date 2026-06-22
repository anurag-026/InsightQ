export interface ResumeHeader {
  name: string;
  title: string;
  phone: string;
  email: string;
  linkedin: string;
  github: string;
}

export interface ExperienceEntry {
  role: string;
  period: string;
  company: string;
  bullets: string[];
}

export interface ProjectEntry {
  name: string;
  link: string;
  linkLabel: string;
  stack: string;
  bullets: string[];
}

export type ResumeSection =
  | { title: string; type: "text"; content: string }
  | { title: string; type: "skills"; content: string[] }
  | { title: string; type: "experience"; content: ExperienceEntry[] }
  | { title: string; type: "projects"; content: ProjectEntry[] }
  | { title: string; type: "education"; content: string }
  | { title: string; type: "list"; content: string[] };

export interface ResumeContent {
  header: ResumeHeader;
  sections: ResumeSection[];
  generatedAt: string;
}
