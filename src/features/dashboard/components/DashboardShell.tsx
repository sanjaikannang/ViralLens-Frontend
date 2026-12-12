"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChatWorkspace, type AskSuggestedHandler } from "@/features/chats";
import {
  documentsApi,
  DocumentsPanel,
  type DeleteDocumentResponse,
  type DeleteDocumentScope,
  type PublicDocument,
} from "@/features/documents";
import { cx } from "@/utils/cx";
import { getErrorMessage } from "@/utils/errors";
import { Header } from "./Header";

export function DashboardShell() {
  const [documents, setDocuments] = useState<PublicDocument[]>([]);
  const [documentsLoading, setDocumentsLoading] = useState(true);
  const [documentsError, setDocumentsError] = useState<string | null>(null);
  const [selectedDocumentIds, setSelectedDocumentIds] = useState<string[]>([]);
  const [mobileTab, setMobileTab] = useState<"documents" | "chat">("chat");

  const askSuggestedRef = useRef<AskSuggestedHandler | null>(null);

  const applyFetchedDocuments = useCallback((fetched: PublicDocument[]) => {
    setDocuments(fetched);
    setSelectedDocumentIds((prev) =>
      prev.filter((id) => fetched.some((doc) => doc.id === id && doc.status === "ready" && doc.isActive))
    );
  }, []);

  const refreshDocuments = useCallback(async () => {
    setDocumentsLoading(true);
    setDocumentsError(null);
    try {
      const { documents: fetched } = await documentsApi.list(false);
      applyFetchedDocuments(fetched);
    } catch (err) {
      setDocumentsError(getErrorMessage(err));
    } finally {
      setDocumentsLoading(false);
    }
  }, [applyFetchedDocuments]);

  useEffect(() => {
    let cancelled = false;

    async function loadInitialDocuments() {
      try {
        const { documents: fetched } = await documentsApi.list(false);
        if (!cancelled) {
          applyFetchedDocuments(fetched);
        }
      } catch (err) {
        if (!cancelled) {
          setDocumentsError(getErrorMessage(err));
        }
      } finally {
        if (!cancelled) {
          setDocumentsLoading(false);
        }
      }
    }

    void loadInitialDocuments();
    return () => {
      cancelled = true;
    };
  }, [applyFetchedDocuments]);

  function handleToggleSelectDocument(documentId: string) {
    setSelectedDocumentIds((prev) =>
      prev.includes(documentId) ? prev.filter((id) => id !== documentId) : [...prev, documentId]
    );
  }

  function handleDocumentUploaded(uploaded: PublicDocument, previousGroupId?: string) {
    if (previousGroupId) {
      const previousIdsInGroup = documents
        .filter((d) => d.groupId === previousGroupId)
        .map((d) => d.id);
      if (
        previousIdsInGroup.some((id) => selectedDocumentIds.includes(id)) &&
        uploaded.isActive &&
        uploaded.status === "ready"
      ) {
        setSelectedDocumentIds((prev) => [
          ...prev.filter((id) => !previousIdsInGroup.includes(id)),
          uploaded.id,
        ]);
      }
    }
    void refreshDocuments();
  }

  function handleDocumentActivated(activated: PublicDocument) {
    const groupDocIds = documents.filter((d) => d.groupId === activated.groupId).map((d) => d.id);
    if (groupDocIds.some((id) => selectedDocumentIds.includes(id))) {
      setSelectedDocumentIds((prev) => [
        ...prev.filter((id) => !groupDocIds.includes(id)),
        ...(activated.status === "ready" ? [activated.id] : []),
      ]);
    }
    void refreshDocuments();
  }

  function handleDocumentDeleted(
    deleted: PublicDocument,
    scope: DeleteDocumentScope,
    result: DeleteDocumentResponse
  ) {
    if (scope === "group") {
      const groupDocIds = documents.filter((d) => d.groupId === deleted.groupId).map((d) => d.id);
      setSelectedDocumentIds((prev) => prev.filter((id) => !groupDocIds.includes(id)));
    } else {
      setSelectedDocumentIds((prev) => {
        const hadDeleted = prev.includes(deleted.id);
        const withoutDeleted = prev.filter((id) => id !== deleted.id);
        if (hadDeleted && result.promotedDocumentId) {
          return [...withoutDeleted, result.promotedDocumentId];
        }
        return withoutDeleted;
      });
    }
    void refreshDocuments();
  }

  function handleAskSuggestedQuestion(question: string, documentId: string) {
    setMobileTab("chat");
    askSuggestedRef.current?.(question, documentId);
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <Header />

      <div className="flex border-b border-slate-200 bg-white md:hidden">
        <button
          type="button"
          onClick={() => setMobileTab("documents")}
          className={cx(
            "flex-1 py-2 text-xs font-semibold",
            mobileTab === "documents"
              ? "border-b-2 border-indigo-600 text-indigo-600"
              : "text-slate-600"
          )}
        >
          Documents ({documents.length})
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("chat")}
          className={cx(
            "flex-1 py-2 text-xs font-semibold",
            mobileTab === "chat"
              ? "border-b-2 border-indigo-600 text-indigo-600"
              : "text-slate-600"
          )}
        >
          Chat
        </button>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[340px_1fr] xl:grid-cols-[360px_1fr]">
        <aside
          className={cx(
            "min-h-0 overflow-hidden border-b border-slate-200 bg-white p-4 md:block md:border-b-0 md:border-r",
            mobileTab === "documents" ? "block" : "hidden"
          )}
        >
          <DocumentsPanel
            documents={documents}
            loading={documentsLoading}
            error={documentsError}
            selectedDocumentIds={selectedDocumentIds}
            onToggleSelectDocument={handleToggleSelectDocument}
            onClearSelection={() => setSelectedDocumentIds([])}
            onRefreshDocuments={refreshDocuments}
            onDocumentUploaded={handleDocumentUploaded}
            onDocumentActivated={handleDocumentActivated}
            onDocumentDeleted={handleDocumentDeleted}
            onAskSuggestedQuestion={handleAskSuggestedQuestion}
          />
        </aside>

        <section
          className={cx(
            "min-h-0 overflow-hidden md:block",
            mobileTab === "chat" ? "block" : "hidden"
          )}
        >
          <ChatWorkspace
            documents={documents}
            selectedDocumentIds={selectedDocumentIds}
            onClearDocumentScope={() => setSelectedDocumentIds([])}
            askSuggestedRef={askSuggestedRef}
          />
        </section>
      </div>
    </div>
  );
}
