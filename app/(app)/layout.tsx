'use client';

import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, type ReactNode } from 'react';

import { OrgSwitcher } from '@/components/org-switcher';
import { usePrefetchRelationOptions } from '@/components/documents/use-prefetch-relation-options';
import { Button } from '@/components/ui/button';
import { useSignOutMutationOptions } from '@/lib/convex/auth-client';
import { clearDefaultOrgId } from '@/lib/org-preferences';
import { clearPendingOrgId, useWorkspaceOrg } from '@/lib/use-workspace-org';
import { cn } from '@/lib/utils';

const tabs = [
  { href: '/admin', label: 'Admin' },
  { href: '/documents', label: 'Documents' },
];

export default function AppLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const isOrgPicker = pathname === '/orgs';
  const { activeOrganizationId, isPending } = useWorkspaceOrg();
  const signOut = useMutation(useSignOutMutationOptions());
  const isSigningOut = useRef(false);

  usePrefetchRelationOptions({
    orgId: isOrgPicker ? null : activeOrganizationId,
  });

  useEffect(() => {
    if (isOrgPicker || isPending || isSigningOut.current) {
      return;
    }

    if (!activeOrganizationId) {
      router.replace('/orgs');
    }
  }, [activeOrganizationId, isOrgPicker, isPending, router]);

  async function handleSignOut() {
    isSigningOut.current = true;
    clearPendingOrgId();
    clearDefaultOrgId();
    try {
      await signOut.mutateAsync();
    } finally {
      window.location.assign('/');
    }
  }

  if (!isOrgPicker && isPending) {
    return (
      <div className="flex min-h-svh items-center justify-center text-sm text-muted-foreground">
        Loading workspace…
      </div>
    );
  }

  if (!isOrgPicker && !activeOrganizationId) {
    return null;
  }

  return (
    <div className="min-h-svh bg-background">
      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-4 px-6">
          <div className="flex min-w-0 items-center gap-6">
            <OrgSwitcher />
            {!isOrgPicker ? (
              <nav className="flex items-center gap-1 rounded-lg bg-muted/50 p-1 ring-1 ring-border/60">
                {tabs.map((tab) => {
                  const isActive = pathname.startsWith(tab.href);
                  return (
                    <Link
                      className={cn(
                        'rounded-md px-3.5 py-1.5 text-sm font-medium transition-all',
                        isActive
                          ? 'bg-background text-foreground shadow-sm ring-1 ring-border/60'
                          : 'text-muted-foreground hover:bg-background/60 hover:text-foreground'
                      )}
                      href={tab.href}
                      key={tab.href}
                    >
                      {tab.label}
                    </Link>
                  );
                })}
              </nav>
            ) : null}
          </div>
          <div className="flex items-center gap-3">
            <Button
              disabled={signOut.isPending}
              onClick={handleSignOut}
              size="sm"
              variant="outline"
            >
              {signOut.isPending ? 'Signing out…' : 'Sign out'}
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-6 py-8">{children}</main>
    </div>
  );
}
