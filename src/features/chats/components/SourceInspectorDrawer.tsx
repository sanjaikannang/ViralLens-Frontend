"use client";

import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { documentsApi, type PublicChunk } from "@/features/documents";
import { ApiError } from "@/lib/api/ApiError";
import { cx } from "@/utils/cx";
import { getErrorMessage } from "@/utils/errors";
import type { HydratedCitation } from "../types/chats.types";
import { FormattedContent } from "./FormattedContent";

interface SourceInspectorDrawerProps {
  citation: HydratedCitation;
  onClose: () => void;
}

export function SourceInspectorDrawer({ citation, onClose }: SourceInspectorDrawerProps) {
  const [chunk, setChunk] = useState<PublicChunk | null>(null);
  const [loading, setLoading] = useState(!citation.deleted);
  const [error, setError] = useState<string | null>(null);
  const [notFoundDeleted, setNotFoundDeleted] = useState(citation.deleted);

  useEffect(() => {
    if (citation.deleted) return;

    const targetDocId = citation.documentId;
    const targetChunkId = citation.chunkId;
    let cancelled = false;

    async function loadChunk() {
      try {
        const res = await documentsApi.getChunk(targetDocId, targetChunkId);
        if (!cancelled) {
          setChunk(res.chunk);
        }
      } catch (err) {
        if (!cancelled) {
          if (err instanceof ApiError && err.status === 404) {
            setNotFoundDeleted(true);
          } else {
            setError(getErrorMessage(err));
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadChunk();
    return () => {
      cancelled = true;
    };
  }, [citation]);

  const isDeleted = citation.deleted || notFoundDeleted;
  const displayType = chunk?.type ?? citation.type ?? "text";
  const displayFilename = chunk?.filename ?? citation.filename;
  const displayPage = chunk?.page ?? citation.page;
  const displayContent = chunk?.text ?? citation.snippet ?? "";

  return (
    <aside
      aria-label="Source Inspector"
      className="fixed inset-y-0 right-0 z-40 flex w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl md:static md:w-96 md:shadow-none"
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-xs font-semibold text-indigo-700">
              [{citation.n}]
            </span>
            <h3 className="truncate text-sm font-semibold text-slate-900">Source Inspector</h3>
          </div>
          <p className="mt-0.5 truncate text-xs text-slate-500" title={displayFilename}>
            {displayFilename}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
        >
          Close
        </button>
      </div>

      <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50/70 px-4 py-2 text-xs">
        <span className="font-medium text-slate-700">Page {displayPage}</span>
        <span
          className={cx(
            "rounded-full px-2 py-0.5 text-[11px] font-medium uppercase ring-1 ring-inset",
            displayType === "table"
              ? "bg-indigo-50 text-indigo-700 ring-indigo-200"
              : "bg-slate-100 text-slate-700 ring-slate-200"
          )}
        >
          {displayType}
        </span>
        {chunk && <span className="text-slate-400">Chunk #{chunk.chunkIndex + 1}</span>}
      </div>

      <div className="flex-1 overflow-y-auto p-4 text-sm text-slate-800">
        {isDeleted ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <p className="font-semibold">Source document was deleted</p>
            <p className="mt-1 text-xs text-amber-800">
              This citation refers to <span className="font-medium">{citation.filename}</span> (Page{" "}
              {citation.page}), which is no longer available.
            </p>
            {citation.snippet && (
              <div className="mt-3 border-t border-amber-200 pt-2.5">
                <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-amber-700">
                  Saved excerpt
                </p>
                <FormattedContent text={citation.snippet} className="text-xs text-amber-950" />
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {error && <Alert message={error} />}

            {loading && (
              <p className="text-xs font-medium text-indigo-600">Loading full source chunk...</p>
            )}

            {displayContent ? (
              <FormattedContent text={displayContent} className="text-xs leading-relaxed text-slate-800" />
            ) : (
              !loading && <p className="text-xs text-slate-500">No source text available.</p>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
