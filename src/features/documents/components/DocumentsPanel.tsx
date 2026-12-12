"use client";

import { useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { getErrorMessage } from "@/utils/errors";
import { documentsApi } from "../api/documents.api";
import type { DeleteDocumentResponse, DeleteDocumentScope, PublicDocument } from "../types/documents.types";
import { DeleteDocumentModal } from "./DeleteDocumentModal";
import { DocumentCard } from "./DocumentCard";
import { DocumentUploadDropzone } from "./DocumentUploadDropzone";
import { VersionHistoryModal } from "./VersionHistoryModal";

interface DocumentsPanelProps {
  documents: PublicDocument[];
  loading: boolean;
  error: string | null;
  selectedDocumentIds: string[];
  onToggleSelectDocument: (documentId: string) => void;
  onClearSelection: () => void;
  onRefreshDocuments: () => Promise<void>;
  onDocumentUploaded: (doc: PublicDocument, previousGroupId?: string) => void;
  onDocumentActivated: (doc: PublicDocument) => void;
  onDocumentDeleted: (doc: PublicDocument, scope: DeleteDocumentScope, result: DeleteDocumentResponse) => void;
  onAskSuggestedQuestion: (question: string, documentId: string) => void;
}

export function DocumentsPanel({
  documents,
  loading,
  error,
  selectedDocumentIds,
  onToggleSelectDocument,
  onClearSelection,
  onRefreshDocuments,
  onDocumentUploaded,
  onDocumentActivated,
  onDocumentDeleted,
  onAskSuggestedQuestion,
}: DocumentsPanelProps) {
  const [uploadingNew, setUploadingNew] = useState(false);
  const [uploadingGroupId, setUploadingGroupId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [historyDoc, setHistoryDoc] = useState<PublicDocument | null>(null);
  const [deleteDoc, setDeleteDoc] = useState<PublicDocument | null>(null);

  async function handleUploadNew(file: File) {
    setUploadingNew(true);
    setActionError(null);
    try {
      const { document } = await documentsApi.upload(file);
      onDocumentUploaded(document);
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setUploadingNew(false);
    }
  }

  async function handleUploadNewVersion(file: File, groupId: string) {
    setUploadingGroupId(groupId);
    setActionError(null);
    try {
      const { document } = await documentsApi.upload(file, groupId);
      onDocumentUploaded(document, groupId);
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setUploadingGroupId(null);
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 pb-3">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Documents ({documents.length})
          </h2>
          {selectedDocumentIds.length > 0 && (
            <p className="mt-0.5 text-[11px] font-medium text-indigo-600">
              Chat scoped to {selectedDocumentIds.length}{" "}
              {selectedDocumentIds.length === 1 ? "document" : "documents"}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          {selectedDocumentIds.length > 0 && (
            <button
              type="button"
              onClick={onClearSelection}
              className="text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              Clear scope
            </button>
          )}
          <button
            type="button"
            onClick={() => void onRefreshDocuments()}
            disabled={loading}
            className="text-xs font-medium text-slate-500 hover:text-slate-800 disabled:opacity-50"
          >
            Refresh
          </button>
        </div>
      </div>

      <DocumentUploadDropzone
        uploading={uploadingNew}
        onUploadFile={handleUploadNew}
        onValidationError={(msg) => setActionError(msg)}
      />

      {(error || actionError) && (
        <div className="mt-3">
          <Alert message={actionError ?? error ?? ""} />
        </div>
      )}

      <div className="mt-3 flex-1 space-y-2.5 overflow-y-auto pr-0.5">
        {loading && documents.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">Loading documents...</p>
        ) : documents.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            No documents uploaded yet. Upload a PDF, TXT, MD, or CSV file to start asking questions.
          </p>
        ) : (
          documents.map((doc) => (
            <DocumentCard
              key={doc.id}
              document={doc}
              selected={selectedDocumentIds.includes(doc.id)}
              uploadingVersion={uploadingGroupId === doc.groupId}
              onToggleSelect={onToggleSelectDocument}
              onUploadNewVersion={handleUploadNewVersion}
              onOpenHistory={(target) => setHistoryDoc(target)}
              onRequestDelete={(target) => setDeleteDoc(target)}
              onAskSuggestedQuestion={onAskSuggestedQuestion}
              onValidationError={(msg) => setActionError(msg)}
            />
          ))
        )}
      </div>

      <VersionHistoryModal
        document={historyDoc}
        onClose={() => setHistoryDoc(null)}
        onActivated={(activated) => {
          onDocumentActivated(activated);
        }}
      />

      <DeleteDocumentModal
        document={deleteDoc}
        onClose={() => setDeleteDoc(null)}
        onDeleted={(deleted, scope, result) => {
          setDeleteDoc(null);
          onDocumentDeleted(deleted, scope, result);
        }}
      />
    </div>
  );
}
