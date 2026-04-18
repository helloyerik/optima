"use client";

import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { cn } from "@/lib/utils";
import type { CalendarTask } from "@/actions/calendar";

const PRIORITY_DISPLAY = ["", "[!]", "[!!]", "[!!!]"];
const PRIORITY_COLORS = [
    "text-[var(--color-fg-muted)]",
    "text-[var(--color-fg-primary)]",
    "text-[var(--color-fg-warning)]",
    "text-[var(--color-fg-error)]",
];

interface BacklogItemProps {
    task: CalendarTask;
}

/**
 * Draggable backlog task item.
 */
function BacklogItem({ task }: BacklogItemProps) {
    const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
        id: `backlog-${task.id}`,
        data: { task, fromBacklog: true },
    });

    const style = transform ? {
        transform: CSS.Translate.toString(transform),
    } : undefined;

    const priority = task.priority ?? 0;

    return (
        <div
            ref={setNodeRef}
            style={style}
            className={cn(
                "flex items-center gap-2 px-2 py-1 cursor-grab select-none",
                "hover:bg-[var(--color-bg-selection)]",
                "border-b border-[var(--color-bg-selection)]",
                isDragging && "opacity-50 z-50 cursor-grabbing"
            )}
            {...listeners}
            {...attributes}
        >
            {priority > 0 && (
                <span className={cn("text-xs", PRIORITY_COLORS[priority])}>
                    {PRIORITY_DISPLAY[priority]}
                </span>
            )}
            <span className="flex-1 truncate text-xs">{task.title}</span>
        </div>
    );
}

interface BacklogSidebarProps {
    tasks: CalendarTask[];
    isLoading?: boolean;
}

/**
 * Sidebar showing unscheduled tasks that can be dragged onto the calendar.
 */
export function BacklogSidebar({ tasks, isLoading }: BacklogSidebarProps) {
    return (
        <div className="w-48 flex-shrink-0 border-r border-[var(--color-fg-muted)] flex flex-col h-full">
            {/* Header */}
            <div className="px-2 py-2 border-b border-[var(--color-fg-muted)] bg-[var(--color-bg-main)]">
                <span className="text-xs text-[var(--color-fg-secondary)] uppercase">
                    Backlog ({tasks.length})
                </span>
            </div>

            {/* Task list */}
            <div className="flex-1 overflow-y-auto">
                {isLoading ? (
                    <div className="px-2 py-4 text-xs text-[var(--color-fg-muted)]">
                        Loading...
                    </div>
                ) : tasks.length === 0 ? (
                    <div className="px-2 py-4 text-xs text-[var(--color-fg-muted)]">
                        No unscheduled tasks
                    </div>
                ) : (
                    tasks.map((task) => (
                        <BacklogItem key={task.id} task={task} />
                    ))
                )}
            </div>

            {/* Hint */}
            <div className="px-2 py-1 border-t border-[var(--color-fg-muted)] text-[10px] text-[var(--color-fg-muted)]">
                Drag to calendar to schedule
            </div>
        </div>
    );
}
