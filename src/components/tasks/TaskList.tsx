"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { TaskItem } from "./TaskItem";
import { TUIInput } from "@/components/ui/TUIInput";
import { Button, BottomShortcut } from "@/components/ui/Button";
import { useGlobalActionLogger } from "@/contexts/ActionLoggerContext";
import { useUI } from "@/contexts/UIContext";
import { useOptimisticTasks } from "@/hooks/useOptimisticTasks";
import { getTasks, createTask, purgeTasks, toggleTask, updateTaskPriority, deleteTask } from "@/actions/tasks";
import type { Task, ScoredTask } from "@/actions/tasks";

interface TaskListProps {
    initialTasks?: (Task | ScoredTask)[];
}

export function TaskList({ initialTasks = [] }: TaskListProps) {
    const { addLog, updateLog } = useGlobalActionLogger();
    const { activePanel } = useUI();
    const [serverTasks, setServerTasks] = useState<(Task | ScoredTask)[]>(initialTasks);
    const {
        tasks,
        optimisticToggle,
        optimisticDelete,
        optimisticCreate,
        optimisticUpdatePriority,
        optimisticUpdateTitle,
        resetTasks,
    } = useOptimisticTasks(serverTasks);

    const [selectedIndex, setSelectedIndex] = useState(0);
    const [newTaskTitle, setNewTaskTitle] = useState("");
    const [isAddingTask, setIsAddingTask] = useState(false);
    const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    // Computed task lists
    const incompleteTasks = tasks.filter((t) => !t.is_completed);
    const completedTasks = tasks.filter((t) => t.is_completed);
    const allTasks = [...incompleteTasks, ...completedTasks];
    const selectedTask = allTasks[selectedIndex];

    const fetchTasks = useCallback(async (showLog = true) => {
        const logId = showLog ? addLog("Loading...", "pending") : null;
        try {
            const result = await getTasks();
            if (result.success && result.data) {
                setServerTasks(result.data);
                resetTasks(result.data);
                if (logId) updateLog(logId, result.log, "success");
            } else {
                if (logId) updateLog(logId, result.error || "Failed", "error");
            }
        } catch {
            if (logId) updateLog(logId, "Failed to load", "error");
        }
    }, [addLog, updateLog, resetTasks]);

    useEffect(() => {
        fetchTasks();
    }, [fetchTasks]);

    useEffect(() => {
        resetTasks(serverTasks);
    }, [serverTasks, resetTasks]);

    const handleCreate = useCallback(async () => {
        const title = newTaskTitle.trim();
        if (!title) return;

        const logId = addLog("Creating...", "pending");
        const tempTask: Task = {
            id: `temp-${Date.now()}`,
            title,
            is_completed: false,
            priority: 0,
            space_id: null,
            scheduled_start: null,
            recurrence_rule: null,
            created_at: new Date().toISOString(),
        };

        setNewTaskTitle("");
        setIsAddingTask(false);

        optimisticCreate(tempTask, async () => {
            try {
                const result = await createTask(title);
                updateLog(logId, result.success ? result.log : (result.error || "Failed"), result.success ? "success" : "error");
                fetchTasks(false);
            } catch {
                updateLog(logId, "Failed", "error");
                fetchTasks(false);
            }
        });
    }, [newTaskTitle, addLog, updateLog, optimisticCreate, fetchTasks]);

    const handleToggle = useCallback(async () => {
        if (!selectedTask || selectedTask.id.startsWith("temp-")) return;
        const newCompleted = !selectedTask.is_completed;
        const logId = addLog(newCompleted ? "Completing..." : "Uncompleting...", "pending");

        optimisticToggle(selectedTask.id, newCompleted, async () => {
            try {
                const result = await toggleTask(selectedTask.id, newCompleted);
                updateLog(logId, result.success ? result.log : (result.error || "Failed"), result.success ? "success" : "error");
                fetchTasks(false);
            } catch {
                updateLog(logId, "Failed", "error");
                fetchTasks(false);
            }
        });
    }, [selectedTask, addLog, updateLog, optimisticToggle, fetchTasks]);

    const handlePriority = useCallback(async () => {
        if (!selectedTask || selectedTask.id.startsWith("temp-")) return;
        const newPriority = ((selectedTask.priority ?? 0) + 1) % 3;
        const logId = addLog("Updating...", "pending");

        optimisticUpdatePriority(selectedTask.id, newPriority, async () => {
            try {
                const result = await updateTaskPriority(selectedTask.id, newPriority);
                updateLog(logId, result.success ? result.log : (result.error || "Failed"), result.success ? "success" : "error");
                fetchTasks(false);
            } catch {
                updateLog(logId, "Failed", "error");
                fetchTasks(false);
            }
        });
    }, [selectedTask, addLog, updateLog, optimisticUpdatePriority, fetchTasks]);

    const handleDelete = useCallback(async () => {
        if (!selectedTask || selectedTask.id.startsWith("temp-")) return;
        const logId = addLog("Deleting...", "pending");

        optimisticDelete(selectedTask.id, async () => {
            try {
                const result = await deleteTask(selectedTask.id);
                updateLog(logId, result.success ? result.log : (result.error || "Failed"), result.success ? "success" : "error");
                fetchTasks(false);
            } catch {
                updateLog(logId, "Failed", "error");
                fetchTasks(false);
            }
        });
    }, [selectedTask, addLog, updateLog, optimisticDelete, fetchTasks]);

    const handlePurge = useCallback(async () => {
        if (!confirm("Delete ALL tasks?")) return;
        const logId = addLog("Purging...", "pending");
        try {
            const result = await purgeTasks();
            updateLog(logId, result.success ? result.log : (result.error || "Failed"), result.success ? "success" : "error");
            fetchTasks(false);
        } catch {
            updateLog(logId, "Failed", "error");
        }
    }, [addLog, updateLog, fetchTasks]);

    // Global keyboard shortcuts
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            // Ignore if typing in input
            if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
                if (e.key === "Escape") {
                    setIsAddingTask(false);
                    setNewTaskTitle("");
                    (e.target as HTMLElement).blur();
                }
                return;
            }

            // Ignore if editing task or panel not focused
            if (editingTaskId || activePanel !== "tasks") return;

            const key = e.key.toLowerCase();

            // Navigation
            if (e.key === "ArrowDown" || key === "j") {
                e.preventDefault();
                setSelectedIndex((prev) => Math.min(prev + 1, allTasks.length - 1));
                return;
            }
            if (e.key === "ArrowUp" || key === "k") {
                e.preventDefault();
                setSelectedIndex((prev) => Math.max(prev - 1, 0));
                return;
            }

            // C: New task
            if (key === "c" || key === "n") {
                e.preventDefault();
                setIsAddingTask(true);
                setTimeout(() => inputRef.current?.focus(), 0);
                return;
            }

            // Task actions
            if (!selectedTask || selectedTask.id.startsWith("temp-")) return;

            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                handleToggle();
            } else if (key === "p") {
                e.preventDefault();
                handlePriority();
            } else if (key === "e") {
                e.preventDefault();
                setEditingTaskId(selectedTask.id);
            } else if (key === "d" || key === "x") {
                e.preventDefault();
                handleDelete();
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [allTasks.length, selectedTask, editingTaskId, handleToggle, handlePriority, handleDelete]);

    const handleEditComplete = useCallback(() => {
        setEditingTaskId(null);
    }, []);

    return (
        <div className="font-mono text-sm">
            {/* Header */}
            <div className="flex items-center justify-between mb-3">
                <span className="text-[var(--color-fg-secondary)]">
                    Tasks ({incompleteTasks.length})
                </span>
                <div className="flex gap-2">
                    <Button variant="primary" onClick={() => { setIsAddingTask(true); setTimeout(() => inputRef.current?.focus(), 0); }}>
                        New
                    </Button>
                    {tasks.length > 0 && (
                        <Button variant="danger" onClick={handlePurge}>
                            Purge
                        </Button>
                    )}
                </div>
            </div>
            {/* Add task input */}
            {isAddingTask && (
                <div className="mb-4">
                    <TUIInput
                        ref={inputRef}
                        label="New Task"
                        placeholder="What needs to be done? [Enter] to save, [Esc] to cancel"
                        value={newTaskTitle}
                        onChange={(e) => setNewTaskTitle(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter") {
                                e.preventDefault();
                                handleCreate();
                            } else if (e.key === "Escape") {
                                setIsAddingTask(false);
                                setNewTaskTitle("");
                            }
                        }}
                        autoFocus
                    />
                </div>
            )}

            {/* Task list */}
            {allTasks.length === 0 ? (
                <div className="text-[var(--color-fg-muted)] py-4">
                    No tasks. Press (c) to create one.
                </div>
            ) : (
                <div className="space-y-0.5">
                    {incompleteTasks.map((task, index) => (
                        <TaskItem
                            key={task.id}
                            task={task}
                            isSelected={index === selectedIndex}
                            isPanelFocused={activePanel === "tasks"}
                            isEditing={editingTaskId === task.id}
                            onSelect={() => setSelectedIndex(index)}
                            onEditComplete={handleEditComplete}
                            optimisticToggle={optimisticToggle}
                            optimisticDelete={optimisticDelete}
                            optimisticUpdatePriority={optimisticUpdatePriority}
                            optimisticUpdateTitle={optimisticUpdateTitle}
                            onServerSync={() => fetchTasks(false)}
                        />
                    ))}

                    {completedTasks.length > 0 && (
                        <>
                            <div className="text-[var(--color-fg-muted)] text-xs mt-3 mb-1">
                                ── Done ({completedTasks.length}) ──
                            </div>
                            {completedTasks.slice(0, 3).map((task, index) => (
                                <TaskItem
                                    key={task.id}
                                    task={task}
                                    isSelected={incompleteTasks.length + index === selectedIndex}
                                    isPanelFocused={activePanel === "tasks"}
                                    isEditing={editingTaskId === task.id}
                                    onSelect={() => setSelectedIndex(incompleteTasks.length + index)}
                                    onEditComplete={handleEditComplete}
                                    optimisticToggle={optimisticToggle}
                                    optimisticDelete={optimisticDelete}
                                    optimisticUpdatePriority={optimisticUpdatePriority}
                                    optimisticUpdateTitle={optimisticUpdateTitle}
                                    onServerSync={() => fetchTasks(false)}
                                />
                            ))}
                            {completedTasks.length > 3 && (
                                <div className="text-[var(--color-fg-muted)] text-xs">
                                    +{completedTasks.length - 3} more
                                </div>
                            )}
                        </>
                    )}
                </div>
            )}

            {/* Bottom shortcuts bar */}
            <div className="mt-4 pt-2 border-t border-[var(--color-fg-muted)] flex flex-wrap gap-3">
                <BottomShortcut keys="c" label="New" />
                <BottomShortcut keys="↵" label="Toggle" />
                <BottomShortcut keys="p" label="Priority" />
                <BottomShortcut keys="e" label="Edit" />
                <BottomShortcut keys="d" label="Delete" />
                <BottomShortcut keys="j/k" label="Navigate" />
            </div>
        </div>
    );
}
