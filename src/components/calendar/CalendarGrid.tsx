"use client";

import { useMemo, memo } from "react";
import { useDroppable } from "@dnd-kit/core";
import { cn } from "@/lib/utils";
import { DraggableEvent } from "./DraggableEvent";
import type { CalendarTask } from "@/actions/calendar";

interface CalendarGridProps {
    tasks: CalendarTask[];
    date: Date;
    viewMode: "day" | "3day" | "week";
    onSlotClick?: (date: Date, hour: number) => void;
    onTaskClick?: (task: CalendarTask) => void;
}

// Hours to display: 07:00 - 23:00
// Export constants for use in parent component (drag calculations)
export const START_HOUR = 7;
export const END_HOUR = 23;
export const HOUR_HEIGHT = 48; // pixels per hour
const HOURS = Array.from({ length: END_HOUR - START_HOUR + 1 }, (_, i) => START_HOUR + i);

/**
 * Format hour as HH:00
 */
function formatHour(hour: number): string {
    return `${hour.toString().padStart(2, "0")}:00`;
}

/**
 * Get dates for the current view
 */
function getViewDates(centerDate: Date, viewMode: "day" | "3day" | "week"): Date[] {
    const dates: Date[] = [];
    const dayCount = viewMode === "day" ? 1 : viewMode === "3day" ? 3 : 7;

    // For week view, start from Monday
    let startDate = new Date(centerDate);
    if (viewMode === "week") {
        const day = startDate.getDay();
        const diff = day === 0 ? -6 : 1 - day; // Monday = 1
        startDate.setDate(startDate.getDate() + diff);
    } else if (viewMode === "3day") {
        startDate.setDate(startDate.getDate() - 1); // Center the 3 days
    }

    for (let i = 0; i < dayCount; i++) {
        const d = new Date(startDate);
        d.setDate(d.getDate() + i);
        dates.push(d);
    }

    return dates;
}

/**
 * Format date for header display
 */
function formatDateHeader(date: Date, viewMode: "day" | "3day" | "week"): string {
    const weekday = date.toLocaleDateString("en-US", { weekday: "short" }).toUpperCase();
    const day = date.getDate();

    if (viewMode === "day") {
        return date.toLocaleDateString("en-US", {
            weekday: "long",
            month: "short",
            day: "numeric"
        });
    }

    return `${weekday} ${day}`;
}

/**
 * Check if date is today
 */
function isToday(date: Date): boolean {
    const today = new Date();
    return date.toDateString() === today.toDateString();
}

/**
 * Get task position and height based on scheduled times
 */
function getTaskPosition(task: CalendarTask): { top: number; height: number } | null {
    if (!task.scheduled_start || !task.scheduled_end) return null;

    const start = new Date(task.scheduled_start);
    const end = new Date(task.scheduled_end);

    const startHour = start.getHours() + start.getMinutes() / 60;
    const endHour = end.getHours() + end.getMinutes() / 60;

    // Clamp to visible hours
    const visibleStart = Math.max(startHour, START_HOUR);
    const visibleEnd = Math.min(endHour, END_HOUR + 1);

    if (visibleStart >= visibleEnd) return null;

    const top = (visibleStart - START_HOUR) * HOUR_HEIGHT;
    const height = (visibleEnd - visibleStart) * HOUR_HEIGHT;

    return { top, height: Math.max(height, 24) }; // Min height for visibility
}

/**
 * Droppable time slot for scheduling from backlog.
 */
function DroppableSlot({
    id,
    hour,
    date,
    onSlotClick,
}: {
    id: string;
    hour: number;
    date: Date;
    onSlotClick?: (date: Date, hour: number) => void;
}) {
    const { setNodeRef, isOver } = useDroppable({ id, data: { date, hour } });

    return (
        <div
            ref={setNodeRef}
            className={cn(
                "absolute w-full border-b border-[var(--color-bg-selection)] cursor-pointer",
                "hover:bg-[var(--color-bg-selection)]",
                isOver && "bg-[var(--color-fg-accent)] bg-opacity-20"
            )}
            style={{ top: (hour - START_HOUR) * HOUR_HEIGHT, height: HOUR_HEIGHT }}
            onClick={() => onSlotClick?.(date, hour)}
        />
    );
}

/**
 * Filter tasks for a specific date
 */
function getTasksForDate(tasks: CalendarTask[], date: Date): CalendarTask[] {
    const dateStr = date.toISOString().split("T")[0];
    return tasks.filter((task) => {
        if (!task.scheduled_start) return false;
        return task.scheduled_start.startsWith(dateStr);
    });
}

/**
 * Task with calculated overlap position
 */
type TaskWithPosition = CalendarTask & {
    column: number;
    totalColumns: number;
};

/**
 * Check if two tasks overlap in time
 */
function tasksOverlap(a: CalendarTask, b: CalendarTask): boolean {
    if (!a.scheduled_start || !a.scheduled_end || !b.scheduled_start || !b.scheduled_end) {
        return false;
    }
    const aStart = new Date(a.scheduled_start).getTime();
    const aEnd = new Date(a.scheduled_end).getTime();
    const bStart = new Date(b.scheduled_start).getTime();
    const bEnd = new Date(b.scheduled_end).getTime();

    // Tasks overlap if one starts before the other ends
    return aStart < bEnd && bStart < aEnd;
}

/**
 * Calculate column positions for overlapping tasks.
 * Uses a greedy algorithm to assign columns to tasks.
 */
function calculateOverlapPositions(tasks: CalendarTask[]): TaskWithPosition[] {
    if (tasks.length === 0) return [];

    // Sort by start time, then by duration (longer first)
    const sorted = [...tasks].sort((a, b) => {
        const aStart = new Date(a.scheduled_start!).getTime();
        const bStart = new Date(b.scheduled_start!).getTime();
        if (aStart !== bStart) return aStart - bStart;

        const aDuration = new Date(a.scheduled_end!).getTime() - aStart;
        const bDuration = new Date(b.scheduled_end!).getTime() - bStart;
        return bDuration - aDuration; // Longer tasks first
    });

    // Group overlapping tasks into collision groups
    const groups: CalendarTask[][] = [];
    let currentGroup: CalendarTask[] = [];

    for (const task of sorted) {
        if (currentGroup.length === 0) {
            currentGroup.push(task);
            continue;
        }

        // Check if task overlaps with any task in current group
        const overlapsWithGroup = currentGroup.some(t => tasksOverlap(task, t));

        if (overlapsWithGroup) {
            currentGroup.push(task);
        } else {
            // Start new group
            groups.push(currentGroup);
            currentGroup = [task];
        }
    }

    if (currentGroup.length > 0) {
        groups.push(currentGroup);
    }

    // Assign columns within each group
    const result: TaskWithPosition[] = [];

    for (const group of groups) {
        // For each task, find the first available column
        const columns: CalendarTask[][] = [];

        for (const task of group) {
            let assignedColumn = -1;

            // Find first column where task doesn't overlap with existing tasks
            for (let col = 0; col < columns.length; col++) {
                const colTasks = columns[col];
                const hasOverlap = colTasks.some(t => tasksOverlap(task, t));
                if (!hasOverlap) {
                    assignedColumn = col;
                    columns[col].push(task);
                    break;
                }
            }

            // If no column found, create new one
            if (assignedColumn === -1) {
                assignedColumn = columns.length;
                columns.push([task]);
            }

            result.push({
                ...task,
                column: assignedColumn,
                totalColumns: 0, // Will be set after all tasks assigned
            });
        }

        // Update totalColumns for all tasks in this group
        const totalCols = columns.length;
        for (const task of result) {
            if (group.some(g => g.id === task.id)) {
                task.totalColumns = totalCols;
            }
        }
    }

    return result;
}

/**
 * Single day column with time slots and tasks
 */
const DayColumn = memo(function DayColumn({
    date,
    tasks,
    viewMode,
    isFirst,
    onSlotClick,
    onTaskClick,
}: {
    date: Date;
    tasks: CalendarTask[];
    viewMode: "day" | "3day" | "week";
    isFirst: boolean;
    onSlotClick?: (date: Date, hour: number) => void;
    onTaskClick?: (task: CalendarTask) => void;
}) {
    const dayTasks = useMemo(() => getTasksForDate(tasks, date), [tasks, date]);
    const positionedTasks = useMemo(() => calculateOverlapPositions(dayTasks), [dayTasks]);
    const today = isToday(date);

    return (
        <div className={cn(
            "flex-1 min-w-0 relative",
            !isFirst && "border-l border-[var(--color-fg-muted)]"
        )}>
            {/* Day header */}
            <div
                className={cn(
                    "sticky top-0 z-10 py-2 px-1 text-center font-mono text-xs border-b border-[var(--color-fg-muted)]",
                    "bg-[var(--color-bg-main)]",
                    today && "text-[var(--color-fg-accent)]",
                    !today && "text-[var(--color-fg-secondary)]"
                )}
            >
                {formatDateHeader(date, viewMode)}
            </div>

            {/* Time slots */}
            <div className="relative overflow-hidden" style={{ height: HOURS.length * HOUR_HEIGHT }}>
                {HOURS.map((hour) => (
                    <DroppableSlot
                        key={hour}
                        id={`slot-${date.toISOString()}-${hour}`}
                        hour={hour}
                        date={date}
                        onSlotClick={onSlotClick}
                    />
                ))}

                {/* Task blocks with overlap handling */}
                {positionedTasks.map((task) => {
                    const pos = getTaskPosition(task);
                    if (!pos) return null;

                    // Calculate width and left position for overlapping tasks
                    const width = 100 / task.totalColumns;
                    const left = task.column * width;

                    return (
                        <DraggableEvent
                            key={task.id}
                            task={task}
                            top={pos.top}
                            height={pos.height}
                            width={width}
                            left={left}
                            onClick={() => onTaskClick?.(task)}
                        />
                    );
                })}

                {/* Current time indicator */}
                {today && <CurrentTimeIndicator />}
            </div>
        </div>
    );
});

/**
 * Red line showing current time
 */
function CurrentTimeIndicator() {
    const now = new Date();
    const hour = now.getHours() + now.getMinutes() / 60;

    if (hour < START_HOUR || hour > END_HOUR + 1) return null;

    const top = (hour - START_HOUR) * HOUR_HEIGHT;

    return (
        <div
            className="absolute left-0 right-0 z-20 pointer-events-none"
            style={{ top }}
        >
            <div className="flex items-center">
                <div className="w-2 h-2 rounded-full bg-[var(--color-fg-error)]" />
                <div className="flex-1 h-px bg-[var(--color-fg-error)]" />
            </div>
        </div>
    );
}

/**
 * Main calendar grid component
 */
export function CalendarGrid({
    tasks,
    date,
    viewMode,
    onSlotClick,
    onTaskClick,
}: CalendarGridProps) {
    const dates = useMemo(() => getViewDates(date, viewMode), [date, viewMode]);

    return (
        <div className="flex h-full overflow-auto">
            {/* Time gutter */}
            <div className="flex-shrink-0 w-12 border-r border-[var(--color-fg-muted)]">
                {/* Empty header space */}
                <div className="sticky top-0 z-10 py-2 bg-[var(--color-bg-main)] border-b border-[var(--color-fg-muted)]">
                    &nbsp;
                </div>

                {/* Hour labels */}
                <div className="relative" style={{ height: HOURS.length * HOUR_HEIGHT }}>
                    {HOURS.map((hour) => (
                        <div
                            key={hour}
                            className="absolute right-2 font-mono text-[10px] text-[var(--color-fg-muted)] -translate-y-1/2"
                            style={{ top: (hour - START_HOUR) * HOUR_HEIGHT }}
                        >
                            {formatHour(hour)}
                        </div>
                    ))}
                </div>
            </div>

            {/* Day columns */}
            <div className="flex flex-1 min-w-0">
                {dates.map((d, index) => (
                    <DayColumn
                        key={d.toISOString()}
                        date={d}
                        tasks={tasks}
                        viewMode={viewMode}
                        isFirst={index === 0}
                        onSlotClick={onSlotClick}
                        onTaskClick={onTaskClick}
                    />
                ))}
            </div>
        </div>
    );
}
