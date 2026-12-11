"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { FullPageLoader } from "@/components/ui/FullPageLoader";
import { ROUTES } from "@/config/constants";
import { useAuth } from "../hooks/useAuth";

/** Shows its children only to logged-in users. Everyone else is sent to the login page. */
export function ProtectedRoute({ children }: { children: ReactNode }) {
    const { status } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (status === "unauthenticated") router.replace(ROUTES.LOGIN);
    }, [status, router]);

    if (status !== "authenticated") return <FullPageLoader />;
    return <>{children}</>;
}