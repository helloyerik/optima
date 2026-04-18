"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { cn } from "@/lib/utils";
import { TUIInput } from "@/components/ui/TUIInput";
import { Spinner } from "@/components/ui/Spinner";
import { searchTasks, type Task } from "@/actions/tasks";

interface SearchModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSelectTask?: (task: Task) => void;
}

const PRIORITY_DISPLAY = ["   ", "[!]", "[!!]", "[!!!]"];
const PRIORITY_COLORS = [
    "text-[var(--color-fg-muted)]",
    "text-[var(--color-fg-primary)]",
    "text-[var(--color-fg-warning)]",
    "text-[var(--color-fg-error)]",
];

/**
 * TUI-styled fuzzy search modal.
 * Opens with Cmd+K (Mac) or Ctrl+K (Windows/Linux).
 */
export function SearchModal({ isOpen, onClose, onSelectTask }: SearchModalProps) {
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<Task[]>([]);
    const [selectedIndex, setSelectedIndex] = useState(0);
    const [isLoading, setIsLoading] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const debounceRef = useRef<NodeJS.Timeout | null>(null);

    // Focus input when modal opens
    useEffect(() => {
        if (isOpen) {
            setQuery("");
            setResults([]);
            setSelectedIndex(0);
            setTimeout(() => inputRef.current?.focus(), 0);
        }
    }, [isOpen]);

    // Debounced search
    useEffect(() => {
        if (debounceRef.current) {
            clearTimeout(debounceRef.current);
        }

        if (!query.trim()) {
            setResults([]);
            return;
        }

        setIsLoading(true);
        debounceRef.current = setTimeout(async () => {
            const result = await searchTasks(query, 10);
            if (result.success && result.data) {
                setResults(result.data);
                setSelectedIndex(0);
            }
            setIsLoading(false);
        }, 150);

        return () => {
            if (debounceRef.current) {
                clearTimeout(debounceRef.current);
            }
        };
    }, [query]);

    const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
        switch (e.key) {
            case "Escape":
                e.preventDefault();
                onClose();
                break;
            case "ArrowDown":
            case "Tab":
                if (!e.shiftKey) {
                    e.preventDefault();
                    setSelectedIndex((prev) => Math.min(prev + 1, results.length - 1));
                }
                break;
            case "ArrowUp":
                e.preventDefault();
                setSelectedIndex((prev) => Math.max(prev - 1, 0));
                break;
            case "Enter":
                e.preventDefault();
                if (results[selectedIndex]) {
                    onSelectTask?.(results[selectedIndex]);
                    onClose();
                }
                break;
        }
    }, [results, selectedIndex, onClose, onSelectTask]);

    // Handle shift+tab
    const handleKeyDownWithShiftTab = useCallback((e: React.KeyboardEvent) => {
        if (e.key === "Tab" && e.shiftKey) {
            e.preventDefault();
            setSelectedIndex((prev) => Math.max(prev - 1, 0));
        } else {
            handleKeyDown(e);
        }
    }, [handleKeyDown]);

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh]"
            onClick={onClose}
        >
            {/* Backdrop */}
            <div className="absolute inset-0 bg-[var(--color-bg-main)] opacity-90" />

            {/* Modal */}
            <div
                className="relative w-full max-w-lg font-mono text-sm"
                onClick={(e) => e.stopPropagation()}
                onKeyDown={handleKeyDownWithShiftTab}
            >
                {/* Top border */}
                <div className="flex text-[var(--color-fg-accent)]">
                    <span>┌──</span>
                    <span className="px-2 font-bold uppercase text-[var(--color-fg-primary)]">[SEARCH]</span>
                    <span className="flex-1">─</span>
                    <span className="px-2 text-[var(--color-fg-muted)]">Cmd+K</span>
                    <span>┐</span>
                </div>

                {/* Content */}
                <div className="flex text-[var(--color-fg-accent)]">
                    <span>│</span>
                    <div className="flex-1 p-[1ch]">
                        <TUIInput
                            ref={inputRef}
                            label="QUERY"
                            placeholder="Type to search tasks..."
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            onKeyDown={handleKeyDown}
                            showPrompt={true}
                        />
                        {isLoading && (
                            <div className="absolute right-4 top-1/2 -translate-y-1/2">
                                <Spinner />
                            </div>
                        )}

                        {/* Results */}
                        <div className="mt-2 max-h-[40vh] overflow-y-auto">
                            {results.length === 0 && query && !isLoading ? (
                                <div className="py-2 text-[var(--color-fg-muted)]">
                                    No tasks found matching &quot;{query}&quot;
                                </div>
                            ) : (
                                results.map((task, index) => (
                                    <div
                                        key={task.id}
                                        className={cn(
                                            "flex items-center gap-2 py-1 px-2 cursor-pointer",
                                            "hover:bg-[var(--color-bg-selection)]",
                                            index === selectedIndex && "bg-[var(--color-bg-selection)]",
                                            task.is_completed && "opacity-50"
                                        )}
                                        onClick={() => {
                                            onSelectTask?.(task);
                                            onClose();
                                        }}
                                        onMouseEnter={() => setSelectedIndex(index)}
                                    >
                                        {/* Checkbox */}
                                        <span className="text-[var(--color-fg-muted)]">
                                            {task.is_completed ? "[x]" : "[ ]"}
                                        </span>

                                        {/* Priority */}
                                        <span className={cn("min-w-[4ch]", PRIORITY_COLORS[task.priority ?? 0])}>
                                            {PRIORITY_DISPLAY[task.priority ?? 0]}
                                        </span>

                                        {/* Title */}
                                        <span className={cn(
                                            "flex-1 truncate",
                                            task.is_completed && "line-through text-[var(--color-fg-muted)]"
                                        )}>
                                            {task.title}
                                        </span>
                                    </div>
                                ))
                            )}
                        </div>

                        {/* Hints */}
                        {results.length > 0 && (
                            <div className="mt-2 pt-2 border-t border-[var(--color-fg-muted)] text-xs text-[var(--color-fg-muted)] flex gap-4">
                                <span>[↑↓] Navigate</span>
                                <span>[Enter] Select</span>
                                <span>[Esc] Close</span>
                            </div>
                        )}
                    </div>
                    <span>│</span>
                </div>

                {/* Bottom border */}
                <div className="flex text-[var(--color-fg-accent)]">
                    <span>└──</span>
                    <span className="flex-1">─</span>
                    <span>┘</span>
                </div>
            </div>
        </div>
    );
}
