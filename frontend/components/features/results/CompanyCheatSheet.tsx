import { Card } from "@/components/ui/Card";
import type { CompanyCheatSheetRow } from "@/lib/constants/interview-questions";

interface CompanyCheatSheetProps {
  rows: CompanyCheatSheetRow[];
}

export function CompanyCheatSheet({ rows }: CompanyCheatSheetProps) {
  return (
    <div className="space-y-stack-md">
      <Card variant="filled" padding="md" className="border border-primary-fixed">
        <p className="font-body-md text-body-md text-on-surface-variant">
          Use this table before each interview to know which sections to drill.
          Re-read §1 (traps), §2 (NeoBank), and the row for your target company.
        </p>
      </Card>

      <div className="overflow-x-auto rounded-xl border border-outline-variant">
        <table className="w-full min-w-[640px] border-collapse text-left">
          <thead>
            <tr className="border-b border-outline-variant bg-surface-container">
              <th className="px-stack-md py-stack-sm font-label-md text-label-md text-on-surface">
                Company
              </th>
              <th className="px-stack-md py-stack-sm font-label-md text-label-md text-on-surface">
                Typical SDE-1 loop
              </th>
              <th className="px-stack-md py-stack-sm font-label-md text-label-md text-on-surface">
                Where questions concentrate
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.company}
                className="border-b border-outline-variant last:border-b-0 odd:bg-surface-container-lowest even:bg-surface-container-low"
              >
                <td className="px-stack-md py-stack-md align-top font-label-md text-label-md font-medium text-on-surface">
                  {row.company}
                </td>
                <td className="px-stack-md py-stack-md align-top font-body-md text-body-md text-on-surface-variant">
                  {row.loop}
                </td>
                <td className="px-stack-md py-stack-md align-top font-body-md text-body-md text-on-surface-variant">
                  {row.focus}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
