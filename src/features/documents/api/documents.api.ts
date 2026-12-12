import { apiRequest } from "@/lib/api/client";
import type {
  ActivateDocumentResponse,
  DeleteDocumentResponse,
  DeleteDocumentScope,
  GetChunkResponse,
  GetDocumentResponse,
  ListDocumentsResponse,
  UploadDocumentResponse,
} from "../types/documents.types";

export const documentsApi = {
  upload: (file: File, groupId?: string) => {
    const formData = new FormData();
    formData.append("file", file);
    if (groupId) {
      formData.append("groupId", groupId);
    }
    return apiRequest<UploadDocumentResponse>("/documents", {
      method: "POST",
      body: formData,
    });
  },

  list: (includeHistory = false) =>
    apiRequest<ListDocumentsResponse>(`/documents?includeHistory=${includeHistory ? "true" : "false"}`),

  get: (id: string) => apiRequest<GetDocumentResponse>(`/documents/${encodeURIComponent(id)}`),

  getChunk: (documentId: string, chunkId: string) =>
    apiRequest<GetChunkResponse>(`/documents/${encodeURIComponent(documentId)}/chunks/${encodeURIComponent(chunkId)}`),

  activate: (id: string) =>
    apiRequest<ActivateDocumentResponse>(`/documents/${encodeURIComponent(id)}/activate`, {
      method: "POST",
    }),

  remove: (id: string, scope: DeleteDocumentScope = "version") =>
    apiRequest<DeleteDocumentResponse>(`/documents/${encodeURIComponent(id)}?scope=${scope}`, {
      method: "DELETE",
    }),
};
