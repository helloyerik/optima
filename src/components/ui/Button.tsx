"use client";

import { forwardRef } from "react";
import { cn } from "@/lib/utils";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: "default" | "primary" | "danger";
}

/**
 * Simple TUI button - just text with background on primary/danger.
 * Matches JiraTUI style: clean, sharp, monospace.
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
    ({ children, variant = "default", className, disabled, ...props }, ref) => {
        return (
            <button
                ref={ref}
                disabled={disabled}
                className={cn(
                    "font-mono text-sm px-1 py-0 cursor-pointer",
                    "border-none outline-none ring-0 focus:outline-none focus:ring-0",
                    "disabled:opacity-40 disabled:cursor-not-allowed",
                    variant === "default" && "text-[var(--color-fg-secondary)] hover:text-[var(--color-fg-primary)]",
                    variant === "primary" && "bg-[var(--color-fg-accent)] text-[var(--color-bg-main)] hover:brightness-110",
                    variant === "danger" && "text-[var(--color-fg-error)] hover:bg-[var(--color-fg-error)] hover:text-[var(--color-bg-main)]",
                    className
                )}
                {...props}
            >
                {children}
            </button>
        );
    }
);

Button.displayName = "Button";

/**
 * Bottom bar shortcut: c New
 */
export function BottomShortcut({ keys, label }: { keys: string; label: string }) {
    return (
        <span className="font-mono text-xs">
            <span className="text-[var(--color-fg-accent)]">{keys}</span>
            <span className="text-[var(--color-fg-secondary)] ml-1">{label}</span>
        </span>
    );
}
