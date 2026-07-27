import type { ButtonHTMLAttributes } from "react";
import "./IconButton.css";

type ButtonVariant = "primary" | "secondary" | "tertiary";
type ButtonSize = "sm" | "md"

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

export default function IconButton({
  children,
  variant = "primary",
  size = "md",
  className = "",
  ...props
}: ButtonProps) {
  return (
    <button
      className={`icon-button icon-button--${variant} icon-button--${size} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}