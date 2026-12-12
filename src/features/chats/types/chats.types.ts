export interface HydratedCitation {
  n: number;
  chunkId: string;
  documentId: string;
  filename: string;
  page: number;
  type?: "text" | "table";
  snippet?: string;
  deleted: boolean;
}

export interface PublicChatMessage {
  role: "user" | "assistant";
  content: string;
  citations: HydratedCitation[];
  refused?: boolean;
  createdAt: string;
}

export interface PublicChatSummary {
  sessionId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublicChatDetails extends PublicChatSummary {
  messages: PublicChatMessage[];
}

export interface CreateChatResponse {
  chat: PublicChatSummary;
}

export interface ListChatsResponse {
  chats: PublicChatSummary[];
}

export interface GetChatResponse {
  chat: PublicChatDetails;
}

export interface AskQuestionBody {
  question: string;
  documentIds?: string[];
}

export interface AskQuestionResponse {
  chat: PublicChatSummary;
  message: PublicChatMessage;
}

export interface DeleteChatResponse {
  ok: true;
}
