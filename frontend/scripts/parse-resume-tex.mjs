/**
 * Parses resume.tex into resume-content.json for the static frontend.
 * Run: node scripts/parse-resume-tex.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "../..");
const TEX_FILE = path.join(REPO_ROOT, "resume.tex");
const OUT_FILE = path.join(__dirname, "../lib/constants/resume-content.json");

function stripLatex(text) {
  return text
    .replace(/%[^\n]*/g, "")
    .replace(/\\textbf\{([^}]*)\}/g, "**$1**")
    .replace(/\\textit\{([^}]*)\}/g, "*$1*")
    .replace(/\\href\{([^}]*)\}\{([^}]*)\}/g, "[$2]($1)")
    .replace(/\\quad/g, " · ")
    .replace(/---/g, " – ")
    .replace(/\\\$/g, "$")
    .replace(/\\textendash/g, "–")
    .replace(/\\rightarrow/g, "→")
    .replace(/\\sim/g, "~")
    .replace(/\\%/g, "%")
    .replace(/\\&/g, "&")
    .replace(/\\\\/g, "")
    .replace(/\\[a-zA-Z]+\*?(\[[^\]]*\])?(\{[^}]*\})?/g, "")
    .replace(/\$([^$]*)\$/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function parseHeader(tex) {
  const nameMatch = tex.match(/\\textbf\{([^}]+)\}/);
  const titleMatch = tex.match(
    /Core Java Developer[^\n\\]+/
  );
  const phoneMatch = tex.match(/\+91\s*\d+/);
  const emailMatch = tex.match(/mailto:([^}]+)/);
  const linkedinMatch = tex.match(/linkedin\.com\/in\/[^/}]+/);
  const githubMatch = tex.match(/github\.com\/[^/}]+/);

  return {
    name: nameMatch ? nameMatch[1] : "ANURAG MISHRA",
    title: titleMatch ? stripLatex(titleMatch[0]) : "Core Java Developer",
    phone: phoneMatch ? phoneMatch[0] : "",
    email: emailMatch ? emailMatch[1] : "",
    linkedin: linkedinMatch ? `https://${linkedinMatch[0]}` : "",
    github: githubMatch ? `https://${githubMatch[0]}` : "",
  };
}

function parseItemize(block) {
  const items = [];
  const itemRegex = /\\item\s+([\s\S]*?)(?=\\item|\\end\{itemize\})/g;
  let m;
  while ((m = itemRegex.exec(block)) !== null) {
    items.push(stripLatex(m[1].replace(/\n/g, " ")));
  }
  return items;
}

function parseSections(tex) {
  const bodyMatch = tex.match(/\\begin\{document\}([\s\S]*)\\end\{document\}/);
  if (!bodyMatch) return [];
  const body = bodyMatch[1];

  const sectionRegex = /\\section\*\{([^}]+)\}([\s\S]*?)(?=\\section\*|$)/g;
  const sections = [];
  let m;

  while ((m = sectionRegex.exec(body)) !== null) {
    const title = m[1];
    const content = m[2].trim();

    if (title === "Summary") {
      sections.push({
        title,
        type: "text",
        content: stripLatex(content.replace(/\n/g, " ")),
      });
      continue;
    }

    if (title === "Technical Skills") {
      const lines = content
        .split("\n")
        .map((l) => stripLatex(l))
        .filter((l) => l && !l.startsWith("%"));
      sections.push({ title, type: "skills", content: lines });
      continue;
    }

    if (title === "Experience") {
      const entries = [];
      const entryRegex =
        /\\textbf\{([^}]+)\}[\s\S]*?\\hfill\s*([^\\]+)[\s\S]*?\\textit\{([^}]+)\}([\s\S]*?)(?=\\textbf\{|$)/g;
      let em;
      while ((em = entryRegex.exec(content)) !== null) {
        entries.push({
          role: stripLatex(em[1]),
          period: stripLatex(em[2]),
          company: stripLatex(em[3]),
          bullets: parseItemize(em[4]),
        });
      }
      sections.push({ title, type: "experience", content: entries });
      continue;
    }

    if (title === "Projects") {
      const entries = [];
      const projRegex =
        /\\textbf\{([^}]+)\}[\s\S]*?\\hfill[\s\S]*?\\href\{([^}]*)\}\{([^}]*)\}[\s\S]*?\\textit\{([^}]+)\}([\s\S]*?)(?=\\textbf\{|$)/g;
      let pm;
      while ((pm = projRegex.exec(content)) !== null) {
        entries.push({
          name: stripLatex(pm[1]),
          link: pm[2],
          linkLabel: pm[3],
          stack: stripLatex(pm[4]),
          bullets: parseItemize(pm[5]),
        });
      }
      sections.push({ title, type: "projects", content: entries });
      continue;
    }

    if (title === "Education") {
      sections.push({
        title,
        type: "education",
        content: stripLatex(content.replace(/\n/g, " ")),
      });
      continue;
    }

    if (title === "Achievements") {
      sections.push({
        title,
        type: "list",
        content: parseItemize(content),
      });
      continue;
    }

    sections.push({
      title,
      type: "text",
      content: stripLatex(content),
    });
  }

  return sections;
}

const tex = fs.readFileSync(TEX_FILE, "utf8");
const output = {
  header: parseHeader(tex),
  sections: parseSections(tex),
  generatedAt: new Date().toISOString(),
};

fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
fs.writeFileSync(OUT_FILE, JSON.stringify(output, null, 2));
console.log(`Wrote resume → ${OUT_FILE} (${output.sections.length} sections)`);
