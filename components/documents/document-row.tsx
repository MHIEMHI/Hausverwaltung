'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ChevronDown,
  ChevronUp,
  FileAudio,
  FileImage,
  FileText,
  FileVideo,
  Loader2,
  Pencil,
  Trash2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { defaultDocumentFilters } from '@/components/documents/document-filter-sidebar';
import { DocumentPreview } from '@/components/DocumentPreview';
import {
  DocumentRelationFields,
  RelationBadges,
} from '@/components/documents/document-relation-fields';
import {
  resolveRelationItemsFromMaps,
  type PageRelationLabelMaps,
} from '@/components/documents/use-page-relation-label-maps';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import {
  canInlinePreviewDocument,
  type FileCategory,
} from '@convex/classify-file-type';
import type { RelationIdsInput } from '@convex/document-relations';
import { useCRPC, useCRPCClient } from '@/lib/convex/crpc';
import { cn } from '@/lib/utils';
import {
  normalizeRelationIds,
  validateRelationIds,
  type UnitRelationOption,
} from '@/lib/document-relation-rules';

type DocumentItem = {
  id: string;
  title: string;
  description: string | null;
  category: FileCategory;
  uploadedAt: number;
  previewUrl: string;
  originalFileName: string;
  mimeType: string;
  fileSizeBytes: number;
  isSeedData: boolean;
  contactIds: string[];
  propertyIds: string[];
  unitIds: string[];
  tagIds: string[];
  contacts: Array<{ id: string; label: string }>;
  properties: Array<{ id: string; label: string }>;
  units: Array<{ id: string; label: string; propertyId: string; propertyName?: string }>;
  tags: Array<{ id: string; label: string }>;
  contactLinkCount?: number;
  propertyLinkCount?: number;
  unitLinkCount?: number;
  tagLinkCount?: number;
};

type DocumentRowProps = {
  doc: DocumentItem;
  relationLabelMaps?: PageRelationLabelMaps;
  onDeleted: () => void;
  onUpdated: () => void;
};

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(timestamp: number) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(timestamp));
}

function categoryIcon(category: DocumentItem['category']) {
  switch (category) {
    case 'Image':
      return FileImage;
    case 'Video':
      return FileVideo;
    case 'Audio':
      return FileAudio;
    default:
      return FileText;
  }
}

function categoryBadgeVariant(
  category: DocumentItem['category']
): 'default' | 'secondary' | 'outline' {
  switch (category) {
    case 'PDF':
    case 'Document':
      return 'default';
    case 'Image':
    case 'Video':
      return 'secondary';
    default:
      return 'outline';
  }
}

export function DocumentRow({
  doc,
  relationLabelMaps,
  onDeleted,
  onUpdated,
}: DocumentRowProps) {
  const crpc = useCRPC();
  const crpcClient = useCRPCClient();
  const save = useMutation(crpc.documents.save.mutationOptions());
  const remove = useMutation(crpc.documents.remove.mutationOptions());
  const refreshPreview = useMutation({
    mutationFn: (id: string) =>
      crpcClient['documents.actions'].refreshPreviewUrl.query({ id }),
  });

  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(doc.previewUrl);
  const previewRefreshAttemptedRef = useRef(false);
  const fullDocQuery = useQuery({
    ...crpc.documents.get.queryOptions({ id: doc.id }),
    enabled: editing,
  });
  const [title, setTitle] = useState(doc.title);
  const [description, setDescription] = useState(doc.description ?? '');
  const [relations, setRelations] = useState<RelationIdsInput>({
    contactIds: doc.contactIds,
    propertyIds: doc.propertyIds,
    unitIds: doc.unitIds,
    tagIds: doc.tagIds,
  });
  const [relationError, setRelationError] = useState<string | null>(null);
  const [unitsCatalog, setUnitsCatalog] = useState<UnitRelationOption[]>([]);

  const canPreview = canInlinePreviewDocument({
    category: doc.category,
    previewUrl: doc.previewUrl,
    isSeedData: doc.isSeedData,
  });

  useEffect(() => {
    setPreviewUrl(doc.previewUrl);
    previewRefreshAttemptedRef.current = false;
  }, [doc.id, doc.previewUrl]);

  useEffect(() => {
    if (!canPreview) {
      setExpanded(false);
    }
  }, [canPreview]);

  useEffect(() => {
    if (
      !expanded ||
      !canPreview ||
      editing ||
      doc.isSeedData ||
      previewRefreshAttemptedRef.current
    ) {
      return;
    }

    previewRefreshAttemptedRef.current = true;
    void refreshPreview
      .mutateAsync(doc.id)
      .then((result) => {
        setPreviewUrl(result.previewUrl);
      })
      .catch(() => {
        previewRefreshAttemptedRef.current = false;
      });
  }, [canPreview, doc.id, doc.isSeedData, editing, expanded, refreshPreview]);

  useEffect(() => {
    if (!fullDocQuery.data) {
      return;
    }

    setRelations({
      contactIds: fullDocQuery.data.contactIds,
      propertyIds: fullDocQuery.data.propertyIds,
      unitIds: fullDocQuery.data.unitIds,
      tagIds: fullDocQuery.data.tagIds,
    });
  }, [fullDocQuery.data]);

  const CategoryIcon = categoryIcon(doc.category);
  const resolvedContacts = relationLabelMaps
    ? resolveRelationItemsFromMaps(
        doc.contactIds,
        relationLabelMaps.contacts,
        doc.contacts
      )
    : doc.contacts;
  const resolvedTags = relationLabelMaps
    ? resolveRelationItemsFromMaps(doc.tagIds, relationLabelMaps.tags, doc.tags)
    : doc.tags;
  const resolvedProperties = relationLabelMaps
    ? resolveRelationItemsFromMaps(
        doc.propertyIds,
        relationLabelMaps.properties,
        doc.properties
      )
    : doc.properties;
  const resolvedUnits = relationLabelMaps
    ? resolveRelationItemsFromMaps(doc.unitIds, relationLabelMaps.units, doc.units)
    : doc.units;

  async function handlePreviewMediaError() {
    if (previewRefreshAttemptedRef.current || refreshPreview.isPending) {
      return;
    }

    previewRefreshAttemptedRef.current = true;
    try {
      const result = await refreshPreview.mutateAsync(doc.id);
      setPreviewUrl(result.previewUrl);
    } catch {
      // Keep showing the preview error state.
    }
  }

  async function handleSave() {
    const normalizedRelations = normalizeRelationIds(relations, unitsCatalog);
    const validation = validateRelationIds(normalizedRelations, unitsCatalog);
    if (!validation.valid) {
      setRelationError(validation.message);
      return;
    }

    setRelationError(null);
    try {
      await save.mutateAsync({
        id: doc.id,
        title: title.trim(),
        description: description.trim() || null,
        ...normalizedRelations,
      });
      setEditing(false);
      onUpdated();
    } catch (error) {
      setRelationError(
        error instanceof Error ? error.message : 'Failed to save document'
      );
    }
  }

  function startEditing() {
    setEditing(true);
    setRelationError(null);
    setUnitsCatalog([]);
    setRelations({
      contactIds: doc.contactIds,
      propertyIds: doc.propertyIds,
      unitIds: doc.unitIds,
      tagIds: doc.tagIds,
    });
  }

  function cancelEdit() {
    setEditing(false);
    setRelationError(null);
    setTitle(doc.title);
    setDescription(doc.description ?? '');
    setRelations({
      contactIds: doc.contactIds,
      propertyIds: doc.propertyIds,
      unitIds: doc.unitIds,
      tagIds: doc.tagIds,
    });
  }

  return (
    <article
      className={cn(
        'overflow-hidden rounded-xl ring-1 ring-border/80 transition-shadow',
        expanded && !editing && 'shadow-sm',
        editing && 'ring-primary/30'
      )}
    >
      <div className="space-y-3 bg-card p-4">
        <div className="flex gap-4">
          <div
            aria-hidden
            className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-muted/60 ring-1 ring-border/60"
          >
            <CategoryIcon className="size-5 text-muted-foreground" />
          </div>

          <div className="min-w-0 flex-1">
            {editing ? (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor={`doc-title-${doc.id}`}>Title</Label>
                  <Input
                    id={`doc-title-${doc.id}`}
                    onChange={(event) => setTitle(event.target.value)}
                    value={title}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`doc-description-${doc.id}`}>Description</Label>
                  <Input
                    id={`doc-description-${doc.id}`}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder="Optional description"
                    value={description}
                  />
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                  <h3 className="text-base font-semibold leading-snug">
                    {doc.title}
                  </h3>
                  <Badge variant={categoryBadgeVariant(doc.category)}>
                    {doc.category}
                  </Badge>
                </div>
                <div className="flex shrink-0 flex-col gap-1 sm:flex-row sm:items-start">
                  <Button
                    onClick={startEditing}
                    size="sm"
                    type="button"
                    variant="outline"
                  >
                    <Pencil aria-hidden className="size-4" />
                    Edit
                  </Button>
                  {canPreview ? (
                    <Button
                      onClick={() => setExpanded((value) => !value)}
                      size="sm"
                      type="button"
                      variant="outline"
                    >
                      {expanded ? (
                        <ChevronUp aria-hidden className="size-4" />
                      ) : (
                        <ChevronDown aria-hidden className="size-4" />
                      )}
                      Preview
                    </Button>
                  ) : (
                    <Button disabled size="sm" type="button" variant="outline">
                      No preview available
                    </Button>
                  )}
                  <Button
                    disabled={remove.isPending}
                    onClick={async () => {
                      await remove.mutateAsync({ id: doc.id });
                      onDeleted();
                    }}
                    size="sm"
                    type="button"
                    variant="ghost"
                  >
                    <Trash2 aria-hidden className="size-4" />
                    Delete
                  </Button>
                </div>
              </div>
            )}
          </div>

          {editing ? (
            <div className="flex shrink-0 flex-col gap-1 sm:flex-row sm:items-start">
              <Button
                disabled={save.isPending || !title.trim()}
                onClick={handleSave}
                size="sm"
                type="button"
              >
                {save.isPending ? (
                  <Loader2 aria-hidden className="size-4 animate-spin" />
                ) : null}
                Save
              </Button>
              <Button onClick={cancelEdit} size="sm" type="button" variant="ghost">
                Cancel
              </Button>
            </div>
          ) : null}
        </div>

        {!editing ? (
          <div className="space-y-2">
            {doc.description ? (
              <p className="text-sm leading-relaxed text-muted-foreground">
                {doc.description}
              </p>
            ) : null}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
              <span className="break-all font-medium text-foreground/80">
                {doc.originalFileName}
              </span>
              <span aria-hidden className="text-border">·</span>
              <span>{formatBytes(doc.fileSizeBytes)}</span>
              <span aria-hidden className="text-border">·</span>
              <span>{formatDate(doc.uploadedAt)}</span>
            </div>
          </div>
        ) : null}

        {editing ? (
          <>
            <DocumentRelationFields
              disabled={fullDocQuery.isLoading}
              onChange={setRelations}
              onUnitsCatalogChange={setUnitsCatalog}
              onValidationChange={setRelationError}
              value={relations}
            />
            {relationError ? (
              <p className="text-sm text-destructive">{relationError}</p>
            ) : null}
          </>
        ) : (
          <RelationBadges
            contacts={resolvedContacts}
            linkCounts={{
              contacts: doc.contactLinkCount ?? doc.contactIds.length,
              properties: doc.propertyLinkCount ?? doc.propertyIds.length,
              units: doc.unitLinkCount ?? doc.unitIds.length,
              tags: doc.tagLinkCount ?? doc.tagIds.length,
            }}
            properties={resolvedProperties}
            tags={resolvedTags}
            units={resolvedUnits}
          />
        )}
      </div>

      {expanded && !editing && canPreview ? (
        <>
          <Separator />
          <div className="bg-muted/20 p-4">
            {refreshPreview.isPending && !doc.isSeedData ? (
              <div className="flex min-h-40 items-center justify-center rounded-lg border border-border bg-muted/30">
                <Loader2 aria-hidden className="size-6 animate-spin text-muted-foreground" />
                <span className="sr-only">Loading preview</span>
              </div>
            ) : (
              <DocumentPreview
                category={doc.category}
                fileName={doc.originalFileName}
                fileUrl={previewUrl}
                key={previewUrl || doc.id}
                onMediaError={() => {
                  void handlePreviewMediaError();
                }}
              />
            )}
          </div>
        </>
      ) : null}
    </article>
  );
}

export function useInvalidateDocuments() {
  const crpc = useCRPC();
  const queryClient = useQueryClient();

  return async function invalidateDocuments() {
    await queryClient.invalidateQueries({
      queryKey: ['documents'],
    });
    await queryClient.invalidateQueries({
      queryKey: crpc.documents.count.queryOptions({
        filters: defaultDocumentFilters(),
      }).queryKey,
    });
  };
}
