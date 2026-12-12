export type DocumentStatus = "processing" | "ready" | "failed";

export interface PublicDocument {
  id: string;
  groupId: string;
  version: number;
  isActive: boolean;
  filename: string;
  mimeType?: string;
  sizeBytes?: number;
  pageCount?: number;
  status: DocumentStatus;
  error?: string;
  chunkCount: number;
  summary?: string;
  suggestedQuestions: string[];
  createdAt: string;
}

export interface PublicChunk {
  id: string;
  documentId: string;
  filename: string;
  chunkIndex: number;
  page: number;
  type: "text" | "table";
  text: string;
}

export type DeleteDocumentScope = "version" | "group";

export interface UploadDocumentResponse {
  document: PublicDocument;
}

export interface ListDocumentsResponse {
  documents: PublicDocument[];
}

export interface GetDocumentResponse {
  document: PublicDocument;
  versions: PublicDocument[];
}

export interface GetChunkResponse {
  chunk: PublicChunk;
}

export interface ActivateDocumentResponse {
  document: PublicDocument;
}

export interface DeleteDocumentResponse {
  ok: true;
  deletedDocuments: number;
  deletedChunks: number;
  promotedDocumentId?: string;
}
