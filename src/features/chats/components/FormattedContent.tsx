"use client";

import type { ReactNode } from "react";
import { cx } from "@/utils/cx";
import type { HydratedCitation } from "../types/chats.types";

type ContentBlock =
  | { kind: "text"; text: string }
  | { kind: "table"; headers: string[]; rows: string[][] };

const SEPARATOR_ROW_REGEX = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;
const CITATION_GROUP_REGEX = /\[(\d+(?:\s*,\s*\d+)*)\]/g;

function splitTableRow(line: string): string[] {
  const trimmed = line.trim();
  const withoutEdges = trimmed.replace(/^\|/, "").replace(/\|$/, "");
  return withoutEdges.split("|").map((cell) => cell.trim());
}

function isTableStart(lines: string[], index: number): boolean {
  if (index + 1 >= lines.length) return false;
  const headerLine = lines[index];
  const sepLine = lines[index + 1];
  if (!headerLine.includes("|") || !sepLine.includes("-")) return false;
  return SEPARATOR_ROW_REGEX.test(sepLine);
}

/** Splits text into plain text segments and Markdown table blocks. */
export function parseContentBlocks(raw: string): ContentBlock[] {
  const lines = raw.split(/\r?\n/);
  const blocks: ContentBlock[] = [];
  let textBuffer: string[] = [];
  let i = 0;

  function flushText() {
    if (textBuffer.length > 0) {
      blocks.push({ kind: "text", text: textBuffer.join("\n") });
      textBuffer = [];
    }
  }

  while (i < lines.length) {
    if (isTableStart(lines, i)) {
      flushText();
      const headers = splitTableRow(lines[i]);
      i += 2; // Skip header and separator lines
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim() !== "" && lines[i].includes("|")) {
        rows.push(splitTableRow(lines[i]));
        i += 1;
      }
      blocks.push({ kind: "table", headers, rows });
    } else {
      textBuffer.push(lines[i]);
      i += 1;
    }
  }

  flushText();
  return blocks;
}

interface FormattedContentProps {
  text: string;
  citations?: HydratedCitation[];
  onSelectCitation?: (citation: HydratedCitation) => void;
  className?: string;
}

function renderTextWithCitations(
  text: string,
  citations: HydratedCitation[] | undefined,
  onSelectCitation: ((citation: HydratedCitation) => void) | undefined
): ReactNode {
  if (!citations || citations.length === 0 || !onSelectCitation) {
    return text;
  }

  const citationMap = new Map<number, HydratedCitation>();
  for (const citation of citations) {
    citationMap.set(citation.n, citation);
  }

  const parts: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  CITATION_GROUP_REGEX.lastIndex = 0;

  while ((match = CITATION_GROUP_REGEX.exec(text)) !== null) {
    const start = match.index;
    if (start > lastIndex) {
      parts.push(text.slice(lastIndex, start));
    }

    const nums = match[1]
      .split(",")
      .map((item) => Number.parseInt(item.trim(), 10))
      .filter((n) => !Number.isNaN(n));

    const hasKnown = nums.some((n) => citationMap.has(n));
    if (!hasKnown) {
      parts.push(match[0]);
    } else {
      parts.push(
        <span key={`cit-group-${start}`} className="inline-flex items-center gap-0.5 align-baseline">
          {nums.map((num, idx) => {
            const target = citationMap.get(num);
            if (!target) {
              return <span key={`cit-plain-${start}-${idx}`}>[{num}]</span>;
            }
            return (
              <button
                key={`cit-btn-${start}-${num}-${idx}`}
                type="button"
                onClick={() => onSelectCitation(target)}
                title={
                  target.deleted
                    ? `Source deleted (${target.filename})`
                    : `${target.filename} · Page ${target.page}`
                }
                className={cx(
                  "mx-0.5 inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-semibold leading-none transition-colors",
                  target.deleted
                    ? "bg-slate-200 text-slate-600 hover:bg-slate-300"
                    : "bg-indigo-100 text-indigo-700 hover:bg-indigo-200"
                )}
              >
                [{num}]
              </button>
            );
          })}
        </span>
      );
    }

    lastIndex = CITATION_GROUP_REGEX.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}

export function FormattedContent({ text, citations, onSelectCitation, className }: FormattedContentProps) {
  const blocks = parseContentBlocks(text);

  return (
    <div className={cx("space-y-2.5", className)}>
      {blocks.map((block, blockIdx) => {
        if (block.kind === "text") {
          return (
            <div key={`block-text-${blockIdx}`} className="whitespace-pre-wrap break-words leading-relaxed">
              {renderTextWithCitations(block.text, citations, onSelectCitation)}
            </div>
          );
        }

        return (
          <div
            key={`block-table-${blockIdx}`}
            className="overflow-x-auto rounded-lg border border-slate-200 bg-white"
          >
            <table className="min-w-full border-collapse text-left text-xs">
              <thead className="bg-slate-50 text-slate-700">
                <tr>
                  {block.headers.map((header, colIdx) => (
                    <th
                      key={`th-${blockIdx}-${colIdx}`}
                      className="border-b border-slate-200 px-3 py-2 font-semibold"
                    >
                      {renderTextWithCitations(header, citations, onSelectCitation)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-800">
                {block.rows.map((row, rowIdx) => (
                  <tr key={`tr-${blockIdx}-${rowIdx}`} className="hover:bg-slate-50/60">
                    {block.headers.map((_, colIdx) => (
                      <td key={`td-${blockIdx}-${rowIdx}-${colIdx}`} className="px-3 py-2 align-top">
                        {renderTextWithCitations(row[colIdx] ?? "", citations, onSelectCitation)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
}
