interface AlertProps {
    message: string;
}

export function Alert({ message }: AlertProps) {
    return (
        <div role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {message}
        </div>
    );
}