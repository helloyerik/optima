"use client";

import { useState, useCallback, useEffect } from "react";
import { DndContext, DragEndEvent, useSensor, useSensors, PointerSensor } from "@dnd-kit/core";
import { CalendarGrid, HOUR_HEIGHT, START_HOUR, END_HOUR } from "./CalendarGrid";
import { EventEditModal } from "./EventEditModal";
import { BacklogSidebar } from "./BacklogSidebar";
import { Button, BottomShortcut } from "@/components/ui/Button";
import { TUIInput } from "@/components/ui/TUIInput";
import { useGlobalActionLogger } from "@/contexts/ActionLoggerContext";
import { getScheduledTasks, getUnscheduledTasks, createScheduledTask, scheduleTask } from "@/actions/calendar";
import type { CalendarTask } from "@/actions/calendar";

type ViewMode = "day" | "3day" | "week";

interface CalendarViewProps {
    initialTasks?: CalendarTask[];
}

/**
 * Format date range for display
 */
function formatDateRange(date: Date, viewMode: ViewMode): string {
    const options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" };

    if (viewMode === "day") {
        return date.toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
            year: "numeric"
        });
    }

    if (viewMode === "3day") {
        const start = new Date(date);
        start.setDate(start.getDate() - 1);
        const end = new Date(date);
        end.setDate(end.getDate() + 1);
        return `${start.toLocaleDateString("en-US", options)} - ${end.toLocaleDateString("en-US", options)}`;
    }

    // Week view - show Monday to Sunday
    const startOfWeek = new Date(date);
    const day = startOfWeek.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    startOfWeek.setDate(startOfWeek.getDate() + diff);

    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(endOfWeek.getDate() + 6);

    return `${startOfWeek.toLocaleDateString("en-US", options)} - ${endOfWeek.toLocaleDateString("en-US", options)}`;
}

/**
 * Get date range for fetching tasks
 */
function getDateRange(date: Date, viewMode: ViewMode): { start: string; end: string } {
    const startDate = new Date(date);
    const endDate = new Date(date);

    if (viewMode === "day") {
        startDate.setHours(0, 0, 0, 0);
        endDate.setHours(23, 59, 59, 999);
    } else if (viewMode === "3day") {
        startDate.setDate(startDate.getDate() - 1);
        startDate.setHours(0, 0, 0, 0);
        endDate.setDate(endDate.getDate() + 1);
        endDate.setHours(23, 59, 59, 999);
    } else {
        // Week
        const day = startDate.getDay();
        const diff = day === 0 ? -6 : 1 - day;
        startDate.setDate(startDate.getDate() + diff);
        startDate.setHours(0, 0, 0, 0);
        endDate.setDate(startDate.getDate() + 6);
        endDate.setHours(23, 59, 59, 999);
    }

    return {
        start: startDate.toISOString(),
        end: endDate.toISOString(),
    };
}

export function CalendarView({ initialTasks = [] }: CalendarViewProps) {
    const { addLog, updateLog } = useGlobalActionLogger();
    const [tasks, setTasks] = useState<CalendarTask[]>(initialTasks);
    const [viewMode, setViewMode] = useState<ViewMode>("week");
    const [currentDate, setCurrentDate] = useState(new Date());
    const [isCreating, setIsCreating] = useState(false);
    const [createSlot, setCreateSlot] = useState<{ date: Date; hour: number } | null>(null);
    const [newTaskTitle, setNewTaskTitle] = useState("");
    const [editingTask, setEditingTask] = useState<CalendarTask | null>(null);
    const [backlogTasks, setBacklogTasks] = useState<CalendarTask[]>([]);
    const [isLoadingBacklog, setIsLoadingBacklog] = useState(false);

    // Pointer sensor with activation constraint to allow clicks
    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 8,
            },
        })
    );

    const fetchBacklog = useCallback(async () => {
        setIsLoadingBacklog(true);
        try {
            const result = await getUnscheduledTasks();
            if (result.success && result.data) {
                setBacklogTasks(result.data);
            }
        } catch {
            // Silent fail for backlog
        } finally {
            setIsLoadingBacklog(false);
        }
    }, []);

    const fetchTasks = useCallback(async (showLog = true) => {
        const { start, end } = getDateRange(currentDate, viewMode);
        const logId = showLog ? addLog("Loading calendar...", "pending") : null;

        try {
            const result = await getScheduledTasks(start, end);
            if (result.success && result.data) {
                setTasks(result.data);
                if (logId) updateLog(logId, result.log, "success");
            } else {
                if (logId) updateLog(logId, result.error || "Failed", "error");
            }
        } catch {
            if (logId) updateLog(logId, "Failed to load", "error");
        }
    }, [currentDate, viewMode, addLog, updateLog]);

    useEffect(() => {
        fetchTasks();
        fetchBacklog();
    }, [fetchTasks, fetchBacklog]);

    const navigateDate = useCallback((direction: -1 | 1) => {
        setCurrentDate((prev) => {
            const next = new Date(prev);
            const days = viewMode === "day" ? 1 : viewMode === "3day" ? 3 : 7;
            next.setDate(next.getDate() + direction * days);
            return next;
        });
    }, [viewMode]);

    const goToToday = useCallback(() => {
        setCurrentDate(new Date());
    }, []);

    const handleSlotClick = useCallback((date: Date, hour: number) => {
        setCreateSlot({ date, hour });
        setIsCreating(true);
        setNewTaskTitle("");
    }, []);

    const handleCreateTask = useCallback(async () => {
        if (!createSlot || !newTaskTitle.trim()) {
            setIsCreating(false);
            setCreateSlot(null);
            return;
        }

        const logId = addLog("Creating task...", "pending");
        const startTime = new Date(createSlot.date);
        startTime.setHours(createSlot.hour, 0, 0, 0);
        const endTime = new Date(startTime);
        endTime.setHours(endTime.getHours() + 1);

        try {
            const result = await createScheduledTask(
                newTaskTitle.trim(),
                startTime.toISOString(),
                endTime.toISOString()
            );
            if (result.success) {
                updateLog(logId, result.log, "success");
                fetchTasks(false);
            } else {
                updateLog(logId, result.error || "Failed", "error");
            }
        } catch {
            updateLog(logId, "Failed to create", "error");
        }

        setIsCreating(false);
        setCreateSlot(null);
        setNewTaskTitle("");
    }, [createSlot, newTaskTitle, addLog, updateLog, fetchTasks]);

    const handleTaskClick = useCallback((task: CalendarTask) => {
        setEditingTask(task);
    }, []);

    const handleCloseEditModal = useCallback(() => {
        setEditingTask(null);
    }, []);

    const handleSchedule = useCallback(async (taskId: string, newStart: string, newEnd: string, isFromBacklog = false) => {
        const logId = addLog(isFromBacklog ? "Scheduling..." : "Rescheduling...", "pending");

        try {
            const result = await scheduleTask(taskId, newStart, newEnd);
            if (result.success) {
                updateLog(logId, result.log, "success");
                fetchTasks(false);
                if (isFromBacklog) fetchBacklog();
            } else {
                updateLog(logId, result.error || "Failed", "error");
            }
        } catch {
            updateLog(logId, "Failed", "error");
        }
    }, [addLog, updateLog, fetchTasks, fetchBacklog]);

    const handleDragEnd = useCallback((event: DragEndEvent) => {
        const { active, over, delta } = event;
        const activeData = active.data.current;

        // Handle drop from backlog onto a slot
        if (activeData?.fromBacklog && over?.data.current) {
            const task = activeData.task as CalendarTask;
            const slotData = over.data.current as { date: Date; hour: number };

            if (slotData.date && slotData.hour !== undefined) {
                const startTime = new Date(slotData.date);
                startTime.setHours(slotData.hour, 0, 0, 0);
                const endTime = new Date(startTime);
                endTime.setHours(endTime.getHours() + 1);

                handleSchedule(task.id, startTime.toISOString(), endTime.toISOString(), true);
            }
            return;
        }

        // Handle resize (bottom edge drag)
        if (activeData?.isResize) {
            if (!delta.y) return;

            const taskId = activeData.taskId as string;
            const task = tasks.find(t => t.id === taskId);
            if (!task || !task.scheduled_start || !task.scheduled_end) return;

            const hourOffset = Math.round(delta.y / HOUR_HEIGHT);
            if (hourOffset === 0) return;

            const oldEnd = new Date(task.scheduled_end);
            const newEnd = new Date(oldEnd);
            newEnd.setHours(newEnd.getHours() + hourOffset);

            // Ensure minimum 30 min duration and within bounds
            const start = new Date(task.scheduled_start);
            const minEnd = new Date(start);
            minEnd.setMinutes(minEnd.getMinutes() + 30);

            if (newEnd <= minEnd) return; // Don't allow less than 30 min
            if (newEnd.getHours() > END_HOUR + 1) return; // Don't exceed grid

            handleSchedule(task.id, task.scheduled_start, newEnd.toISOString(), false);
            return;
        }

        // Handle rescheduling existing calendar events (move - vertical drag)
        if (!activeData?.isMove || !delta.y) return;

        const task = tasks.find(t => t.id === active.id);
        if (!task || !task.scheduled_start || !task.scheduled_end) return;

        const hourOffset = Math.round(delta.y / HOUR_HEIGHT);
        if (hourOffset === 0) return;

        const oldStart = new Date(task.scheduled_start);
        const oldEnd = new Date(task.scheduled_end);

        const newStart = new Date(oldStart);
        newStart.setHours(newStart.getHours() + hourOffset);

        const newEnd = new Date(oldEnd);
        newEnd.setHours(newEnd.getHours() + hourOffset);

        const newStartHour = newStart.getHours();
        const newEndHour = newEnd.getHours();
        if (newStartHour < START_HOUR || newEndHour > END_HOUR + 1) return;

        handleSchedule(task.id, newStart.toISOString(), newEnd.toISOString(), false);
    }, [tasks, handleSchedule]);

    // Keyboard shortcuts
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            // Ignore if in input
            if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
                if (e.key === "Escape") {
                    setIsCreating(false);
                    setCreateSlot(null);
                    (e.target as HTMLElement).blur();
                }
                return;
            }

            const key = e.key.toLowerCase();

            // Navigation
            if (e.key === "ArrowLeft" || key === "h") {
                e.preventDefault();
                navigateDate(-1);
            } else if (e.key === "ArrowRight" || key === "l") {
                e.preventDefault();
                navigateDate(1);
            } else if (key === "t") {
                e.preventDefault();
                goToToday();
            }

            // View modes
            else if (key === "1") {
                e.preventDefault();
                setViewMode("day");
            } else if (key === "3") {
                e.preventDefault();
                setViewMode("3day");
            } else if (key === "7" || key === "w") {
                e.preventDefault();
                setViewMode("week");
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [navigateDate, goToToday]);

    return (
        <div className="flex flex-col h-full font-mono text-sm">
            {/* Header */}
            <div className="flex items-center justify-between py-2 border-b border-[var(--color-fg-muted)]">
                <div className="flex items-center gap-2">
                    <Button onClick={() => navigateDate(-1)}>&lt;</Button>
                    <Button variant="primary" onClick={goToToday}>Today</Button>
                    <Button onClick={() => navigateDate(1)}>&gt;</Button>
                    <span className="text-[var(--color-fg-secondary)] ml-2">
                        {formatDateRange(currentDate, viewMode)}
                    </span>
                </div>

                <div className="flex items-center gap-1">
                    <Button
                        variant={viewMode === "day" ? "primary" : "default"}
                        onClick={() => setViewMode("day")}
                    >
                        Day
                    </Button>
                    <Button
                        variant={viewMode === "3day" ? "primary" : "default"}
                        onClick={() => setViewMode("3day")}
                    >
                        3-Day
                    </Button>
                    <Button
                        variant={viewMode === "week" ? "primary" : "default"}
                        onClick={() => setViewMode("week")}
                    >
                        Week
                    </Button>
                </div>
            </div>

            {/* Quick create overlay */}
            {isCreating && createSlot && (
                <div className="p-2 bg-[var(--color-bg-overlay)] border-b border-[var(--color-fg-muted)]">
                    <TUIInput
                        label={`New task at ${createSlot.hour}:00 on ${createSlot.date.toLocaleDateString()}`}
                        placeholder="Task title [Enter] to create, [Esc] to cancel"
                        value={newTaskTitle}
                        onChange={(e) => setNewTaskTitle(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter") {
                                e.preventDefault();
                                handleCreateTask();
                            } else if (e.key === "Escape") {
                                setIsCreating(false);
                                setCreateSlot(null);
                            }
                        }}
                        autoFocus
                    />
                </div>
            )}

            {/* Calendar with backlog sidebar */}
            <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
                <div className="flex-1 flex overflow-hidden">
                    {/* Backlog sidebar */}
                    <BacklogSidebar tasks={backlogTasks} isLoading={isLoadingBacklog} />

                    {/* Calendar grid */}
                    <div className="flex-1 overflow-hidden">
                        <CalendarGrid
                            tasks={tasks}
                            date={currentDate}
                            viewMode={viewMode}
                            onSlotClick={handleSlotClick}
                            onTaskClick={handleTaskClick}
                        />
                    </div>
                </div>
            </DndContext>

            {/* Bottom shortcuts bar */}
            <div className="py-2 border-t border-[var(--color-fg-muted)] flex flex-wrap gap-3">
                <BottomShortcut keys="←/→" label="Navigate" />
                <BottomShortcut keys="t" label="Today" />
                <BottomShortcut keys="1" label="Day" />
                <BottomShortcut keys="3" label="3-Day" />
                <BottomShortcut keys="7" label="Week" />
            </div>

            {/* Event Edit Modal */}
            <EventEditModal
                task={editingTask}
                isOpen={!!editingTask}
                onClose={handleCloseEditModal}
                onUpdate={() => fetchTasks(false)}
            />
        </div>
    );
}
