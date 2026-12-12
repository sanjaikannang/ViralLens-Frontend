export const ACCEPTED_DOCUMENT_EXTENSIONS = [".pdf", ".txt", ".md", ".csv"] as const;

export const ACCEPTED_DOCUMENT_INPUT = ACCEPTED_DOCUMENT_EXTENSIONS.join(",");

export const MAX_DOCUMENT_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB

/** Validates a file extension and size before sending it to POST /api/documents. */
export function validateDocumentFile(file: File): string | null {
  const lowerName = file.name.toLowerCase();
  const hasValidExt = ACCEPTED_DOCUMENT_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  if (!hasValidExt) {
    return `Unsupported file type. Please upload a ${ACCEPTED_DOCUMENT_EXTENSIONS.join(", ")} file.`;
  }
  if (file.size === 0) {
    return "The selected file is empty.";
  }
  if (file.size > MAX_DOCUMENT_SIZE_BYTES) {
    return "File exceeds the 20 MB maximum size limit.";
  }
  return null;
}

/** Formats byte counts into compact human-readable sizes. */
export function formatFileSize(bytes?: number): string | null {
  if (bytes === undefined || Number.isNaN(bytes)) return null;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
