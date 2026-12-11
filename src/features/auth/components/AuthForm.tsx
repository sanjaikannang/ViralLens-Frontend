"use client";

import Link from "next/link";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { ROUTES } from "@/config/constants";
import { getErrorMessage } from "@/utils/errors";
import { validateForm, type FieldErrors } from "@/utils/validation";
import { PASSWORD_RULES } from "../constants";
import { useAuth } from "../hooks/useAuth";
import { loginSchema, registerSchema } from "../schemas/auth.schema";

type Mode = "login" | "register";

const FORM_CONFIG = {
    login: {
        title: "Welcome back",
        submitLabel: "Log in",
        switchText: "New to ViralLens?",
        switchLabel: "Create an account",
        switchHref: ROUTES.REGISTER,
        schema: loginSchema,
        passwordAutoComplete: "current-password",
        passwordHint: undefined,
    },
    register: {
        title: "Create your account",
        submitLabel: "Create account",
        switchText: "Already have an account?",
        switchLabel: "Log in",
        switchHref: ROUTES.LOGIN,
        schema: registerSchema,
        passwordAutoComplete: "new-password",
        passwordHint: `${PASSWORD_RULES.MIN_LENGTH} to ${PASSWORD_RULES.MAX_LENGTH} characters.`,
    },
} as const;

export function AuthForm({ mode }: { mode: Mode }) {
    const config = FORM_CONFIG[mode];
    const { login, register } = useAuth();

    const [values, setValues] = useState({ email: "", password: "" });
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
    const [formError, setFormError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    function handleChange(event: ChangeEvent<HTMLInputElement>) {
        const { name, value } = event.target;
        setValues((current) => ({ ...current, [name]: value }));
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setFormError(null);

        const result = validateForm(config.schema, values);
        if (!result.success) {
            setFieldErrors(result.errors);
            return;
        }
        setFieldErrors({});

        setSubmitting(true);
        try {
            if (mode === "login") await login(result.data);
            else await register(result.data);
            // On success the guard around this page redirects to the dashboard.
        } catch (error) {
            setFormError(getErrorMessage(error));
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <main className="flex min-h-screen items-center justify-center p-4">
            <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
                <h1 className="text-center text-2xl font-semibold text-slate-900">ViralLens</h1>
                <p className="mt-1 text-center text-sm text-slate-500">Ask questions of your documents</p>

                <h2 className="mt-6 text-lg font-medium text-slate-900">{config.title}</h2>

                <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
                    <TextField
                        label="Email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        value={values.email}
                        onChange={handleChange}
                        error={fieldErrors.email}
                    />
                    <TextField
                        label="Password"
                        name="password"
                        type="password"
                        autoComplete={config.passwordAutoComplete}
                        value={values.password}
                        onChange={handleChange}
                        error={fieldErrors.password}
                        hint={config.passwordHint}
                    />

                    {formError && <Alert message={formError} />}

                    <Button type="submit" loading={submitting} className="w-full">
                        {config.submitLabel}
                    </Button>
                </form>

                <p className="mt-6 text-center text-sm text-slate-600">
                    {config.switchText}{" "}
                    <Link href={config.switchHref} className="font-medium text-indigo-600 hover:underline">
                        {config.switchLabel}
                    </Link>
                </p>
                <p className="mt-4 text-center text-xs text-slate-500">Your documents are private to you.</p>
            </div>
        </main>
    );
}