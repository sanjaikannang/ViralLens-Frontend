"use client";

import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { cx } from "@/utils/cx";
import { getErrorMessage } from "@/utils/errors";
import { documentsApi } from "../api/documents.api";
import type { PublicDocument } from "../types/documents.types";

interface VersionHistoryModalProps {
  document: PublicDocument | null;
  onClose: () => void;
  onActivated: (activatedDoc: PublicDocument) => void;
}

export function VersionHistoryModal({ document, onClose, onActivated }: VersionHistoryModalProps) {
  const [versions, setVersions] = useState<PublicDocument[]>([]);
  const [loading, setLoading] = useState(false);
  const [activatingId, setActivatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!document) return;
    const targetId = document.id;
    let cancelled = false;

    async function loadVersions() {
      setLoading(true);
      setError(null);
      try {
        const res = await documentsApi.get(targetId);
        if (!cancelled) {
          const sorted = [...res.versions].sort((a, b) => b.version - a.version);
          setVersions(sorted);
        }
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadVersions();
    return () => {
      cancelled = true;
    };
  }, [document]);

  if (!document) return null;

  async function handleActivate(versionId: string) {
    setActivatingId(versionId);
    setError(null);
    try {
      const { document: activated } = await documentsApi.activate(versionId);
      setVersions((prev) =>
        prev.map((ver) => ({
          ...ver,
          isActive: ver.id === activated.id,
        }))
      );
      onActivated(activated);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setActivatingId(null);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="version-history-title"
    >
      <div className="flex max-h-[85vh] w-full max-w-lg flex-col rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <h2 id="version-history-title" className="truncate text-base font-semibold text-slate-900">
              Version History
            </h2>
            <p className="truncate text-xs text-slate-500">{document.filename}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-2 py-1 text-sm text-slate-500 hover:bg-slate-100 hover:text-slate-700"
          >
            Close
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {error && <Alert message={error} />}

          {loading ? (
            <div className="flex items-center justify-center py-8 text-sm text-slate-500">
              Loading versions...
            </div>
          ) : versions.length === 0 ? (
            <p className="text-sm text-slate-500">No version history available.</p>
          ) : (
            versions.map((ver) => (
              <div
                key={ver.id}
                className={cx(
                  "rounded-lg border p-3.5",
                  ver.isActive ? "border-indigo-300 bg-indigo-50/40" : "border-slate-200 bg-white"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">v{ver.version}</span>
                    {ver.isActive && (
                      <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                        Active
                      </span>
                    )}
                    <span
                      className={cx(
                        "rounded-full px-2 py-0.5 text-[11px] font-medium capitalize",
                        ver.status === "ready"
                          ? "bg-emerald-50 text-emerald-700"
                          : ver.status === "failed"
                            ? "bg-red-50 text-red-700"
                            : "bg-amber-50 text-amber-700"
                      )}
                    >
                      {ver.status}
                    </span>
                  </div>

                  {!ver.isActive && ver.status === "ready" && (
                    <Button
                      variant="secondary"
                      loading={activatingId === ver.id}
                      disabled={activatingId !== null}
                      onClick={() => void handleActivate(ver.id)}
                      className="px-2.5 py-1 text-xs"
                    >
                      Activate
                    </Button>
                  )}
                </div>

                <p className="mt-1 truncate text-xs font-medium text-slate-700">{ver.filename}</p>

                <div className="mt-1 flex flex-wrap gap-2 text-[11px] text-slate-500">
                  {ver.pageCount !== undefined && <span>{ver.pageCount} pages</span>}
                  <span>{ver.chunkCount} chunks</span>
                  <span>{new Date(ver.createdAt).toLocaleString()}</span>
                </div>

                {ver.summary && <p className="mt-2 text-xs text-slate-600">{ver.summary}</p>}
                {ver.error && <p className="mt-2 text-xs text-red-600">{ver.error}</p>}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
