# ViralLens Frontend

TypeScript, Next.js (App Router), and Tailwind CSS frontend for **ViralLens — Chat With Your Documents**. Users authenticate with cookie-backed sessions, upload and version documents (`.pdf`), inspect AI-generated summaries and suggested questions, scope RAG conversations to specific active documents, and verify answers via clickable inline citations and a source chunk inspector.

---

## Tech Stack

| Technology | Version (`package.json`) | Purpose |
| --- | --- | --- |
| **Next.js** | `16.5.1` | App Router framework, static prerendering, and `/api/*` rewrite proxy to `ViralLens-Backend` |
| **React / React DOM** | `19.3.1` | Component rendering, hooks, and context-based auth session management |
| **TypeScript** | `^5` | Strict static typing aligned with backend DTOs (`PublicDocument`, `PublicChunk`, `PublicChatDetails`) |
| **Tailwind CSS** | `4.3.3` | Utility-first styling via `@tailwindcss/postcss` (`^4.3.5`) |
| **Zod** | `^4.6.7` | Client-side form validation for login and registration inputs |
| **ESLint** | `^10` | Code quality linting with `eslint-config-next` (`16.5.1`) |

---

## Project Structure

```text
ViralLens-Frontend/
├── .env.local                        # Backend proxy target (API_URL)
├── eslint.config.mjs                 # ESLint flat config (Next.js core-web-vitals + TypeScript)
├── next.config.ts                    # Rewrites /api/:path* -> ${API_URL}/api/:path*
├── package.json                      # Dependencies and npm scripts
├── postcss.config.mjs                # PostCSS config with @tailwindcss/postcss
├── tsconfig.json                     # TypeScript config with @/* -> ./src/* path alias
└── src/
    ├── app/
    │   ├── globals.css               # Tailwind CSS v4 entry (@import "tailwindcss")
    │   ├── layout.tsx                # Root layout wrapping children in <AuthProvider>
    │   ├── page.tsx                  # Protected dashboard route (/)
    │   ├── login/page.tsx            # Guest-only login route (/login)
    │   └── register/page.tsx         # Guest-only registration route (/register)
    ├── components/ui/
    │   ├── Alert.tsx                 # Error alert banner
    │   ├── Button.tsx                # Primary/secondary button with loading state
    │   ├── FullPageLoader.tsx        # Centered full-screen loading indicator
    │   └── TextField.tsx             # Accessible labeled input with hint & error text
    ├── config/
    │   └── constants.ts              # API_BASE_PATH ("/api") and ROUTES constants
    ├── features/
    │   ├── auth/
    │   │   ├── api/auth.api.ts       # Auth endpoints (register, login, logout, me)
    │   │   ├── components/           # AuthForm, GuestRoute, ProtectedRoute
    │   │   ├── constants.ts          # Password length rules matching backend bcrypt limit
    │   │   ├── context/AuthContext.tsx
    │   │   ├── hooks/useAuth.ts
    │   │   ├── schemas/auth.schema.ts
    │   │   ├── types/auth.types.ts
    │   │   └── index.ts
    │   ├── chats/
    │   │   ├── api/chats.api.ts      # Chat session & RAG question endpoints
    │   │   ├── components/           # ChatWorkspace, ChatSidebar, ChatMessageItem,
    │   │   │                         # FormattedContent, SourceInspectorDrawer
    │   │   ├── types/chats.types.ts
    │   │   └── index.ts
    │   ├── dashboard/
    │   │   ├── components/           # DashboardShell, Header
    │   │   └── index.ts
    │   └── documents/
    │       ├── api/documents.api.ts  # Document upload, versioning, chunk & delete endpoints
    │       ├── components/           # DocumentsPanel, DocumentUploadDropzone, DocumentCard,
    │       │                         # VersionHistoryModal, DeleteDocumentModal
    │       ├── constants.ts          # Accepted extensions (.pdf/.txt/.md/.csv), 20 MB check
    │       ├── types/documents.types.ts
    │       └── index.ts
    ├── lib/api/
    │   ├── ApiError.ts               # Typed API error carrying status, code, and message
    │   ├── api.types.ts              # Backend error envelope { error: { code, message } }
    │   └── client.ts                 # Fetch wrapper: credentials, FormData, 401 refresh retry
    └── utils/
        ├── cx.ts                     # Conditional className helper
        ├── errors.ts                 # Safe error-to-message extractor
        └── validation.ts             # Zod safeParse helper returning field errors
```

---

## How It Works

### 1. Auth & Session Flow

`AuthProvider` restores the user session on mount via `GET /api/auth/me`. `ProtectedRoute` and `GuestRoute` guard pages based on `AuthStatus` (`"loading" | "authenticated" | "unauthenticated"`). Any non-auth API call returning `401` triggers a single shared `POST /api/auth/refresh` attempt before retrying once or expiring the session.

```mermaid
sequenceDiagram
    participant U as User / Browser
    participant G as Route Guard & AuthProvider
    participant C as apiRequest (client.ts)
    participant B as ViralLens-Backend (/api/auth)

    U->>G: Visit /, /login, or /register
    G->>C: authApi.me() [credentials: include]
    C->>B: GET /api/auth/me
    alt Valid access_token cookie
        B-->>C: 200 { user }
        C-->>G: status = "authenticated"
        G-->>U: Render DashboardShell (or redirect /login -> /)
    else 401 on protected API call
        B-->>C: 401 Unauthorized
        C->>B: POST /api/auth/refresh (single-flight)
        alt Refresh succeeded
            B-->>C: 200 (rotated cookies)
            C->>B: Retry original request
            B-->>C: 200 Response
        else Refresh failed
            B-->>C: 401
            C-->>G: onSessionExpired() -> status = "unauthenticated"
            G-->>U: Redirect to /login
        end
    end
```

### 2. Document Upload, Versioning & Deletion Flow

`DocumentsPanel` validates file extensions (`.pdf`, `.txt`, `.md`, `.csv`) and size (up to `20 MB`) before sending `FormData` to `POST /api/documents`. Uploading a new version from a `DocumentCard` attaches the existing `groupId`. Users can inspect version history, activate older `ready` versions, or hard-delete either a single version or an entire document group.

```mermaid
flowchart TD
    A["Select or drop file (.pdf, .txt, .md, .csv <= 20 MB)"] --> B{"New document or new version?"}
    B -- "New document" --> C["POST /api/documents (FormData: file)"]
    B -- "Upload new version" --> D["POST /api/documents (FormData: file + groupId)"]
    C --> E["Show indexing loader during synchronous ingestion"]
    D --> E
    E --> F["Render DocumentCard: v{version}, status, pages, chunks, summary, suggestedQuestions"]
    F --> G["Click History -> GET /api/documents/:id"]
    G --> H["Activate older ready version -> POST /api/documents/:id/activate"]
    F --> I["Click Delete -> Choose scope"]
    I -- "scope=version" --> J["DELETE /api/documents/:id?scope=version (auto-promotes newest ready)"]
    I -- "scope=group" --> K["DELETE /api/documents/:id?scope=group (deletes all versions & chunks)"]
    H --> L["Sync selectedDocumentIds & refresh document list"]
    J --> L
    K --> L
```

### 3. Scoped RAG Chat & Citation Inspection Flow

Users can chat across all active documents or check specific `ready` documents in `DocumentsPanel` to scope `documentIds`. Clicking a `suggestedQuestion` on any card auto-creates a chat session if none is active and immediately sends the question. Clicking an inline `[n]` pill or source chip opens `SourceInspectorDrawer`.

```mermaid
sequenceDiagram
    participant U as User
    participant D as DocumentsPanel / DashboardShell
    participant W as ChatWorkspace
    participant B as ViralLens-Backend
    participant I as SourceInspectorDrawer

    opt Optional document scoping or suggested question
        U->>D: Check document(s) or click suggestedQuestion
        D->>W: Update selectedDocumentIds / trigger askSuggestedRef
    end
    U->>W: Submit question (creates session via POST /api/chats if needed)
    W->>B: POST /api/chats/:sessionId/messages { question, documentIds? }
    B-->>W: 200 { chat, message }
    alt message.refused === true
        W-->>U: Render amber "Not enough evidence in your documents" banner
    else Grounded answer with citations
        W-->>U: Render prose/tables + clickable [n] pills & source chips
    end
    U->>I: Click [n] or source chip
    alt citation.deleted === true
        I-->>U: Show "Source document was deleted" + saved snippet (if any)
    else Active source
        I->>B: GET /api/documents/:documentId/chunks/:chunkId
        alt 200 OK
            B-->>I: { chunk }
            I-->>U: Render filename, Page {page}, type badge, & formatted text/table
        else 404 Not Found
            B-->>I: 404
            I-->>U: Show "Source document was deleted"
        end
    end
```

---

## Pages & Key UI Components

### App Router Pages

| Route | File | Access | Purpose |
| --- | --- | --- | --- |
| `/` | [`src/app/page.tsx`](src/app/page.tsx) | `ProtectedRoute` | Main workspace hosting `DashboardShell` (Header, `DocumentsPanel`, `ChatWorkspace`) |
| `/login` | [`src/app/login/page.tsx`](src/app/login/page.tsx) | `GuestRoute` | Email/password sign-in via `AuthForm` (`mode="login"`) |
| `/register` | [`src/app/register/page.tsx`](src/app/register/page.tsx) | `GuestRoute` | Account registration via `AuthForm` (`mode="register"`) |
| Root Layout | [`src/app/layout.tsx`](src/app/layout.tsx) | Global | Wraps all routes in `AuthProvider` and sets page metadata |

### Key Components

| Area | Component | Responsibility |
| --- | --- | --- |
| **Dashboard** | `DashboardShell` | Coordinates document fetching, `selectedDocumentIds` scoping, mobile `Documents`/`Chat` tabs, and `suggestedQuestions` dispatch |
| **Dashboard** | `Header` | Displays authenticated `user.email` and `Log out` action |
| **Auth** | `AuthForm` | Shared login/register form with Zod field validation and API error alerts |
| **Documents** | `DocumentsPanel` | Hosts dropzone, document cards, scope clearing, refresh, and modals |
| **Documents** | `DocumentUploadDropzone` | Drag-and-drop + file-picker uploader with client-side extension/size checks and ingestion spinner |
| **Documents** | `DocumentCard` | Shows `v{version}`, status badge, page/chunk counts, expandable `summary`, clickable `suggestedQuestions`, scope checkbox, and version upload |
| **Documents** | `VersionHistoryModal` | Lists all versions in a document group and activates older `ready` versions |
| **Documents** | `DeleteDocumentModal` | Confirmation modal offering `scope=version` vs `scope=group` hard deletion |
| **Chats** | `ChatWorkspace` | Manages chat list, active conversation, optimistic user message display, composer, and `SourceInspectorDrawer` |
| **Chats** | `ChatSidebar` | Session switcher, `+ New Chat` action, and inline two-step delete confirmation |
| **Chats** | `ChatMessageItem` | Renders user bubbles, assistant cards, amber refusal banner (`refused: true`), inline `[n]` pills, and source chips |
| **Chats** | `FormattedContent` | Parses Markdown tables into styled HTML `<table>` blocks and turns `[n]` citation markers into interactive buttons |
| **Chats** | `SourceInspectorDrawer` | Slide-over/side panel fetching full chunk text and handling `deleted` / `404` citations |
| **Shared UI** | `Alert`, `Button`, `FullPageLoader`, `TextField` | Reusable form and feedback primitives in `src/components/ui/` |

---

## Backend API Integration

### Proxy & Transport Rules

- **Next.js Rewrite Proxy**: [`next.config.ts`](next.config.ts) rewrites all browser requests under `/api/:path*` to `${API_URL}/api/:path*` (defaulting to `http://localhost:4000` when `API_URL` is unset).
- **Cookie Auth & Refresh**: [`src/lib/api/client.ts`](src/lib/api/client.ts) sends every request with `credentials: "include"` so HTTP-only cookies (`access_token` / refresh cookie) are attached. Non-auth endpoints receiving `401` trigger a single shared `POST /api/auth/refresh` call (`refreshInFlight`) and retry once; if refresh fails, `onSessionExpired` clears auth state and `ProtectedRoute` redirects to `/login`.
- **Multipart Uploads**: When `body instanceof FormData`, `client.ts` omits `Content-Type` so the browser sets the `multipart/form-data` boundary automatically.
- **Normalized Errors**: Non-2xx responses parse `{ error: { code, message } }` into `ApiError(status, code, message)`, and `getErrorMessage()` safely maps errors for UI alerts.

### Endpoints Called by the Frontend

| Feature | Method & Path | Request Payload / Query | Expected Response |
| --- | --- | --- | --- |
| **Auth** | `POST /api/auth/register` | `{ email, password }` | `{ user: User }` |
| **Auth** | `POST /api/auth/login` | `{ email, password }` | `{ user: User }` |
| **Auth** | `POST /api/auth/logout` | — | `{ ok: boolean }` |
| **Auth** | `POST /api/auth/refresh` | — *(automatic on `401`)* | `200 OK` (rotates auth cookies) |
| **Auth** | `GET /api/auth/me` | — | `{ user: User }` |
| **Documents** | `POST /api/documents` | `FormData` (`file`, optional `groupId`) | `201 { document: PublicDocument }` |
| **Documents** | `GET /api/documents` | `?includeHistory=false\|true` | `200 { documents: PublicDocument[] }` |
| **Documents** | `GET /api/documents/:id` | — | `200 { document: PublicDocument, versions: PublicDocument[] }` |
| **Documents** | `GET /api/documents/:id/chunks/:chunkId` | — | `200 { chunk: PublicChunk }` |
| **Documents** | `POST /api/documents/:id/activate` | — | `200 { document: PublicDocument }` |
| **Documents** | `DELETE /api/documents/:id` | `?scope=version\|group` | `200 { ok, deletedDocuments, deletedChunks, promotedDocumentId? }` |
| **Chats** | `POST /api/chats` | `{ title? }` | `201 { chat: PublicChatSummary }` |
| **Chats** | `GET /api/chats` | — | `200 { chats: PublicChatSummary[] }` |
| **Chats** | `GET /api/chats/:sessionId` | — | `200 { chat: PublicChatDetails }` |
| **Chats** | `POST /api/chats/:sessionId/messages` | `{ question, documentIds? }` | `200 { chat: PublicChatSummary, message: PublicChatMessage }` |
| **Chats** | `DELETE /api/chats/:sessionId` | — | `200 { ok: true }` |

---

## Local Setup & Running

### Prerequisites

- **Node.js** 20+ (compatible with Next.js 16 and `@types/node` `^20`)
- A running **`ViralLens-Backend`** instance (defaulting to `http://localhost:4000`)

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Create or verify `.env.local` at the repository root (`next.config.ts` falls back to `http://localhost:4000` if omitted):

```env
API_URL=http://localhost:4000
```

### 3. Run in development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Unauthenticated visitors are redirected to `/login`.

### 4. Lint, build, and start in production

```bash
npm run lint
npm run build
npm start
```

---
