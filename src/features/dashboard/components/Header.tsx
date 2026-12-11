"use client";

import { Button } from "@/components/ui/Button";
import { useAuth } from "@/features/auth";

export function Header() {
    const { user, logout } = useAuth();

    return (
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3">
            <span className="font-semibold text-slate-900">ViralLens</span>
            <div className="flex items-center gap-4 text-sm">
                <span className="text-slate-600">{user?.email}</span>
                <Button variant="secondary" onClick={logout} className="px-3 py-1">
                    Log out
                </Button>
            </div>
        </header>
    );
}