import { Header } from "./Header";

/** The empty app layout. The documents list and the chat get filled in during the next phases. */
export function DashboardShell() {
    return (
        <div className="flex min-h-screen flex-col">
            <Header />
            <div className="grid flex-1 grid-cols-1 md:grid-cols-[320px_1fr]">
                <aside className="border-b border-slate-200 bg-white p-4 md:border-b-0 md:border-r">
                    <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Documents</h2>
                    <p className="mt-3 text-sm text-slate-500">Upload a PDF to get started. (Coming next)</p>
                </aside>
                <section className="p-6">
                    <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Chat</h2>
                    <p className="mt-3 text-sm text-slate-500">Chat will appear here once documents are ready.</p>
                </section>
            </div>
        </div>
    );
}