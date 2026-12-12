import { apiRequest } from "@/lib/api/client";
import type {
  AskQuestionBody,
  AskQuestionResponse,
  CreateChatResponse,
  DeleteChatResponse,
  GetChatResponse,
  ListChatsResponse,
} from "../types/chats.types";

export const chatsApi = {
  create: (title?: string) =>
    apiRequest<CreateChatResponse>("/chats", {
      method: "POST",
      body: title !== undefined ? { title } : {},
    }),

  list: () => apiRequest<ListChatsResponse>("/chats"),

  get: (sessionId: string) => apiRequest<GetChatResponse>(`/chats/${encodeURIComponent(sessionId)}`),

  ask: (sessionId: string, question: string, documentIds?: string[]) => {
    const body: AskQuestionBody = { question };
    if (documentIds && documentIds.length > 0) {
      body.documentIds = documentIds;
    }
    return apiRequest<AskQuestionResponse>(`/chats/${encodeURIComponent(sessionId)}/messages`, {
      method: "POST",
      body,
    });
  },

  remove: (sessionId: string) =>
    apiRequest<DeleteChatResponse>(`/chats/${encodeURIComponent(sessionId)}`, {
      method: "DELETE",
    }),
};
