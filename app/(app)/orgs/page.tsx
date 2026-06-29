'use client';

import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  activateOrganization,
  goToAppLanding,
} from '@/lib/activate-organization';
import { authClient } from '@/lib/convex/auth-client';
import { useCRPC } from '@/lib/convex/crpc';
import { useAuthReady } from '@/lib/use-auth-ready';
import {
  getDefaultOrgId,
  setDefaultOrgId,
} from '@/lib/org-preferences';
import { useWorkspaceOrg } from '@/lib/use-workspace-org';

const inputClass =
  'w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none transition-colors focus:border-primary';

function slugify(name: string) {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);

  return `${base || 'org'}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function OrganizationsPage() {
  const crpc = useCRPC();
  const { authReady, authLoading, isAuthenticated } = useAuthReady();
  const { organizations, activeOrg, isPending: orgsLoading } = useWorkspaceOrg();

  const [createName, setCreateName] = useState('');
  const [joinName, setJoinName] = useState('Hausverwaltung Demo');
  const [saveAsDefault, setSaveAsDefault] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const joinByName = useMutation(crpc.organizations.joinByName.mutationOptions());
  const seedDemo = useMutation(crpc.organizations.seedDemo.mutationOptions());
  const seedDemoLibrary = useMutation(crpc.documents.seedDemoLibrary.mutationOptions());
  const activateOrgMutation = useMutation(
    crpc.organizations.activate.mutationOptions()
  );

  const defaultOrgId = getDefaultOrgId();
  const defaultOrg = organizations?.find((org) => org.id === defaultOrgId);
  const actionsDisabled = busy || authLoading || !authReady;

  async function continueWithOrg(organizationId: string) {
    setError(null);
    setBusy(true);
    try {
      await activateOrganization(
        (args) => activateOrgMutation.mutateAsync(args),
        organizationId
      );
      if (saveAsDefault) {
        setDefaultOrgId(organizationId);
      }
      goToAppLanding('/documents', organizationId);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not activate organization'
      );
      setBusy(false);
    }
  }

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = createName.trim();
    if (!name) return;

    setError(null);
    setBusy(true);
    try {
      const result = await authClient.organization.create({
        name,
        slug: slugify(name),
      });
      if (result.error) {
        throw new Error(result.error.message ?? 'Could not create organization');
      }
      if (!result.data?.id) {
        throw new Error('Organization was not created');
      }
      await continueWithOrg(result.data.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create organization');
      setBusy(false);
    }
  }

  async function handleJoin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = joinName.trim();
    if (!name) return;

    setError(null);
    setBusy(true);
    try {
      const joined = await joinByName.mutateAsync({ name });
      await continueWithOrg(joined.organizationId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not join organization');
      setBusy(false);
    }
  }

  async function handleSeedDemo() {
    setError(null);
    setBusy(true);
    try {
      const seeded = await seedDemo.mutateAsync({});
      await activateOrganization(
        (args) => activateOrgMutation.mutateAsync(args),
        seeded.organizationId
      );
      if (saveAsDefault) {
        setDefaultOrgId(seeded.organizationId);
      }
      await seedDemoLibrary.mutateAsync({
        organizationId: seeded.organizationId,
      });
      goToAppLanding('/documents', seeded.organizationId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load demo data');
      setBusy(false);
    }
  }

  if (authLoading || (isAuthenticated && !authReady)) {
    return (
      <div className="mx-auto flex min-h-[70vh] w-full max-w-lg flex-col justify-center">
        <p className="text-center text-sm text-muted-foreground">
          Preparing your session…
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="mx-auto flex min-h-[70vh] w-full max-w-lg flex-col justify-center">
        <p className="text-center text-sm text-muted-foreground">
          Sign in to choose an organization.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[70vh] w-full max-w-lg flex-col justify-center space-y-8">
      <div className="space-y-2 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
          Hausverwaltung
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">
          Choose your organization
        </h1>
        <p className="text-sm text-muted-foreground leading-6">
          Pick a workspace to continue. You can switch organizations anytime from
          the top-left menu.
        </p>
      </div>

      <label className="flex items-center gap-2 text-sm text-muted-foreground">
        <input
          checked={saveAsDefault}
          className="size-4 rounded border border-border"
          onChange={(event) => setSaveAsDefault(event.target.checked)}
          type="checkbox"
        />
        Remember as my default organization
      </label>

      {defaultOrg ? (
        <section className="space-y-3 rounded-lg border border-border bg-muted/30 p-4">
          <h2 className="text-sm font-medium">Default organization</h2>
          <p className="text-sm text-muted-foreground">{defaultOrg.name}</p>
          <Button
            className="w-full"
            disabled={actionsDisabled}
            onClick={() => continueWithOrg(defaultOrg.id)}
            type="button"
          >
            Continue with {defaultOrg.name}
          </Button>
        </section>
      ) : null}

      {organizations && organizations.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-sm font-medium">Your organizations</h2>
          <ul className="space-y-2">
            {organizations.map((org) => (
              <li
                className="flex items-center justify-between gap-3 rounded-md border border-border px-4 py-3"
                key={org.id}
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{org.name}</p>
                  {activeOrg?.id === org.id ? (
                    <p className="text-xs text-muted-foreground">Currently active</p>
                  ) : null}
                </div>
                <Button
                  disabled={actionsDisabled}
                  onClick={() => continueWithOrg(org.id)}
                  size="sm"
                  type="button"
                >
                  Open
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ) : orgsLoading ? (
        <p className="text-center text-sm text-muted-foreground">
          Loading organizations…
        </p>
      ) : null}

      <section className="space-y-3 rounded-lg border border-dashed border-border p-4">
        <h2 className="text-sm font-medium">Shared demo</h2>
        <p className="text-sm text-muted-foreground leading-6">
          Loads &quot;Hausverwaltung Demo&quot; with sample contacts, properties,
          units, tags, and about 48 documents ready to browse and filter.
        </p>
        <Button
          disabled={actionsDisabled}
          onClick={handleSeedDemo}
          type="button"
          variant="outline"
        >
          {seedDemo.isPending || seedDemoLibrary.isPending
            ? 'Preparing demo…'
            : 'Load demo organization'}
        </Button>
      </section>

      <form className="space-y-3" onSubmit={handleJoin}>
        <h2 className="text-sm font-medium">Join by name</h2>
        <input
          className={inputClass}
          onChange={(event) => setJoinName(event.target.value)}
          placeholder="Organization name"
          value={joinName}
        />
        <Button
          className="w-full"
          disabled={actionsDisabled}
          type="submit"
          variant="outline"
        >
          Join organization
        </Button>
      </form>

      <form className="space-y-3" onSubmit={handleCreate}>
        <h2 className="text-sm font-medium">Create new</h2>
        <input
          className={inputClass}
          onChange={(event) => setCreateName(event.target.value)}
          placeholder="Organization name"
          required
          value={createName}
        />
        <Button className="w-full" disabled={actionsDisabled} type="submit">
          Create and continue
        </Button>
      </form>

      {error ? (
        <p className="text-center text-sm text-destructive">{error}</p>
      ) : null}
    </div>
  );
}
