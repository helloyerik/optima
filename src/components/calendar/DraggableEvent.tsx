"use client";

import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { cn } from "@/lib/utils";
import type { CalendarTask } from "@/actions/calendar";

interface DraggableEventProps {
    task: CalendarTask;
    top: number;
    height: number;
    /** Width as percentage (0-100), defaults to 100 */
    width?: number;
    /** Left offset as percentage (0-100), defaults to 0 */
    left?: number;
    onClick: () => void;
}

/**
 * Resize handle at the bottom of the event.
 */
function ResizeHandle({ taskId }: { taskId: string }) {
    const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
        id: `resize-${taskId}`,
        data: { taskId, isResize: true },
    });

    return (
        <div
            ref={setNodeRef}
            className={cn(
                "absolute bottom-0 left-0 right-0 h-2 cursor-ns-resize",
                "hover:bg-[var(--color-bg-main)] hover:bg-opacity-30",
                isDragging && "bg-[var(--color-bg-main)] bg-opacity-50"
            )}
            onClick={(e) => e.stopPropagation()}
            {...listeners}
            {...attributes}
        />
    );
}

/**
 * Draggable calendar event block.
 * Can be dragged to reschedule or resized from bottom edge.
 */
export function DraggableEvent({ task, top, height, width = 100, left = 0, onClick }: DraggableEventProps) {
    const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
        id: task.id,
        data: { task, isMove: true },
    });

    // Calculate positioning with overlap support
    const leftPx = `calc(${left}% + 2px)`;
    const widthPx = `calc(${width}% - 4px)`;

    const style = {
        top,
        height,
        left: leftPx,
        width: widthPx,
        transform: CSS.Translate.toString(transform),
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            className={cn(
                "absolute px-1 py-0.5 rounded-sm overflow-hidden",
                "font-mono text-xs select-none group",
                "bg-[var(--color-fg-accent)] text-[var(--color-bg-main)]",
                task.is_completed && "opacity-50 line-through",
                isDragging && "opacity-70 z-50 shadow-lg"
            )}
            onClick={(e) => {
                if (!isDragging) {
                    e.stopPropagation();
                    onClick();
                }
            }}
            title={task.title}
        >
            {/* Main draggable area */}
            <div
                className="cursor-grab active:cursor-grabbing"
                {...listeners}
                {...attributes}
            >
                <div className="truncate">{task.title}</div>
                {height > 32 && task.scheduled_start && (
                    <div className="text-[10px] opacity-70">
                        {new Date(task.scheduled_start).toLocaleTimeString("en-US", {
                            hour: "2-digit",
                            minute: "2-digit",
                            hour12: false,
                        })}
                    </div>
                )}
            </div>

            {/* Resize handle at bottom */}
            <ResizeHandle taskId={task.id} />
        </div>
    );
}
