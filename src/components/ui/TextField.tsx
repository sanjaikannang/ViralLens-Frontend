import { useId, type InputHTMLAttributes } from "react";
import { cx } from "@/utils/cx";

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
    label: string;
    error?: string;
    hint?: string;
}

export function TextField({ label, error, hint, className, ...inputProps }: TextFieldProps) {
    const id = useId();
    const messageId = `${id}-message`;

    return (
        <div>
            <label htmlFor={id} className="block text-sm font-medium text-slate-700">
                {label}
            </label>
            <input
                {...inputProps}
                id={id}
                aria-invalid={Boolean(error)}
                aria-describedby={error || hint ? messageId : undefined}
                className={cx(
                    "mt-1 w-full rounded-md border px-3 py-2 text-sm outline-none focus:ring-1",
                    error
                        ? "border-red-400 focus:border-red-500 focus:ring-red-500"
                        : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-500",
                    className
                )}
            />
            {(error || hint) && (
                <p id={messageId} className={cx("mt-1 text-xs", error ? "text-red-600" : "text-slate-500")}>
                    {error ?? hint}
                </p>
            )}
        </div>
    );
}