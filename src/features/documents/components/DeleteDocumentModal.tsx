"use client";

import { useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { getErrorMessage } from "@/utils/errors";
import { documentsApi } from "../api/documents.api";
import type { DeleteDocumentResponse, DeleteDocumentScope, PublicDocument } from "../types/documents.types";

interface DeleteDocumentModalProps {
  document: PublicDocument | null;
  onClose: () => void;
  onDeleted: (deletedDoc: PublicDocument, scope: DeleteDocumentScope, result: DeleteDocumentResponse) => void;
}

export function DeleteDocumentModal({ document, onClose, onDeleted }: DeleteDocumentModalProps) {
  const [scope, setScope] = useState<DeleteDocumentScope>("version");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!document) return null;

  async function handleConfirmDelete() {
    if (!document) return;
    setDeleting(true);
    setError(null);
    try {
      const result = await documentsApi.remove(document.id, scope);
      onDeleted(document, scope, result);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-document-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-xl">
        <h2 id="delete-document-title" className="text-base font-semibold text-slate-900">
          Delete Document
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Choose how you want to delete <span className="font-medium text-slate-900">{document.filename}</span> (v
          {document.version}). This cannot be undone.
        </p>

        <div className="mt-4 space-y-2.5">
          <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 p-3 hover:bg-slate-50">
            <input
              type="radio"
              name="delete-scope"
              value="version"
              checked={scope === "version"}
              onChange={() => setScope("version")}
              className="mt-0.5 h-4 w-4 text-indigo-600 focus:ring-indigo-500"
            />
            <div>
              <p className="text-sm font-medium text-slate-900">Delete this version only (v{document.version})</p>
              <p className="text-xs text-slate-500">
                Removes only v{document.version}. If active, the newest remaining ready version is automatically
                promoted.
              </p>
            </div>
          </label>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 p-3 hover:bg-slate-50">
            <input
              type="radio"
              name="delete-scope"
              value="group"
              checked={scope === "group"}
              onChange={() => setScope("group")}
              className="mt-0.5 h-4 w-4 text-indigo-600 focus:ring-indigo-500"
            />
            <div>
              <p className="text-sm font-medium text-red-700">Delete entire document group</p>
              <p className="text-xs text-slate-500">
                Permanently deletes all versions and indexed chunks associated with this document.
              </p>
            </div>
          </label>
        </div>

        {error && (
          <div className="mt-3">
            <Alert message={error} />
          </div>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={deleting}>
            Cancel
          </Button>
          <button
            type="button"
            disabled={deleting}
            onClick={() => void handleConfirmDelete()}
            className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {deleting ? "Deleting..." : "Confirm Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}
