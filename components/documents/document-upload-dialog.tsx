'use client';

import { FileUp, Loader2 } from 'lucide-react';
import { useRef, useState } from 'react';

import {
  DocumentRelationFields,
  emptyRelationIds,
} from '@/components/documents/document-relation-fields';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { RelationIdsInput } from '@convex/document-relations';
import { useCRPCClient } from '@/lib/convex/crpc';
import {
  normalizeRelationIds,
  validateRelationIds,
  type UnitRelationOption,
} from '@/lib/document-relation-rules';
import { useWorkspaceOrg } from '@/lib/use-workspace-org';

type DocumentUploadDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUploaded: () => Promise<void>;
};

export function DocumentUploadDialog({
  open,
  onOpenChange,
  onUploaded,
}: DocumentUploadDialogProps) {
  const crpcClient = useCRPCClient();
  const { activeOrganizationId } = useWorkspaceOrg();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [relations, setRelations] = useState<RelationIdsInput>(emptyRelationIds());
  const [unitsCatalog, setUnitsCatalog] = useState<UnitRelationOption[]>([]);
  const [relationError, setRelationError] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  function resetForm() {
    setTitle('');
    setDescription('');
    setRelations(emptyRelationIds());
    setUnitsCatalog([]);
    setRelationError(null);
    setSelectedFile(null);
    setUploadError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen && !isUploading) {
      resetForm();
    }
    onOpenChange(nextOpen);
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    setSelectedFile(file);
    setUploadError(null);
  }

  async function handleUpload() {
    if (!selectedFile) {
      setUploadError('Choose a file to upload.');
      return;
    }

    const normalizedRelations = normalizeRelationIds(relations, unitsCatalog);
    const validation = validateRelationIds(normalizedRelations, unitsCatalog);
    if (!validation.valid) {
      setRelationError(validation.message);
      return;
    }

    setUploadError(null);
    setRelationError(null);
    setIsUploading(true);

    try {
      const { uploadUrl, storageKey } = await crpcClient[
        'documents.actions'
      ].requestUpload.query({
        fileName: selectedFile.name,
        mimeType: selectedFile.type || 'application/octet-stream',
        fileSizeBytes: selectedFile.size,
      });

      const uploadResponse = await fetch(uploadUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': selectedFile.type || 'application/octet-stream',
        },
        body: selectedFile,
      });

      if (!uploadResponse.ok) {
        throw new Error(`Upload failed (${uploadResponse.status})`);
      }

      await crpcClient['documents.actions'].completeUpload.query({
        storageKey,
        fileName: selectedFile.name,
        mimeType: selectedFile.type || 'application/octet-stream',
        fileSizeBytes: selectedFile.size,
        title: title.trim() || undefined,
        description: description.trim() || undefined,
        ...normalizedRelations,
      });

      resetForm();
      onOpenChange(false);
      await onUploaded();
    } catch (error) {
      setUploadError(
        error instanceof Error ? error.message : 'Upload failed'
      );
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <Dialog onOpenChange={handleOpenChange} open={open}>
      <DialogContent className="sm:max-w-xl" showCloseButton={!isUploading}>
        <DialogHeader>
          <DialogTitle>Upload document</DialogTitle>
          <DialogDescription>
            Add metadata and link contacts, properties, units, and tags before
            uploading to storage. Select properties first, then add units from
            those properties.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="upload-title">Title</Label>
              <Input
                id="upload-title"
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Optional — defaults to filename"
                value={title}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="upload-description">Description</Label>
              <Input
                id="upload-description"
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Optional"
                value={description}
              />
            </div>
          </div>

          <DocumentRelationFields
            disabled={isUploading}
            onChange={setRelations}
            onUnitsCatalogChange={setUnitsCatalog}
            onValidationChange={setRelationError}
            value={relations}
          />

          {relationError ? (
            <p className="text-sm text-destructive">{relationError}</p>
          ) : null}

          <div className="space-y-2">
            <Label>File</Label>
            <input
              ref={fileInputRef}
              accept="*/*"
              className="hidden"
              disabled={isUploading}
              onChange={handleFileChange}
              type="file"
            />
            <div className="flex flex-wrap items-center gap-2">
              <Button
                disabled={isUploading}
                onClick={() => fileInputRef.current?.click()}
                type="button"
                variant="outline"
              >
                <FileUp aria-hidden className="size-4" />
                Choose file
              </Button>
              {selectedFile ? (
                <span className="truncate text-sm text-muted-foreground">
                  {selectedFile.name} ({Math.round(selectedFile.size / 1024)} KB)
                </span>
              ) : (
                <span className="text-sm text-muted-foreground">
                  No file selected
                </span>
              )}
            </div>
          </div>

          {uploadError ? (
            <p className="text-sm text-destructive">{uploadError}</p>
          ) : null}
        </div>

        <DialogFooter>
          <Button
            disabled={isUploading}
            onClick={() => handleOpenChange(false)}
            type="button"
            variant="outline"
          >
            Cancel
          </Button>
          <Button disabled={isUploading} onClick={handleUpload} type="button">
            {isUploading ? (
              <Loader2 aria-hidden className="size-4 animate-spin" />
            ) : null}
            {isUploading ? 'Uploading…' : 'Upload'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
