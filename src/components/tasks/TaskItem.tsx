"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { cn } from "@/lib/utils";
import { InlineInput } from "@/components/ui/TUIInput";
import { useGlobalActionLogger } from "@/contexts/ActionLoggerContext";
import { toggleTask, deleteTask, updateTaskPriority, updateTaskField } from "@/actions/tasks";
import type { Task } from "@/actions/tasks";

interface TaskItemProps {
    task: Task;
    isSelected?: boolean;
    isPanelFocused?: boolean;
    isEditing?: boolean;
    onSelect?: () => void;
    onEditComplete?: () => void;
    // Optimistic update callbacks
    optimisticToggle: (taskId: string, completed: boolean, action: () => Promise<void>) => void;
    optimisticDelete: (taskId: string, action: () => Promise<void>) => void;
    optimisticUpdatePriority: (taskId: string, priority: number, action: () => Promise<void>) => void;
    optimisticUpdateTitle: (taskId: string, title: string, action: () => Promise<void>) => void;
    onServerSync?: () => void;
}

const PRIORITY_DISPLAY = ["   ", "[!]", "[!!]", "[!!!]"];
const PRIORITY_COLORS = [
    "text-[var(--color-fg-muted)]",
    "text-[var(--color-fg-primary)]",
    "text-[var(--color-fg-warning)]",
    "text-[var(--color-fg-error)]",
];

/**
 * Individual task item with inline editing, priority toggle, and completion.
 * Handles isPanelFocused for Claude Code style visual state.
 */
export function TaskItem({
    task,
    isSelected = false,
    isPanelFocused = false,
    isEditing = false,
    onSelect,
    onEditComplete,
    optimisticToggle,
    optimisticDelete,
    optimisticUpdatePriority,
    optimisticUpdateTitle,
    onServerSync,
}: TaskItemProps) {
    const { addLog, updateLog } = useGlobalActionLogger();
    const [editValue, setEditValue] = useState(task.title);
    const inputRef = useRef<HTMLInputElement>(null);

    const priority = task.priority ?? 0;
    const isTemp = task.id.startsWith("temp-");

    // Focus input when entering edit mode
    useEffect(() => {
        if (isEditing && inputRef.current) {
            inputRef.current.focus();
            inputRef.current.select();
        }
    }, [isEditing]);

    // Update edit value when task changes
    useEffect(() => {
        setEditValue(task.title);
    }, [task.title]);

    const handleToggle = useCallback(async () => {
        if (isTemp) return;

        const newCompleted = !task.is_completed;
        const logId = addLog(newCompleted ? "Completing..." : "Uncompleting...", "pending");

        optimisticToggle(task.id, newCompleted, async () => {
            try {
                const result = await toggleTask(task.id, newCompleted);
                if (result.success) {
                    updateLog(logId, result.log, "success");
                    await onServerSync?.();
                } else {
                    updateLog(logId, result.error || "Failed", "error");
                    await onServerSync?.();
                }
            } catch {
                updateLog(logId, "Failed to toggle", "error");
                await onServerSync?.();
            }
        });
    }, [task.id, task.is_completed, isTemp, addLog, updateLog, optimisticToggle, onServerSync]);

    const handlePriorityCycle = useCallback(async () => {
        if (isTemp) return;

        const newPriority = (priority + 1) % 3;
        const labels = ["P2", "P1", "P0"];
        const logId = addLog(`Setting ${labels[newPriority]}...`, "pending");

        optimisticUpdatePriority(task.id, newPriority, async () => {
            try {
                const result = await updateTaskPriority(task.id, newPriority);
                if (result.success) {
                    updateLog(logId, result.log, "success");
                    await onServerSync?.();
                } else {
                    updateLog(logId, result.error || "Failed", "error");
                    await onServerSync?.();
                }
            } catch {
                updateLog(logId, "Failed to update priority", "error");
                await onServerSync?.();
            }
        });
    }, [task.id, priority, isTemp, addLog, updateLog, optimisticUpdatePriority, onServerSync]);

    const handleEditSubmit = useCallback(async () => {
        const trimmedValue = editValue.trim();

        if (!trimmedValue || trimmedValue === task.title || isTemp) {
            setEditValue(task.title);
            onEditComplete?.();
            return;
        }

        const logId = addLog("Updating title...", "pending");

        optimisticUpdateTitle(task.id, trimmedValue, async () => {
            try {
                const result = await updateTaskField(task.id, "title", trimmedValue);
                if (result.success) {
                    updateLog(logId, result.log, "success");
                    await onServerSync?.();
                } else {
                    updateLog(logId, result.error || "Failed", "error");
                    await onServerSync?.();
                }
            } catch {
                updateLog(logId, "Failed to update title", "error");
                await onServerSync?.();
            }
        });
        onEditComplete?.();
    }, [task.id, task.title, editValue, isTemp, addLog, updateLog, optimisticUpdateTitle, onServerSync, onEditComplete]);

    const handleEditCancel = useCallback(() => {
        setEditValue(task.title);
        onEditComplete?.();
    }, [task.title, onEditComplete]);

    const handleEditKeyDown = useCallback((e: React.KeyboardEvent) => {
        if (e.key === "Enter") {
            e.preventDefault();
            handleEditSubmit();
        } else if (e.key === "Escape") {
            e.preventDefault();
            handleEditCancel();
        }
    }, [handleEditSubmit, handleEditCancel]);

    return (
        <div
            className={cn(
                "flex items-center gap-2 py-0.5 px-2 font-mono text-sm cursor-pointer outline-none relative transition-colors",
                isSelected && isPanelFocused && "bg-[var(--color-bg-selection)]",
                isSelected && !isPanelFocused && "bg-[var(--color-bg-selection)] opacity-40",
                task.is_completed && "opacity-50",
                isTemp && "opacity-70 italic"
            )}
            onClick={onSelect}
            role="listitem"
        >
            {/* Active row indicator (Bracket style) */}
            <div className={cn(
                "absolute left-0 top-0 bottom-0 w-0.5 bg-[var(--color-fg-accent)] transition-opacity",
                isSelected && isPanelFocused ? "opacity-100" : "opacity-0"
            )} />

            {/* Checkbox */}
            <span
                className={cn(
                    "cursor-pointer text-[var(--color-fg-muted)] hover:text-[var(--color-fg-accent)]",
                    isTemp && "pointer-events-none"
                )}
                onClick={(e) => {
                    e.stopPropagation();
                    handleToggle();
                }}
            >
                {task.is_completed ? "[x]" : "[ ]"}
            </span>

            {/* Priority indicator */}
            <span
                className={cn(
                    "cursor-pointer min-w-[4ch]",
                    PRIORITY_COLORS[priority],
                    isTemp && "pointer-events-none"
                )}
                onClick={(e) => {
                    e.stopPropagation();
                    handlePriorityCycle();
                }}
            >
                {PRIORITY_DISPLAY[priority]}
            </span>

            {/* Title - editable */}
            {isEditing ? (
                <InlineInput
                    ref={inputRef}
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onBlur={handleEditSubmit}
                    onKeyDown={handleEditKeyDown}
                    className="flex-1 border-b border-[var(--color-fg-accent)]"
                />
            ) : (
                <span
                    className={cn(
                        "flex-1",
                        task.is_completed && "line-through text-[var(--color-fg-muted)]"
                    )}
                >
                    {task.title}
                </span>
            )}

            {/* Recurrence indicator */}
            {task.recurrence_rule && (
                <span className="text-[var(--color-fg-secondary)]" title="Recurring">
                    ↻
                </span>
            )}

            {/* Temp indicator */}
            {isTemp && (
                <span className="text-[var(--color-fg-warning)] text-xs">syncing...</span>
            )}
        </div>
    );
}
