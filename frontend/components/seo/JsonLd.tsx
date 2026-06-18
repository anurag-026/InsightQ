interface JsonLdProps {
  id?: string;
  data: Record<string, unknown> | Array<Record<string, unknown>>;
}

/**
 * Injects a JSON-LD `<script type="application/ld+json">` block.
 * Use in server components to attach structured data without
 * relying on `next/head`.
 */
export function JsonLd({ id, data }: JsonLdProps) {
  return (
    <script
      id={id}
      type="application/ld+json"
      // Stringifying ensures the payload is escaped properly.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
