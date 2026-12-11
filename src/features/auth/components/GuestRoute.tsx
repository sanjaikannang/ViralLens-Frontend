"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { FullPageLoader } from "@/components/ui/FullPageLoader";
import { ROUTES } from "@/config/constants";
import { useAuth } from "../hooks/useAuth";

/** For the login and register pages: logged-in users are sent to the dashboard instead. */
export function GuestRoute({ children }: { children: ReactNode }) {
    const { status } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (status === "authenticated") router.replace(ROUTES.HOME);
    }, [status, router]);

    if (status !== "unauthenticated") return <FullPageLoader />;
    return <>{children}</>;
}