import { AuthForm, GuestRoute } from "@/features/auth";

export default function LoginPage() {
    return (
        <GuestRoute>
            <AuthForm mode="login" />
        </GuestRoute>
    );
}