"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";
import { TUIInput } from "@/components/ui/TUIInput";
import { Button } from "@/components/ui/Button";
import { useGlobalActionLogger } from "@/contexts/ActionLoggerContext";
import { createHabit } from "@/actions/habits";
import { RRULE_PRESETS, getPresetName } from "@/lib/habits";

interface HabitCreateModalProps {
    isOpen: boolean;
    onClose: () => void;
    onCreated: () => void;
}

const PRIORITY_OPTIONS = [
    { value: 0, label: "None", display: "   " },
    { value: 1, label: "Low", display: "[!]" },
    { value: 2, label: "Medium", display: "[!!]" },
    { value: 3, label: "High", display: "[!!!]" },
];

const SCHEDULE_OPTIONS = [
    { value: RRULE_PRESETS.daily, label: "Every day" },
    { value: RRULE_PRESETS.weekdays, label: "Weekdays (Mon-Fri)" },
    { value: RRULE_PRESETS.weekends, label: "Weekends (Sat-Sun)" },
    { value: RRULE_PRESETS.monWedFri, label: "Mon, Wed, Fri" },
    { value: RRULE_PRESETS.tueThu, label: "Tue, Thu" },
    { value: RRULE_PRESETS.weekly, label: "Weekly" },
    { value: RRULE_PRESETS.biweekly, label: "Every 2 weeks" },
    { value: RRULE_PRESETS.monthly, label: "Monthly" },
];

/**
 * TUI-styled modal for creating new habits.
 */
export function HabitCreateModal({ isOpen, onClose, onCreated }: HabitCreateModalProps) {
    const { addLog, updateLog } = useGlobalActionLogger();
    const titleRef = useRef<HTMLInputElement>(null);

    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [schedule, setSchedule] = useState<string>(RRULE_PRESETS.daily);
    const [priority, setPriority] = useState(0);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Focus title input when modal opens
    useEffect(() => {
        if (isOpen) {
            setTimeout(() => titleRef.current?.focus(), 0);
        } else {
            // Reset form when closed
            setTitle("");
            setDescription("");
            setSchedule(RRULE_PRESETS.daily);
            setPriority(0);
        }
    }, [isOpen]);

    const handleCreate = useCallback(async () => {
        if (isSubmitting || !title.trim()) return;

        setIsSubmitting(true);
        const logId = addLog("Creating habit...", "pending");

        try {
            const result = await createHabit(title, schedule, description || undefined, priority);

            if (result.success) {
                updateLog(logId, result.log, "success");
                onCreated();
                onClose();
            } else {
                updateLog(logId, result.error || "Failed", "error");
            }
        } catch {
            updateLog(logId, "Failed to create habit", "error");
        } finally {
            setIsSubmitting(false);
        }
    }, [title, schedule, description, priority, isSubmitting, addLog, updateLog, onCreated, onClose]);

    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent) => {
            if (e.key === "Escape") {
                e.preventDefault();
                onClose();
            } else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                handleCreate();
            }
        },
        [onClose, handleCreate]
    );

    if (!isOpen) return null;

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
                    <span className="px-2 font-bold uppercase text-[var(--color-fg-primary)]">
                        [NEW HABIT]
                    </span>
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
                            label="HABIT NAME"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="e.g., Morning meditation"
                        />

                        {/* Description */}
                        <div className="space-y-1">
                            <span className="block text-[10px] uppercase text-[var(--color-fg-secondary)]">
                                DESCRIPTION (Optional)
                            </span>
                            <textarea
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Add details or motivation..."
                                rows={2}
                                className={cn(
                                    "w-full bg-transparent px-2 py-1 outline-none resize-none",
                                    "border border-[var(--color-fg-muted)] rounded-none",
                                    "text-[var(--color-fg-primary)]",
                                    "placeholder:text-[var(--color-fg-muted)]",
                                    "focus:border-[var(--color-fg-accent)]"
                                )}
                            />
                        </div>

                        {/* Schedule */}
                        <div className="space-y-1">
                            <span className="block text-[10px] uppercase text-[var(--color-fg-secondary)]">
                                SCHEDULE
                            </span>
                            <div className="flex flex-wrap gap-1">
                                {SCHEDULE_OPTIONS.map((opt) => (
                                    <button
                                        key={opt.value}
                                        type="button"
                                        onClick={() => setSchedule(opt.value)}
                                        className={cn(
                                            "px-2 py-1 text-xs",
                                            schedule === opt.value
                                                ? "bg-[var(--color-fg-accent)] text-[var(--color-bg-main)]"
                                                : "text-[var(--color-fg-secondary)] hover:text-[var(--color-fg-primary)] border border-[var(--color-fg-muted)]"
                                        )}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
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

                        {/* Actions */}
                        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--color-fg-muted)]">
                            <Button variant="default" onClick={onClose} disabled={isSubmitting}>
                                Cancel
                            </Button>
                            <Button
                                variant="primary"
                                onClick={handleCreate}
                                disabled={isSubmitting || !title.trim()}
                            >
                                Create Habit
                            </Button>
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
