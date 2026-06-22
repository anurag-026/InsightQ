"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/cn";

interface AnswerMarkdownProps {
  content: string;
  className?: string;
}

export function AnswerMarkdown({ content, className }: AnswerMarkdownProps) {
  return (
    <div className={cn("answer-markdown", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
        h1: ({ children }) => (
          <h4 className="mb-stack-sm mt-stack-md font-body-lg text-body-lg font-semibold text-on-surface first:mt-0">
            {children}
          </h4>
        ),
        h2: ({ children }) => (
          <h4 className="mb-stack-sm mt-stack-md font-body-lg text-body-lg font-semibold text-on-surface first:mt-0">
            {children}
          </h4>
        ),
        h3: ({ children }) => (
          <h5 className="mb-unit mt-stack-sm font-label-md text-label-md font-semibold text-on-surface first:mt-0">
            {children}
          </h5>
        ),
        p: ({ children }) => (
          <p className="mb-stack-sm font-body-md text-body-md leading-relaxed text-on-surface last:mb-0">
            {children}
          </p>
        ),
        ul: ({ children }) => (
          <ul className="mb-stack-sm ml-stack-md list-disc space-y-unit font-body-md text-body-md text-on-surface">
            {children}
          </ul>
        ),
        ol: ({ children }) => (
          <ol className="mb-stack-sm ml-stack-md list-decimal space-y-unit font-body-md text-body-md text-on-surface">
            {children}
          </ol>
        ),
        li: ({ children }) => <li className="leading-relaxed">{children}</li>,
        blockquote: ({ children }) => (
          <blockquote className="mb-stack-sm border-l-4 border-primary-container bg-primary-fixed/30 px-stack-md py-stack-sm font-body-md text-body-md italic text-on-surface">
            {children}
          </blockquote>
        ),
        strong: ({ children }) => (
          <strong className="font-semibold text-on-surface">{children}</strong>
        ),
        em: ({ children }) => <em className="italic">{children}</em>,
        code: ({ className: codeClass, children }) => {
          if (!codeClass) {
            return (
              <code className="rounded bg-surface-container px-1 py-0.5 font-mono text-[13px] text-on-surface">
                {children}
              </code>
            );
          }
          return (
            <code className="block font-mono text-[13px] leading-relaxed text-on-surface">
              {children}
            </code>
          );
        },
        pre: ({ children, className: codeClass }) => {
          const child = String(children ?? "");
          const isMermaid =
            codeClass?.includes("language-mermaid") ||
            (typeof children === "string" && child.trim().startsWith("flowchart"));
          if (isMermaid) {
            return (
              <div className="mb-stack-sm">
                <p className="mb-unit font-label-sm text-label-sm text-on-surface-variant">
                  Diagram (mermaid)
                </p>
                <pre className="overflow-x-auto rounded-lg border border-outline-variant bg-surface-container p-stack-sm font-mono text-[13px] leading-relaxed text-on-surface">
                  {children}
                </pre>
              </div>
            );
          }
          return (
            <pre className="mb-stack-sm overflow-x-auto rounded-lg border border-outline-variant bg-surface-container p-stack-sm">
              {children}
            </pre>
          );
        },
        table: ({ children }) => (
          <div className="mb-stack-sm overflow-x-auto rounded-lg border border-outline-variant">
            <table className="w-full min-w-[480px] border-collapse text-left">
              {children}
            </table>
          </div>
        ),
        thead: ({ children }) => (
          <thead className="bg-surface-container">{children}</thead>
        ),
        th: ({ children }) => (
          <th className="border-b border-outline-variant px-stack-sm py-stack-sm font-label-sm text-label-sm text-on-surface">
            {children}
          </th>
        ),
        td: ({ children }) => (
          <td className="border-b border-outline-variant px-stack-sm py-stack-sm align-top font-body-md text-body-md text-on-surface-variant">
            {children}
          </td>
        ),
        hr: () => <hr className="my-stack-md border-outline-variant" />,
        a: ({ href, children }) => (
          <a
            href={href}
            className="text-primary-container underline underline-offset-2 hover:text-primary"
            target="_blank"
            rel="noopener noreferrer"
          >
            {children}
          </a>
        ),
      }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
