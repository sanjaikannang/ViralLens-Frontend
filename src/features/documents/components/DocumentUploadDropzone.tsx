"use client";

import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { cx } from "@/utils/cx";
import { ACCEPTED_DOCUMENT_INPUT, validateDocumentFile } from "../constants";

interface DocumentUploadDropzoneProps {
  uploading: boolean;
  onUploadFile: (file: File) => Promise<void>;
  onValidationError: (message: string) => void;
}

export function DocumentUploadDropzone({
  uploading,
  onUploadFile,
  onValidationError,
}: DocumentUploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);

  async function handleFile(file: File | undefined) {
    if (!file || uploading) return;
    const validationError = validateDocumentFile(file);
    if (validationError) {
      onValidationError(validationError);
      return;
    }
    await onUploadFile(file);
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    void handleFile(file);
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (!uploading) setDragging(true);
  }

  function handleDragLeave(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    void handleFile(file);
  }

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={cx(
        "rounded-lg border-2 border-dashed p-3 text-center transition-colors",
        dragging
          ? "border-indigo-500 bg-indigo-50/70"
          : "border-slate-300 bg-slate-50/60 hover:border-slate-400",
        uploading && "pointer-events-none opacity-75"
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_DOCUMENT_INPUT}
        onChange={handleChange}
        disabled={uploading}
        className="hidden"
        aria-label="Upload document"
      />

      {uploading ? (
        <div className="flex flex-col items-center gap-1.5 py-2">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
          <p className="text-xs font-medium text-indigo-700">Uploading &amp; indexing document...</p>
          <p className="text-[11px] text-slate-500">Parsing, chunking, embedding, and summarizing</p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-1 py-1">
          <p className="text-xs font-medium text-slate-700">
            Drag &amp; drop a document, or{" "}
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
            >
              browse
            </button>
          </p>
          <p className="text-[11px] text-slate-500">PDF, TXT, MD, or CSV up to 20 MB</p>
        </div>
      )}
    </div>
  );
}
