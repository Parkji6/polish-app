import Link from "next/link";

const LINKS = [
  { href: "/vocab", label: "Practice" },
  { href: "/vocab/words", label: "Words" },
  { href: "/vocab/import", label: "Upload" },
];

export default function VocabHeader({ current }: { current: string }) {
  return (
    <nav className="sticky top-0 z-10 bg-bd-bg border-b border-bd-rule">
      <div className="flex items-center gap-3 px-4 md:px-14 py-3">
        <Link href="/" className="bd-mono text-bd-ink2 hover:text-bd-ink flex-1">
          ← Wróć
        </Link>
        {LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={`bd-pill ${current === link.href ? "bd-pill-on" : ""}`}
            style={{ padding: "4px 8px" }}
          >
            {link.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
