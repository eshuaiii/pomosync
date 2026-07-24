import "./Input.css";

import type { InputHTMLAttributes } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    error?: string;
    helperText?: string;
}

export default function Input({
    label,
    error,
    helperText,
    id,
    className = "",
    ...props
}: InputProps) {

    const inputId = id ?? props.name;
    return (
        <div className={`input ${className}`}>

            {label && (
                <label
                    className="input__label"
                    htmlFor={inputId}
                >
                    {label}
                </label>
            )}
            <input
                id={inputId}
                className={`input__field ${error
                    ? "input__field--error"
                    : ""
                    }`}
                aria-invalid={Boolean(error)}
                aria-describedby={
                    error || helperText
                        ? `${inputId}-message`
                        : undefined
                }
                {...props}
            />
            {(error || helperText) && (
                <p
                    id={`${inputId}-message`}
                    className={`input__message ${error
                        ? "input__message--error"
                        : ""
                        }`}
                >
                    {error ?? helperText}
                </p>
            )}
        </div>
    );
}