"use client";

import { forwardRef, useState } from "react";
import { cn } from "@/lib/utils";

interface TUIInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    /** Label displayed before the input */
    label?: string;
    /** Error message to display */
    error?: string;
    /** Show prompt character (>) before input */
    showPrompt?: boolean;
}

/**
 * TUI-styled input field following brand guidelines.
 * Empty:  > [____________________]
 * Filled: > [Value_______________]
 * Focus:  > [Value█______________] (with blinking cursor)
 */
export const TUIInput = forwardRef<HTMLInputElement, TUIInputProps>(
    ({ label, error, showPrompt = true, className, onFocus, onBlur, ...props }, ref) => {
        const [isFocused, setIsFocused] = useState(false);

        return (
            <div className={cn("font-mono text-sm", className)}>
                {/* Optional Label */}
                {label && (
                    <span className="block text-[10px] uppercase text-[var(--color-fg-secondary)] mb-0.5">
                        {label}
                    </span>
                )}

                <div className={cn(
                    "flex items-center gap-1",
                    error ? "text-[var(--color-fg-error)]" : isFocused ? "text-[var(--color-fg-accent)]" : "text-[var(--color-fg-primary)]"
                )}>
                    {/* Prompt character */}
                    {showPrompt && (
                        <span className="text-[var(--color-fg-muted)] select-none">&gt;</span>
                    )}

                    {/* Input container with brackets */}
                    <div className="flex items-center flex-1">
                        <span className="text-[var(--color-fg-muted)] select-none">[</span>
                        <input
                            ref={ref}
                            className={cn(
                                "flex-1 bg-transparent px-1 outline-none min-w-0",
                                "placeholder:text-[var(--color-fg-muted)]",
                                "text-white",
                                "caret-[var(--color-fg-accent)]",
                                isFocused && "bg-[var(--color-bg-selection)]",
                                className
                            )}
                            onFocus={(e) => {
                                setIsFocused(true);
                                onFocus?.(e);
                            }}
                            onBlur={(e) => {
                                setIsFocused(false);
                                onBlur?.(e);
                            }}
                            {...props}
                        />
                        <span className="text-[var(--color-fg-muted)] select-none">]</span>
                    </div>
                </div>

                {/* Error message */}
                {error && (
                    <div className="mt-0.5 text-[10px] text-[var(--color-fg-error)] flex items-center gap-1 uppercase">
                        <span>!</span>
                        <span>{error}</span>
                    </div>
                )}
            </div>
        );
    }
);

TUIInput.displayName = "TUIInput";


TUIInput.displayName = "TUIInput";

/**
 * Minimal inline input for use in lists or dense areas.
 * Maintains the same caret and selection styles as TUIInput.
 */
export const InlineInput = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
    ({ className, ...props }, ref) => {
        return (
            <input
                ref={ref}
                className={cn(
                    "bg-transparent outline-none font-mono text-sm",
                    "text-white",
                    "placeholder:text-[var(--color-fg-muted)]",
                    "caret-[var(--color-fg-accent)]",
                    "selection:bg-[var(--color-bg-selection)]",
                    className
                )}
                {...props}
            />
        );
    }
);

InlineInput.displayName = "InlineInput";
