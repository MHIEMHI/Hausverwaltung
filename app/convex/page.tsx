export default function ConvexPage() {
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-2xl flex-col gap-6 px-6 py-10 text-sm">
      <header className="space-y-2">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
          Hausverwaltung DMS
        </p>
        <h1 className="font-medium text-2xl tracking-tight">Backend ready</h1>
        <p className="max-w-xl text-muted-foreground leading-6">
          The DMS schema is deployed. CRUD and document APIs will be added in
          the next steps.
        </p>
      </header>
    </main>
  );
}
