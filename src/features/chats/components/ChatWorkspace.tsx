"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent, type RefObject } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import type { PublicDocument } from "@/features/documents";
import { getErrorMessage } from "@/utils/errors";
import { chatsApi } from "../api/chats.api";
import type {
  HydratedCitation,
  PublicChatDetails,
  PublicChatMessage,
  PublicChatSummary,
} from "../types/chats.types";
import { ChatMessageItem } from "./ChatMessageItem";
import { ChatSidebar } from "./ChatSidebar";
import { SourceInspectorDrawer } from "./SourceInspectorDrawer";

export type AskSuggestedHandler = (question: string, documentId?: string) => void;

interface ChatWorkspaceProps {
  documents: PublicDocument[];
  selectedDocumentIds: string[];
  onClearDocumentScope: () => void;
  askSuggestedRef: RefObject<AskSuggestedHandler | null>;
}

export function ChatWorkspace({
  documents,
  selectedDocumentIds,
  onClearDocumentScope,
  askSuggestedRef,
}: ChatWorkspaceProps) {
  const [chats, setChats] = useState<PublicChatSummary[]>([]);
  const [chatsLoading, setChatsLoading] = useState(true);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [activeChat, setActiveChat] = useState<PublicChatDetails | null>(null);
  const [chatLoading, setChatLoading] = useState(false);

  const [creatingChat, setCreatingChat] = useState(false);
  const [deletingSessionId, setDeletingSessionId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [selectedCitation, setSelectedCitation] = useState<HydratedCitation | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const loadChatDetails = useCallback(async (sessionId: string) => {
    setChatLoading(true);
    setError(null);
    try {
      const { chat } = await chatsApi.get(sessionId);
      setActiveChat(chat);
      setSelectedCitation(null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setChatLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function fetchChats() {
      setChatsLoading(true);
      try {
        const { chats: fetched } = await chatsApi.list();
        if (cancelled) return;
        setChats(fetched);
        if (fetched.length > 0) {
          const firstId = fetched[0].sessionId;
          setActiveSessionId(firstId);
          void loadChatDetails(firstId);
        }
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err));
      } finally {
        if (!cancelled) setChatsLoading(false);
      }
    }

    void fetchChats();
    return () => {
      cancelled = true;
    };
  }, [loadChatDetails]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeChat?.messages.length, sending]);

  function handleSelectChat(sessionId: string) {
    if (sessionId === activeSessionId) return;
    setActiveSessionId(sessionId);
    void loadChatDetails(sessionId);
  }

  async function handleCreateChat() {
    setCreatingChat(true);
    setError(null);
    try {
      const { chat } = await chatsApi.create();
      setChats((prev) => [chat, ...prev]);
      setActiveSessionId(chat.sessionId);
      setActiveChat({ ...chat, messages: [] });
      setSelectedCitation(null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setCreatingChat(false);
    }
  }

  async function handleDeleteChat(sessionId: string) {
    setDeletingSessionId(sessionId);
    setError(null);
    try {
      await chatsApi.remove(sessionId);
      setChats((prev) => {
        const remaining = prev.filter((c) => c.sessionId !== sessionId);
        if (activeSessionId === sessionId) {
          const next = remaining[0] ?? null;
          setActiveSessionId(next ? next.sessionId : null);
          setActiveChat(null);
          setSelectedCitation(null);
          if (next) {
            void loadChatDetails(next.sessionId);
          }
        }
        return remaining;
      });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setDeletingSessionId(null);
    }
  }

  const sendQuestion = useCallback(
    async (rawQuestion: string, overrideDocumentIds?: string[]) => {
      const trimmed = rawQuestion.trim();
      if (!trimmed || sending) return;

      setSending(true);
      setError(null);

      let targetSessionId = activeSessionId;

      try {
        if (!targetSessionId) {
          const { chat: created } = await chatsApi.create();
          targetSessionId = created.sessionId;
          setChats((prev) => [created, ...prev]);
          setActiveSessionId(created.sessionId);
          setActiveChat({ ...created, messages: [] });
        }

        const optimisticUserMessage: PublicChatMessage = {
          role: "user",
          content: trimmed,
          citations: [],
          createdAt: new Date().toISOString(),
        };

        setActiveChat((prev) => {
          if (!prev || prev.sessionId !== targetSessionId) return prev;
          return { ...prev, messages: [...prev.messages, optimisticUserMessage] };
        });

        const scopeIds =
          overrideDocumentIds && overrideDocumentIds.length > 0
            ? overrideDocumentIds
            : selectedDocumentIds.length > 0
              ? selectedDocumentIds
              : undefined;

        const { chat: updatedSummary, message: assistantMessage } = await chatsApi.ask(
          targetSessionId,
          trimmed,
          scopeIds
        );

        setChats((prev) => {
          const others = prev.filter((c) => c.sessionId !== updatedSummary.sessionId);
          return [updatedSummary, ...others];
        });

        setActiveChat((prev) => {
          if (!prev || prev.sessionId !== targetSessionId) return prev;
          return {
            ...prev,
            title: updatedSummary.title,
            updatedAt: updatedSummary.updatedAt,
            messages: [...prev.messages, assistantMessage],
          };
        });
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setSending(false);
      }
    },
    [activeSessionId, selectedDocumentIds, sending]
  );

  useEffect(() => {
    askSuggestedRef.current = (question: string, documentId?: string) => {
      if (sending) {
        setInput(question);
        return;
      }
      const scopeForQuestion =
        selectedDocumentIds.length > 0
          ? selectedDocumentIds
          : documentId
            ? [documentId]
            : undefined;
      void sendQuestion(question, scopeForQuestion);
    };
    return () => {
      askSuggestedRef.current = null;
    };
  }, [askSuggestedRef, sending, selectedDocumentIds, sendQuestion]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!input.trim() || sending) return;
    const current = input;
    setInput("");
    void sendQuestion(current);
  }

  const readyDocsCount = documents.filter((d) => d.status === "ready" && d.isActive).length;
  const scopedDocNames = documents
    .filter((d) => selectedDocumentIds.includes(d.id))
    .map((d) => d.filename);

  return (
    <div className="flex h-full min-h-0 flex-col lg:grid lg:grid-cols-[230px_1fr_auto]">
      <div className="max-h-52 lg:max-h-none lg:min-h-0">
        <ChatSidebar
          chats={chats}
          activeSessionId={activeSessionId}
          loading={chatsLoading}
          creating={creatingChat}
          deletingSessionId={deletingSessionId}
          onSelectChat={handleSelectChat}
          onCreateChat={() => void handleCreateChat()}
          onDeleteChat={(id) => void handleDeleteChat(id)}
        />
      </div>

      <div className="flex min-h-0 flex-1 flex-col bg-slate-50">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2.5">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-slate-900">
              {activeChat?.title || "Document Assistant"}
            </h2>
            <p className="text-[11px] text-slate-500">
              {selectedDocumentIds.length > 0 ? (
                <>
                  Scoped to{" "}
                  <span className="font-medium text-indigo-700">{scopedDocNames.join(", ")}</span>
                </>
              ) : readyDocsCount > 0 ? (
                `Searching across all ${readyDocsCount} active ${readyDocsCount === 1 ? "document" : "documents"}`
              ) : (
                "Upload a ready document to ask grounded questions"
              )}
            </p>
          </div>

          {selectedDocumentIds.length > 0 && (
            <button
              type="button"
              onClick={onClearDocumentScope}
              className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              Search all docs
            </button>
          )}
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {error && <Alert message={error} />}

          {chatLoading ? (
            <p className="py-10 text-center text-sm text-slate-500">Loading conversation...</p>
          ) : !activeChat || activeChat.messages.length === 0 ? (
            <div className="mx-auto my-10 max-w-md rounded-xl border border-slate-200 bg-white p-6 text-center shadow-xs">
              <h3 className="text-sm font-semibold text-slate-900">Ask your documents anything</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Answers are grounded in your uploaded files with inline citations. Click any citation or
                suggested question from the Documents panel to inspect exact sources.
              </p>
            </div>
          ) : (
            activeChat.messages.map((msg, idx) => (
              <ChatMessageItem
                key={`${activeChat.sessionId}-msg-${idx}`}
                message={msg}
                selectedCitation={selectedCitation}
                onSelectCitation={(cit) => setSelectedCitation(cit)}
              />
            ))
          )}

          {sending && (
            <div className="flex justify-start">
              <div className="flex items-center gap-2 rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-600 shadow-xs">
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
                Searching documents and generating grounded answer...
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        <form onSubmit={handleSubmit} className="border-t border-slate-200 bg-white p-3">
          <div className="flex items-end gap-2">
            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  if (input.trim() && !sending) {
                    const current = input;
                    setInput("");
                    void sendQuestion(current);
                  }
                }
              }}
              placeholder={
                readyDocsCount > 0
                  ? "Ask a question about your documents... (Enter to send)"
                  : "Upload a document first, or ask a question..."
              }
              disabled={sending}
              className="max-h-32 min-h-[40px] flex-1 resize-y rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:bg-slate-50"
            />
            <Button type="submit" loading={sending} disabled={!input.trim()}>
              Send
            </Button>
          </div>
        </form>
      </div>

      {selectedCitation && (
        <SourceInspectorDrawer
          key={`${selectedCitation.documentId}-${selectedCitation.chunkId}-${selectedCitation.n}`}
          citation={selectedCitation}
          onClose={() => setSelectedCitation(null)}
        />
      )}
    </div>
  );
}
