'use client';

import { ChevronDownIcon } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  activateOrganization,
  goToAppLanding,
} from '@/lib/activate-organization';
import { useCRPC } from '@/lib/convex/crpc';
import { useWorkspaceOrg } from '@/lib/use-workspace-org';
import { cn } from '@/lib/utils';

export function OrgSwitcher() {
  const pathname = usePathname();
  const isOrgPicker = pathname === '/orgs';
  const crpc = useCRPC();
  const { activeOrg, organizations } = useWorkspaceOrg();
  const activateOrgMutation = useMutation(
    crpc.organizations.activate.mutationOptions()
  );
  const [busyId, setBusyId] = useState<string | null>(null);

  async function switchOrg(organizationId: string) {
    if (organizationId === activeOrg?.id) {
      return;
    }

    setBusyId(organizationId);
    try {
      await activateOrganization(
        (args) => activateOrgMutation.mutateAsync(args),
        organizationId
      );
      if (isOrgPicker) {
        goToAppLanding('/documents', organizationId);
        return;
      }
      window.location.assign(pathname);
    } catch {
      setBusyId(null);
    }
  }

  const label = activeOrg?.name ?? 'Select organization';

  if (isOrgPicker) {
    return (
      <span className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
        Hausverwaltung
      </span>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="inline-flex h-8 max-w-[14rem] items-center gap-1.5 rounded-md px-2 text-sm font-medium text-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
        disabled={busyId !== null}
      >
        <span className="truncate">{label}</span>
        <ChevronDownIcon className="size-4 shrink-0 opacity-60" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Switch organization</DropdownMenuLabel>
          {organizations?.length ? (
            organizations.map((org) => (
              <DropdownMenuItem
                className={cn(org.id === activeOrg?.id && 'bg-muted font-medium')}
                disabled={busyId !== null}
                key={org.id}
                onClick={() => switchOrg(org.id)}
              >
                <span className="truncate">{org.name}</span>
              </DropdownMenuItem>
            ))
          ) : (
            <DropdownMenuItem disabled>No organizations yet</DropdownMenuItem>
          )}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href="/orgs" />}>
          Manage organizations…
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
