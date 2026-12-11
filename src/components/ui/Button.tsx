import type { ButtonHTMLAttributes } from "react";
import { cx } from "@/utils/cx";

type Variant = "primary" | "secondary";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: Variant;
    loading?: boolean;
}

const VARIANT_CLASSES: Record<Variant, string> = {
    primary: "bg-indigo-600 text-white hover:bg-indigo-700",
    secondary: "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100",
};

export function Button({ variant = "primary", loading = false, disabled, className, children, ...rest }: ButtonProps) {
    return (
        <button
            {...rest}
            disabled={disabled || loading}
            className={cx(
                "rounded-md px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60",
                VARIANT_CLASSES[variant],
                className
            )}
        >
            {loading ? "Please wait..." : children}
        </button>
    );
}