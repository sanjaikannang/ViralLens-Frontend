"use client";

import { cx } from "@/utils/cx";
import type { HydratedCitation, PublicChatMessage } from "../types/chats.types";
import { FormattedContent } from "./FormattedContent";

interface ChatMessageItemProps {
  message: PublicChatMessage;
  selectedCitation: HydratedCitation | null;
  onSelectCitation: (citation: HydratedCitation) => void;
}

export function ChatMessageItem({ message, selectedCitation, onSelectCitation }: ChatMessageItemProps) {
  const isUser = message.role === "user";

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-indigo-600 px-4 py-2.5 text-sm text-white shadow-xs">
          <p className="whitespace-pre-wrap break-words leading-relaxed">{message.content}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start">
      <div className="w-full max-w-[92%] rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 shadow-xs">
        {message.refused && (
          <div
            role="status"
            className="mb-2.5 flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800"
          >
            <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-amber-500" />
            <span>Not enough evidence in your documents</span>
          </div>
        )}

        <FormattedContent
          text={message.content}
          citations={message.citations}
          onSelectCitation={onSelectCitation}
        />

        {message.citations.length > 0 && (
          <div className="mt-3 border-t border-slate-100 pt-2.5">
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Sources
            </p>
            <div className="flex flex-wrap gap-1.5">
              {message.citations.map((citation) => {
                const isSelected =
                  selectedCitation?.chunkId === citation.chunkId &&
                  selectedCitation?.n === citation.n &&
                  selectedCitation?.documentId === citation.documentId;

                return (
                  <button
                    key={`${citation.n}-${citation.documentId}-${citation.chunkId}`}
                    type="button"
                    onClick={() => onSelectCitation(citation)}
                    className={cx(
                      "inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs transition-colors",
                      isSelected
                        ? "border-indigo-400 bg-indigo-50 text-indigo-800"
                        : citation.deleted
                          ? "border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100"
                          : "border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/50"
                    )}
                  >
                    <span className="font-semibold text-indigo-600">[{citation.n}]</span>
                    <span className="max-w-[160px] truncate font-medium">{citation.filename}</span>
                    <span className="text-slate-400">p.{citation.page}</span>
                    {citation.type && (
                      <span className="rounded bg-white px-1 py-0.5 text-[10px] font-medium uppercase text-slate-500 ring-1 ring-slate-200">
                        {citation.type}
                      </span>
                    )}
                    {citation.deleted && (
                      <span className="rounded bg-red-50 px-1 py-0.5 text-[10px] font-medium text-red-600">
                        Deleted
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
