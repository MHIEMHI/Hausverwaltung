'use client';

import { Download, ExternalLink, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';

import { buttonVariants } from '@/components/ui/button';
import {
  type FileCategory,
  isInlinePreviewableCategory,
} from '@convex/classify-file-type';
import { cn } from '@/lib/utils';

type DocumentPreviewProps = {
  fileUrl: string;
  category: FileCategory;
  fileName?: string;
  className?: string;
  onMediaError?: () => void;
};

function PreviewFrame({
  children,
  className,
  isLoading,
  hasError,
  errorMessage,
}: {
  children: React.ReactNode;
  className?: string;
  isLoading: boolean;
  hasError: boolean;
  errorMessage?: string;
}) {
  return (
    <div
      className={cn(
        'relative flex min-h-40 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted/30',
        className
      )}
    >
      {isLoading ? (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/70">
          <Loader2 aria-hidden className="size-6 animate-spin text-muted-foreground" />
          <span className="sr-only">Loading preview</span>
        </div>
      ) : null}
      {hasError ? (
        <div className="flex flex-col items-center gap-2 px-4 text-center text-sm text-muted-foreground">
          <p>{errorMessage ?? 'Preview unavailable'}</p>
        </div>
      ) : (
        children
      )}
    </div>
  );
}

function NoPreviewAvailable({
  className,
  fileName,
  fileUrl,
}: {
  className?: string;
  fileName?: string;
  fileUrl?: string;
}) {
  return (
    <PreviewFrame className={className} hasError={false} isLoading={false}>
      <div className="flex flex-col items-center gap-2 px-4 py-5 text-center">
        <p className="text-xs text-muted-foreground">No preview available</p>
        {fileUrl ? (
          <a
            className={cn(
              buttonVariants({ variant: 'ghost', size: 'sm' }),
              'h-7 text-xs text-muted-foreground'
            )}
            download={fileName}
            href={fileUrl}
            rel="noopener noreferrer"
          >
            <Download aria-hidden className="size-3.5" />
            Download file
          </a>
        ) : null}
      </div>
    </PreviewFrame>
  );
}

function PdfPreview({
  fileUrl,
  fileName,
  className,
  onMediaError,
}: Omit<DocumentPreviewProps, 'category'>) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [fileUrl]);

  if (hasError) {
    return (
      <PreviewFrame
        className={className}
        errorMessage="PDF preview unavailable"
        hasError
        isLoading={false}
      >
        {null}
      </PreviewFrame>
    );
  }

  return (
    <PreviewFrame className={cn('min-h-96', className)} hasError={false} isLoading={false}>
      <div className="relative h-96 w-full bg-background">
        <object
          aria-label={fileName ?? 'PDF preview'}
          className="h-full w-full"
          data={fileUrl}
          onError={() => {
            setHasError(true);
            onMediaError?.();
          }}
          type="application/pdf"
        >
          <iframe
            className="h-full w-full border-0"
            src={fileUrl}
            title={fileName ?? 'PDF preview'}
          />
        </object>
        <a
          className={cn(
            buttonVariants({ variant: 'secondary', size: 'sm' }),
            'absolute top-2 right-2 h-7 gap-1.5 bg-background/90 text-xs shadow-sm backdrop-blur-sm'
          )}
          href={fileUrl}
          rel="noopener noreferrer"
          target="_blank"
        >
          <ExternalLink aria-hidden className="size-3.5" />
          Open PDF
        </a>
      </div>
    </PreviewFrame>
  );
}

function MediaPreview({
  category,
  fileUrl,
  fileName,
  className,
  onMediaError,
}: DocumentPreviewProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  function handleMediaError() {
    setHasError(true);
    setIsLoading(false);
    onMediaError?.();
  }

  if (!isInlinePreviewableCategory(category)) {
    return (
      <NoPreviewAvailable
        className={className}
        fileName={fileName}
        fileUrl={fileUrl}
      />
    );
  }

  if (category === 'Image') {
    return (
      <PreviewFrame
        className={className}
        hasError={hasError}
        isLoading={isLoading}
      >
        {!hasError ? (
          <img
            alt={fileName ?? 'Document preview'}
            className="max-h-80 w-full object-contain"
            decoding="async"
            fetchPriority="high"
            loading="eager"
            onError={handleMediaError}
            onLoad={() => setIsLoading(false)}
            src={fileUrl}
          />
        ) : null}
      </PreviewFrame>
    );
  }

  if (category === 'Video') {
    return (
      <PreviewFrame
        className={className}
        hasError={hasError}
        isLoading={isLoading}
      >
        {!hasError ? (
          <video
            className="max-h-80 w-full"
            controls
            onCanPlay={() => setIsLoading(false)}
            onError={handleMediaError}
            preload="metadata"
            src={fileUrl}
          />
        ) : null}
      </PreviewFrame>
    );
  }

  if (category === 'Audio') {
    return (
      <PreviewFrame
        className={className}
        hasError={hasError}
        isLoading={isLoading}
      >
        {!hasError ? (
          <audio
            className="w-full max-w-md px-4"
            controls
            onCanPlay={() => setIsLoading(false)}
            onError={handleMediaError}
            preload="metadata"
            src={fileUrl}
          />
        ) : null}
      </PreviewFrame>
    );
  }

  if (category === 'PDF') {
    return (
      <PdfPreview
        className={className}
        fileName={fileName}
        fileUrl={fileUrl}
        onMediaError={onMediaError}
      />
    );
  }

  return null;
}

export function DocumentPreview({
  fileUrl,
  category,
  fileName,
  className,
  onMediaError,
}: DocumentPreviewProps) {
  if (!fileUrl) {
    return (
      <NoPreviewAvailable
        className={className}
        fileName={fileName}
      />
    );
  }

  return (
    <MediaPreview
      category={category}
      className={className}
      fileName={fileName}
      fileUrl={fileUrl}
      onMediaError={onMediaError}
    />
  );
}
