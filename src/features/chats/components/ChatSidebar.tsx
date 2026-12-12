"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { cx } from "@/utils/cx";
import type { PublicChatSummary } from "../types/chats.types";

interface ChatSidebarProps {
  chats: PublicChatSummary[];
  activeSessionId: string | null;
  loading: boolean;
  creating: boolean;
  deletingSessionId: string | null;
  onSelectChat: (sessionId: string) => void;
  onCreateChat: () => void;
  onDeleteChat: (sessionId: string) => void;
}

export function ChatSidebar({
  chats,
  activeSessionId,
  loading,
  creating,
  deletingSessionId,
  onSelectChat,
  onCreateChat,
  onDeleteChat,
}: ChatSidebarProps) {
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  return (
    <div className="flex h-full flex-col border-b border-slate-200 bg-slate-50/70 lg:border-b-0 lg:border-r">
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-3 py-2.5">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Chats</span>
        <Button
          variant="primary"
          loading={creating}
          onClick={onCreateChat}
          className="px-2.5 py-1 text-xs"
        >
          + New Chat
        </Button>
      </div>

      <div className="flex-1 space-y-1 overflow-y-auto p-2">
        {loading && chats.length === 0 ? (
          <p className="px-2 py-4 text-xs text-slate-500">Loading chats...</p>
        ) : chats.length === 0 ? (
          <p className="px-2 py-4 text-xs text-slate-500">
            No chat sessions yet. Start a new chat or ask a question below.
          </p>
        ) : (
          chats.map((chat) => {
            const isActive = chat.sessionId === activeSessionId;
            const isConfirming = confirmingId === chat.sessionId;
            const isDeleting = deletingSessionId === chat.sessionId;

            return (
              <div
                key={chat.sessionId}
                className={cx(
                  "group rounded-md border px-2.5 py-2 transition-colors",
                  isActive
                    ? "border-indigo-300 bg-white shadow-xs"
                    : "border-transparent hover:border-slate-200 hover:bg-white/80"
                )}
              >
                <div className="flex items-start justify-between gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmingId(null);
                      onSelectChat(chat.sessionId);
                    }}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p
                      className={cx(
                        "truncate text-xs font-medium",
                        isActive ? "text-indigo-700" : "text-slate-800"
                      )}
                      title={chat.title || "New Chat"}
                    >
                      {chat.title || "New Chat"}
                    </p>
                    <p className="mt-0.5 text-[10px] text-slate-400">
                      {new Date(chat.updatedAt).toLocaleDateString()}
                    </p>
                  </button>

                  {isConfirming ? (
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => {
                          setConfirmingId(null);
                          onDeleteChat(chat.sessionId);
                        }}
                        className="rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-medium text-white hover:bg-red-700 disabled:opacity-50"
                      >
                        {isDeleting ? "..." : "Delete"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmingId(null)}
                        className="rounded px-1 py-0.5 text-[10px] text-slate-500 hover:bg-slate-100"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() => setConfirmingId(chat.sessionId)}
                      aria-label={`Delete chat ${chat.title || "New Chat"}`}
                      className="shrink-0 rounded px-1.5 py-0.5 text-[11px] text-slate-400 opacity-75 hover:bg-red-50 hover:text-red-600 group-hover:opacity-100"
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
