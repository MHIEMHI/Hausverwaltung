'use client';

import { Building2, Tags, Users, DoorOpen } from 'lucide-react';
import { useState, type ReactNode } from 'react';

import { ContactsAdmin } from '@/components/admin/contacts-admin';
import { PropertiesAdmin } from '@/components/admin/properties-admin';
import { TagsAdmin } from '@/components/admin/tags-admin';
import { UnitsAdmin } from '@/components/admin/units-admin';
import { PageHeader } from '@/components/page-header';
import { cn } from '@/lib/utils';

const entities = [
  {
    id: 'contacts',
    label: 'Contacts',
    description: 'People linked to properties, units, and documents.',
    icon: Users,
  },
  {
    id: 'properties',
    label: 'Properties',
    description: 'Buildings and sites that contain units.',
    icon: Building2,
  },
  {
    id: 'units',
    label: 'Units',
    description: 'Apartments, offices, or spaces within a property.',
    icon: DoorOpen,
  },
  {
    id: 'tags',
    label: 'Tags',
    description: 'Labels for filtering and organizing records.',
    icon: Tags,
  },
] as const;

type EntityId = (typeof entities)[number]['id'];

const adminPanels: Record<EntityId, () => ReactNode> = {
  contacts: () => <ContactsAdmin />,
  properties: () => <PropertiesAdmin />,
  units: () => <UnitsAdmin />,
  tags: () => <TagsAdmin />,
};

export default function AdminPage() {
  const [active, setActive] = useState<EntityId>('contacts');
  const activeEntity = entities.find((entity) => entity.id === active)!;

  return (
    <div className="space-y-8">
      <PageHeader
        description="Manage the core data your organization uses across properties, units, and documents."
        title="Admin"
      />

      <div className="space-y-6">
        <div
          className="inline-flex flex-wrap gap-1 rounded-xl bg-muted/50 p-1 ring-1 ring-border/60"
          role="tablist"
        >
          {entities.map((entity) => {
            const Icon = entity.icon;
            const isActive = active === entity.id;
            return (
              <button
                aria-selected={isActive}
                className={cn(
                  'inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-all',
                  isActive
                    ? 'bg-background text-foreground shadow-sm ring-1 ring-border/60'
                    : 'text-muted-foreground hover:bg-background/60 hover:text-foreground'
                )}
                key={entity.id}
                onClick={() => setActive(entity.id)}
                role="tab"
                type="button"
              >
                <Icon aria-hidden className="size-4 shrink-0 opacity-70" />
                {entity.label}
              </button>
            );
          })}
        </div>

        <p className="text-sm text-muted-foreground">{activeEntity.description}</p>

        <div role="tabpanel">{adminPanels[active]()}</div>
      </div>
    </div>
  );
}
