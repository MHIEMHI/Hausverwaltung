import { DocumentsUploadPanel } from '@/components/documents/documents-upload-panel';
import { PageHeader } from '@/components/page-header';

export default function DocumentsPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        description="Upload, preview, and link files to contacts, properties, units, and tags."
        title="Documents"
      />
      <DocumentsUploadPanel />
    </div>
  );
}
