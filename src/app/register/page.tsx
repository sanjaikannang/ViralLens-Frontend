import { AuthForm, GuestRoute } from "@/features/auth";

export default function RegisterPage() {
    return (
        <GuestRoute>
            <AuthForm mode="register" />
        </GuestRoute>
    );
}