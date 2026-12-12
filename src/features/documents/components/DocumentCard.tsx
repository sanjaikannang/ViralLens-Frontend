"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { cx } from "@/utils/cx";
import { ACCEPTED_DOCUMENT_INPUT, formatFileSize, validateDocumentFile } from "../constants";
import type { PublicDocument } from "../types/documents.types";

interface DocumentCardProps {
  document: PublicDocument;
  selected: boolean;
  uploadingVersion: boolean;
  onToggleSelect: (documentId: string) => void;
  onUploadNewVersion: (file: File, groupId: string) => Promise<void>;
  onOpenHistory: (document: PublicDocument) => void;
  onRequestDelete: (document: PublicDocument) => void;
  onAskSuggestedQuestion: (question: string, documentId: string) => void;
  onValidationError: (message: string) => void;
}

const STATUS_BADGE: Record<PublicDocument["status"], string> = {
  ready: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  processing: "bg-amber-50 text-amber-700 ring-amber-200",
  failed: "bg-red-50 text-red-700 ring-red-200",
};

export function DocumentCard({
  document,
  selected,
  uploadingVersion,
  onToggleSelect,
  onUploadNewVersion,
  onOpenHistory,
  onRequestDelete,
  onAskSuggestedQuestion,
  onValidationError,
}: DocumentCardProps) {
  const versionInputRef = useRef<HTMLInputElement | null>(null);
  const [summaryExpanded, setSummaryExpanded] = useState(false);

  const canScope = document.status === "ready" && document.isActive;
  const formattedSize = formatFileSize(document.sizeBytes);

  function handleVersionFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const validationError = validateDocumentFile(file);
    if (validationError) {
      onValidationError(validationError);
      return;
    }

    void onUploadNewVersion(file, document.groupId);
  }

  return (
    <div
      className={cx(
        "rounded-lg border p-3 transition-colors",
        selected ? "border-indigo-400 bg-indigo-50/40" : "border-slate-200 bg-white"
      )}
    >
      <div className="flex items-start gap-2.5">
        <input
          type="checkbox"
          checked={selected}
          disabled={!canScope}
          onChange={() => onToggleSelect(document.id)}
          aria-label={`Scope chat to ${document.filename}`}
          title={
            canScope
              ? "Include this document in chat scope"
              : "Only active, ready documents can be scoped in chat"
          }
          className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="truncate text-sm font-semibold text-slate-900" title={document.filename}>
              {document.filename}
            </h3>
            <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-700">
              v{document.version}
            </span>
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
            <span
              className={cx(
                "inline-flex items-center rounded-full px-2 py-0.5 font-medium capitalize ring-1 ring-inset",
                STATUS_BADGE[document.status]
              )}
            >
              {document.status}
            </span>
            {document.pageCount !== undefined && (
              <span>
                {document.pageCount} {document.pageCount === 1 ? "page" : "pages"}
              </span>
            )}
            <span>
              {document.chunkCount} {document.chunkCount === 1 ? "chunk" : "chunks"}
            </span>
            {formattedSize && <span>{formattedSize}</span>}
          </div>

          {document.status === "failed" && document.error && (
            <p className="mt-1.5 rounded bg-red-50 px-2 py-1 text-xs text-red-700">{document.error}</p>
          )}

          {document.summary && (
            <div className="mt-2">
              <p className={cx("text-xs leading-relaxed text-slate-600", !summaryExpanded && "line-clamp-2")}>
                {document.summary}
              </p>
              {document.summary.length > 110 && (
                <button
                  type="button"
                  onClick={() => setSummaryExpanded((prev) => !prev)}
                  className="mt-0.5 text-[11px] font-medium text-indigo-600 hover:text-indigo-700"
                >
                  {summaryExpanded ? "Show less" : "Read summary"}
                </button>
              )}
            </div>
          )}

          {document.suggestedQuestions.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {document.suggestedQuestions.map((question, idx) => (
                <button
                  key={`${document.id}-sq-${idx}`}
                  type="button"
                  disabled={document.status !== "ready"}
                  onClick={() => onAskSuggestedQuestion(question, document.id)}
                  className="rounded-md border border-indigo-200 bg-indigo-50/70 px-2 py-1 text-left text-[11px] font-medium text-indigo-700 transition-colors hover:border-indigo-300 hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-50"
                  title="Ask this question in chat"
                >
                  {question}
                </button>
              ))}
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2">
            <input
              ref={versionInputRef}
              type="file"
              accept={ACCEPTED_DOCUMENT_INPUT}
              onChange={handleVersionFileChange}
              disabled={uploadingVersion}
              className="hidden"
              aria-label={`Upload new version of ${document.filename}`}
            />
            <button
              type="button"
              disabled={uploadingVersion}
              onClick={() => versionInputRef.current?.click()}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700 disabled:opacity-50"
            >
              {uploadingVersion ? "Uploading..." : "Upload new version"}
            </button>
            <span className="text-slate-300">•</span>
            <button
              type="button"
              onClick={() => onOpenHistory(document)}
              className="text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              History
            </button>
            <span className="text-slate-300">•</span>
            <button
              type="button"
              onClick={() => onRequestDelete(document)}
              className="text-xs font-medium text-red-600 hover:text-red-700"
            >
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
