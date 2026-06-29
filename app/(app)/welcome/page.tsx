import Link from 'next/link';

const cards = [
  {
    href: '/admin',
    title: 'Admin',
    description:
      'Manage contacts, properties, units, and tags for your organization.',
  },
  {
    href: '/documents',
    title: 'Documents (DMS)',
    description:
      'Upload files, preview PDFs and media, link documents to contacts, properties, units, and tags, then filter at scale.',
  },
];

export default function WelcomePage() {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Welcome</h1>
        <p className="text-sm text-muted-foreground">
          You are working in your active organization. Switch workspace from the
          header if needed.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {cards.map((card) => (
          <Link
            className="group rounded-lg border border-border p-6 transition-colors hover:border-primary hover:bg-muted/40"
            href={card.href}
            key={card.href}
          >
            <h2 className="text-lg font-medium tracking-tight">{card.title}</h2>
            <p className="mt-2 text-sm text-muted-foreground leading-6">
              {card.description}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
