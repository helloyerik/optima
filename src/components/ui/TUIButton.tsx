"use client";

import { forwardRef } from "react";
import { cn } from "@/lib/utils";

interface TUIButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    /** Button visual variant */
    variant?: "default" | "primary" | "danger" | "ghost";
    /** Show loading state with spinner */
    loading?: boolean;
}

const VARIANT_STYLES = {
    default: cn(
        "text-[var(--color-fg-secondary)]",
        "hover:text-[var(--color-fg-primary)]",
        "focus:text-[var(--color-fg-accent)]"
    ),
    primary: cn(
        "text-[var(--color-fg-accent)]",
        "hover:text-[var(--color-fg-primary)]",
        "focus:text-[var(--color-fg-accent)]"
    ),
    danger: cn(
        "text-[var(--color-fg-error)]",
        "hover:bg-[var(--color-fg-error)] hover:text-[var(--color-bg-main)]",
        "focus:text-[var(--color-fg-error)]"
    ),
    ghost: cn(
        "text-[var(--color-fg-muted)]",
        "hover:text-[var(--color-fg-secondary)]"
    ),
};

/**
 * TUI-styled button following brand guidelines.
 * Default: [ Action ]
 * Hover: [ ACTION ] (uppercase)
 * Active: [*Action*]
 */
export const TUIButton = forwardRef<HTMLButtonElement, TUIButtonProps>(
    ({ children, variant = "default", loading, className, disabled, ...props }, ref) => {
        return (
            <button
                ref={ref}
                className={cn(
                    "group relative inline-flex items-center justify-center font-mono text-sm",
                    "bg-transparent outline-none cursor-pointer",
                    "transition-colors duration-100",
                    "disabled:opacity-40 disabled:cursor-not-allowed",
                    VARIANT_STYLES[variant],
                    className
                )}
                disabled={disabled || loading}
                {...props}
            >
                {/* Left bracket - changes on active */}
                <span className="group-active:hidden text-[var(--color-fg-muted)]">[</span>
                <span className="hidden group-active:inline text-[var(--color-fg-accent)]">[*</span>

                {/* Content - uppercase on hover */}
                {loading ? (
                    <span className="mx-0.5 animate-pulse">...</span>
                ) : (
                    <span className="mx-0.5 group-hover:uppercase">{children}</span>
                )}

                {/* Right bracket - changes on active */}
                <span className="hidden group-active:inline text-[var(--color-fg-accent)]">*]</span>
                <span className="group-active:hidden text-[var(--color-fg-muted)]">]</span>
            </button>
        );
    }
);

TUIButton.displayName = "TUIButton";

/**
 * Keyboard hint display component.
 * Renders: [K] Label or just [Cmd+K]
 */
export function KeyHint({
    keys,
    label,
    className,
}: {
    keys: string;
    label?: string;
    className?: string;
}) {
    return (
        <span className={cn("font-mono text-xs inline-flex items-center gap-1", className)}>
            <span className="text-[var(--color-fg-primary)]">[{keys}]</span>
            {label && <span className="text-[var(--color-fg-muted)]">{label}</span>}
        </span>
    );
}

/**
 * Action link styled as TUI bracket link.
 * Renders: [ Link Text ]
 */
export function TUILink({
    children,
    className,
    ...props
}: React.AnchorHTMLAttributes<HTMLAnchorElement>) {
    return (
        <a
            className={cn(
                "font-mono text-sm cursor-pointer",
                "text-[var(--color-fg-secondary)]",
                "hover:text-[var(--color-fg-accent)] hover:uppercase",
                className
            )}
            {...props}
        >
            <span className="text-[var(--color-fg-muted)]">[</span>
            <span className="mx-0.5">{children}</span>
            <span className="text-[var(--color-fg-muted)]">]</span>
        </a>
    );
}
