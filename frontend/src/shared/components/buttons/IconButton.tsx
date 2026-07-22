import type { ButtonHTMLAttributes } from "react";
import "./IconButton.css";

type ButtonVariant = "primary" | "secondary" | "tertiary";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
};

export default function IconButton({
  children,
  variant = "primary",
  className = "",
  ...props
}: ButtonProps) {
  return (
    <button
      className={`icon-button icon-button--${variant} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}