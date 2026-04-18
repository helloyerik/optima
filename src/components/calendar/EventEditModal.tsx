"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { cn } from "@/lib/utils";
import { TUIInput } from "@/components/ui/TUIInput";
import { Button } from "@/components/ui/Button";
import { useGlobalActionLogger } from "@/contexts/ActionLoggerContext";
import { updateCalendarTask, deleteCalendarTask, unscheduleTask } from "@/actions/calendar";
import { startTimer, stopTimer, getActiveTimer } from "@/actions/timer";
import type { CalendarTask } from "@/actions/calendar";

interface EventEditModalProps {
    task: CalendarTask | null;
    isOpen: boolean;
    onClose: () => void;
    onUpdate: () => void;
}

const PRIORITY_OPTIONS = [
    { value: 0, label: "None", display: "   " },
    { value: 1, label: "Low", display: "[!]" },
    { value: 2, label: "Medium", display: "[!!]" },
    { value: 3, label: "High", display: "[!!!]" },
];

/**
 * Format datetime for input[type="datetime-local"]
 */
function toDateTimeLocal(isoString: string | null): string {
    if (!isoString) return "";
    const date = new Date(isoString);
    const offset = date.getTimezoneOffset();
    const local = new Date(date.getTime() - offset * 60 * 1000);
    return local.toISOString().slice(0, 16);
}

/**
 * Parse datetime-local value to ISO string
 */
function fromDateTimeLocal(value: string): string {
    if (!value) return "";
    return new Date(value).toISOString();
}

/**
 * TUI-styled event editing modal.
 * Click on calendar event to open.
 */
export function EventEditModal({ task, isOpen, onClose, onUpdate }: EventEditModalProps) {
    const { addLog, updateLog } = useGlobalActionLogger();
    const titleRef = useRef<HTMLInputElement>(null);

    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [startTime, setStartTime] = useState("");
    const [endTime, setEndTime] = useState("");
    const [priority, setPriority] = useState(0);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isTimerActive, setIsTimerActive] = useState(false);

    // Populate form when task changes
    useEffect(() => {
        if (task && isOpen) {
            setTitle(task.title);
            setDescription(task.description || "");
            setStartTime(toDateTimeLocal(task.scheduled_start));
            setEndTime(toDateTimeLocal(task.scheduled_end));
            setPriority(task.priority ?? 0);
            setTimeout(() => titleRef.current?.focus(), 0);

            // Check if timer is active for this task
            getActiveTimer().then((result) => {
                if (result.success && result.data?.task_id === task.id) {
                    setIsTimerActive(true);
                } else {
                    setIsTimerActive(false);
                }
            });
        }
    }, [task, isOpen]);

    const handleToggleTimer = useCallback(async () => {
        if (!task || isSubmitting) return;

        setIsSubmitting(true);
        const logId = addLog(isTimerActive ? "Stopping timer..." : "Starting timer...", "pending");

        try {
            const result = isTimerActive
                ? await stopTimer(task.id)
                : await startTimer(task.id);

            if (result.success) {
                updateLog(logId, result.log, "success");
                setIsTimerActive(!isTimerActive);
            } else {
                updateLog(logId, result.error || "Failed", "error");
            }
        } catch {
            updateLog(logId, "Failed", "error");
        } finally {
            setIsSubmitting(false);
        }
    }, [task, isTimerActive, isSubmitting, addLog, updateLog]);

    const handleSave = useCallback(async () => {
        if (!task || isSubmitting) return;

        const trimmedTitle = title.trim();
        if (!trimmedTitle) {
            return;
        }

        setIsSubmitting(true);
        const logId = addLog("Saving...", "pending");

        try {
            const result = await updateCalendarTask(task.id, {
                title: trimmedTitle,
                description: description || null,
                scheduled_start: fromDateTimeLocal(startTime),
                scheduled_end: fromDateTimeLocal(endTime),
                priority,
            });

            if (result.success) {
                updateLog(logId, result.log, "success");
                onUpdate();
                onClose();
            } else {
                updateLog(logId, result.error || "Failed", "error");
            }
        } catch {
            updateLog(logId, "Failed to save", "error");
        } finally {
            setIsSubmitting(false);
        }
    }, [task, title, description, startTime, endTime, priority, isSubmitting, addLog, updateLog, onUpdate, onClose]);

    const handleDelete = useCallback(async () => {
        if (!task || isSubmitting) return;
        if (!confirm("Delete this event?")) return;

        setIsSubmitting(true);
        const logId = addLog("Deleting...", "pending");

        try {
            const result = await deleteCalendarTask(task.id);
            if (result.success) {
                updateLog(logId, result.log, "success");
                onUpdate();
                onClose();
            } else {
                updateLog(logId, result.error || "Failed", "error");
            }
        } catch {
            updateLog(logId, "Failed to delete", "error");
        } finally {
            setIsSubmitting(false);
        }
    }, [task, isSubmitting, addLog, updateLog, onUpdate, onClose]);

    const handleUnschedule = useCallback(async () => {
        if (!task || isSubmitting) return;

        setIsSubmitting(true);
        const logId = addLog("Moving to backlog...", "pending");

        try {
            const result = await unscheduleTask(task.id);
            if (result.success) {
                updateLog(logId, result.log, "success");
                onUpdate();
                onClose();
            } else {
                updateLog(logId, result.error || "Failed", "error");
            }
        } catch {
            updateLog(logId, "Failed to unschedule", "error");
        } finally {
            setIsSubmitting(false);
        }
    }, [task, isSubmitting, addLog, updateLog, onUpdate, onClose]);

    const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
        if (e.key === "Escape") {
            e.preventDefault();
            onClose();
        } else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            handleSave();
        }
    }, [onClose, handleSave]);

    if (!isOpen || !task) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh]"
            onClick={onClose}
        >
            {/* Backdrop */}
            <div className="absolute inset-0 bg-[var(--color-bg-main)] opacity-90" />

            {/* Modal */}
            <div
                className="relative w-full max-w-lg font-mono text-sm"
                onClick={(e) => e.stopPropagation()}
                onKeyDown={handleKeyDown}
            >
                {/* Top border */}
                <div className="flex text-[var(--color-fg-accent)]">
                    <span>┌──</span>
                    <span className="px-2 font-bold uppercase text-[var(--color-fg-primary)]">[EDIT EVENT]</span>
                    <span className="flex-1">─</span>
                    <span className="px-2 text-[var(--color-fg-muted)]">Cmd+Enter to save</span>
                    <span>┐</span>
                </div>

                {/* Content */}
                <div className="flex text-[var(--color-fg-accent)]">
                    <span>│</span>
                    <div className="flex-1 p-[1ch] space-y-3">
                        {/* Title */}
                        <TUIInput
                            ref={titleRef}
                            label="TITLE"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Event title..."
                        />

                        {/* Description */}
                        <div className="space-y-1">
                            <span className="block text-[10px] uppercase text-[var(--color-fg-secondary)]">
                                DESCRIPTION
                            </span>
                            <textarea
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Notes..."
                                rows={3}
                                className={cn(
                                    "w-full bg-transparent px-2 py-1 outline-none resize-none",
                                    "border border-[var(--color-fg-muted)] rounded-none",
                                    "text-[var(--color-fg-primary)]",
                                    "placeholder:text-[var(--color-fg-muted)]",
                                    "focus:border-[var(--color-fg-accent)]"
                                )}
                            />
                        </div>

                        {/* Time Range */}
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                                <span className="block text-[10px] uppercase text-[var(--color-fg-secondary)]">
                                    START
                                </span>
                                <input
                                    type="datetime-local"
                                    value={startTime}
                                    onChange={(e) => setStartTime(e.target.value)}
                                    className={cn(
                                        "w-full bg-transparent px-2 py-1 outline-none",
                                        "border border-[var(--color-fg-muted)]",
                                        "text-[var(--color-fg-primary)]",
                                        "focus:border-[var(--color-fg-accent)]"
                                    )}
                                />
                            </div>
                            <div className="space-y-1">
                                <span className="block text-[10px] uppercase text-[var(--color-fg-secondary)]">
                                    END
                                </span>
                                <input
                                    type="datetime-local"
                                    value={endTime}
                                    onChange={(e) => setEndTime(e.target.value)}
                                    className={cn(
                                        "w-full bg-transparent px-2 py-1 outline-none",
                                        "border border-[var(--color-fg-muted)]",
                                        "text-[var(--color-fg-primary)]",
                                        "focus:border-[var(--color-fg-accent)]"
                                    )}
                                />
                            </div>
                        </div>

                        {/* Priority */}
                        <div className="space-y-1">
                            <span className="block text-[10px] uppercase text-[var(--color-fg-secondary)]">
                                PRIORITY
                            </span>
                            <div className="flex gap-2">
                                {PRIORITY_OPTIONS.map((opt) => (
                                    <button
                                        key={opt.value}
                                        type="button"
                                        onClick={() => setPriority(opt.value)}
                                        className={cn(
                                            "px-2 py-1 text-xs",
                                            priority === opt.value
                                                ? "bg-[var(--color-fg-accent)] text-[var(--color-bg-main)]"
                                                : "text-[var(--color-fg-secondary)] hover:text-[var(--color-fg-primary)]"
                                        )}
                                    >
                                        {opt.display} {opt.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Timer */}
                        <div className="space-y-1">
                            <span className="block text-[10px] uppercase text-[var(--color-fg-secondary)]">
                                TIMER
                            </span>
                            <button
                                type="button"
                                onClick={handleToggleTimer}
                                disabled={isSubmitting}
                                className={cn(
                                    "flex items-center gap-2 px-2 py-1 text-xs",
                                    "border border-[var(--color-fg-muted)]",
                                    isTimerActive
                                        ? "text-[var(--color-fg-error)] border-[var(--color-fg-error)]"
                                        : "text-[var(--color-fg-secondary)] hover:text-[var(--color-fg-accent)] hover:border-[var(--color-fg-accent)]",
                                    isSubmitting && "opacity-50 cursor-not-allowed"
                                )}
                            >
                                {isTimerActive ? (
                                    <>
                                        <span className="relative flex h-2 w-2">
                                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--color-fg-error)] opacity-75"></span>
                                            <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--color-fg-error)]"></span>
                                        </span>
                                        ■ Stop Timer
                                    </>
                                ) : (
                                    <>▶ Start Timer</>
                                )}
                            </button>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center justify-between pt-2 border-t border-[var(--color-fg-muted)]">
                            <div className="flex gap-2">
                                <Button
                                    variant="danger"
                                    onClick={handleDelete}
                                    disabled={isSubmitting}
                                >
                                    Delete
                                </Button>
                                <Button
                                    variant="default"
                                    onClick={handleUnschedule}
                                    disabled={isSubmitting}
                                >
                                    Unschedule
                                </Button>
                            </div>
                            <div className="flex gap-2">
                                <Button
                                    variant="default"
                                    onClick={onClose}
                                    disabled={isSubmitting}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    variant="primary"
                                    onClick={handleSave}
                                    disabled={isSubmitting || !title.trim()}
                                >
                                    Save
                                </Button>
                            </div>
                        </div>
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
