"use server";

import { requireUser } from "@/lib/auth";
import { ActionResult, actionSuccess, actionError } from "@/types/actions";
import { revalidatePath } from "next/cache";

/**
 * Fetches unscheduled tasks for the backlog sidebar.
 */
export async function getUnscheduledTasks(): Promise<ActionResult<CalendarTask[]>> {
    try {
        const { supabase, user } = await requireUser();

        const { data, error } = await supabase
            .from("tasks")
            .select("id, title, description, is_completed, priority, scheduled_start, scheduled_end, space_id")
            .eq("user_id", user.id)
            .is("deleted_at", null)
            .is("scheduled_start", null)
            .eq("is_completed", false)
            .order("priority", { ascending: false })
            .order("created_at", { ascending: false })
            .limit(50);

        if (error) {
            console.error("Error fetching unscheduled tasks:", error);
            return actionError("Database error", "Failed to load backlog");
        }

        return actionSuccess(data as CalendarTask[], `${data?.length || 0} tasks in backlog`);
    } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        return actionError(message, "Failed to load backlog");
    }
}

export type CalendarTask = {
    id: string;
    title: string;
    description: string | null;
    is_completed: boolean | null;
    priority: number | null;
    scheduled_start: string | null;
    scheduled_end: string | null;
    space_id: string | null;
};

/**
 * Fetches tasks scheduled within a date range for calendar views.
 */
export async function getScheduledTasks(
    startDate: string,
    endDate: string
): Promise<ActionResult<CalendarTask[]>> {
    try {
        const { supabase, user } = await requireUser();

        const { data, error } = await supabase
            .from("tasks")
            .select("id, title, description, is_completed, priority, scheduled_start, scheduled_end, space_id")
            .eq("user_id", user.id)
            .is("deleted_at", null)
            .not("scheduled_start", "is", null)
            .gte("scheduled_start", startDate)
            .lte("scheduled_start", endDate)
            .order("scheduled_start", { ascending: true });

        if (error) {
            console.error("Error fetching scheduled tasks:", error);
            return actionError("Database error", "Failed to load calendar");
        }

        return actionSuccess(data as CalendarTask[], `Loaded ${data?.length || 0} events`);
    } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        return actionError(message, "Failed to load calendar");
    }
}

/**
 * Schedule a task by setting its start and end times.
 */
export async function scheduleTask(
    taskId: string,
    scheduledStart: string,
    scheduledEnd: string
): Promise<ActionResult<void>> {
    try {
        if (!taskId || !scheduledStart || !scheduledEnd) {
            return actionError("Missing required fields");
        }

        const { supabase, user } = await requireUser();

        const { error } = await supabase
            .from("tasks")
            .update({
                scheduled_start: scheduledStart,
                scheduled_end: scheduledEnd,
            })
            .eq("id", taskId)
            .eq("user_id", user.id);

        if (error) {
            console.error("Error scheduling task:", error);
            return actionError("Database error", "Failed to schedule");
        }

        revalidatePath("/");
        revalidatePath("/calendar");
        return actionSuccess(undefined, "Task scheduled");
    } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        return actionError(message, "Failed to schedule");
    }
}

/**
 * Remove scheduling from a task (move back to backlog).
 */
export async function unscheduleTask(taskId: string): Promise<ActionResult<void>> {
    try {
        if (!taskId) {
            return actionError("Missing task ID");
        }

        const { supabase, user } = await requireUser();

        const { error } = await supabase
            .from("tasks")
            .update({
                scheduled_start: null,
                scheduled_end: null,
            })
            .eq("id", taskId)
            .eq("user_id", user.id);

        if (error) {
            console.error("Error unscheduling task:", error);
            return actionError("Database error", "Failed to unschedule");
        }

        revalidatePath("/");
        revalidatePath("/calendar");
        return actionSuccess(undefined, "Task unscheduled");
    } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        return actionError(message, "Failed to unschedule");
    }
}

/**
 * Quick create a scheduled task directly on the calendar.
 */
export async function createScheduledTask(
    title: string,
    scheduledStart: string,
    scheduledEnd: string
): Promise<ActionResult<CalendarTask>> {
    try {
        if (!title?.trim() || !scheduledStart || !scheduledEnd) {
            return actionError("Missing required fields");
        }

        const { supabase, user } = await requireUser();

        const { data, error } = await supabase
            .from("tasks")
            .insert({
                user_id: user.id,
                title: title.trim(),
                scheduled_start: scheduledStart,
                scheduled_end: scheduledEnd,
                is_completed: false,
                priority: 0,
            })
            .select("id, title, description, is_completed, priority, scheduled_start, scheduled_end, space_id")
            .single();

        if (error) {
            console.error("Error creating scheduled task:", error);
            return actionError("Database error", "Failed to create");
        }

        revalidatePath("/");
        revalidatePath("/calendar");
        return actionSuccess(data as CalendarTask, `Created: ${title}`);
    } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        return actionError(message, "Failed to create");
    }
}

/**
 * Update a calendar task (title, description, times, priority).
 */
export async function updateCalendarTask(
    taskId: string,
    updates: {
        title?: string;
        description?: string | null;
        scheduled_start?: string;
        scheduled_end?: string;
        priority?: number;
    }
): Promise<ActionResult<CalendarTask>> {
    try {
        if (!taskId) {
            return actionError("Missing task ID");
        }

        const { supabase, user } = await requireUser();

        // Build update object, only including provided fields
        const updateData: Record<string, unknown> = {};
        if (updates.title !== undefined) updateData.title = updates.title.trim();
        if (updates.description !== undefined) updateData.description = updates.description;
        if (updates.scheduled_start !== undefined) updateData.scheduled_start = updates.scheduled_start;
        if (updates.scheduled_end !== undefined) updateData.scheduled_end = updates.scheduled_end;
        if (updates.priority !== undefined) updateData.priority = updates.priority;

        if (Object.keys(updateData).length === 0) {
            return actionError("No fields to update");
        }

        const { data, error } = await supabase
            .from("tasks")
            .update(updateData)
            .eq("id", taskId)
            .eq("user_id", user.id)
            .select("id, title, description, is_completed, priority, scheduled_start, scheduled_end, space_id")
            .single();

        if (error) {
            console.error("Error updating calendar task:", error);
            return actionError("Database error", "Failed to update");
        }

        revalidatePath("/");
        revalidatePath("/calendar");
        return actionSuccess(data as CalendarTask, "Event updated");
    } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        return actionError(message, "Failed to update");
    }
}

/**
 * Delete a calendar task.
 */
export async function deleteCalendarTask(taskId: string): Promise<ActionResult<void>> {
    try {
        if (!taskId) {
            return actionError("Missing task ID");
        }

        const { supabase, user } = await requireUser();

        const { error } = await supabase
            .from("tasks")
            .update({ deleted_at: new Date().toISOString() })
            .eq("id", taskId)
            .eq("user_id", user.id);

        if (error) {
            console.error("Error deleting calendar task:", error);
            return actionError("Database error", "Failed to delete");
        }

        revalidatePath("/");
        revalidatePath("/calendar");
        return actionSuccess(undefined, "Event deleted");
    } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        return actionError(message, "Failed to delete");
    }
}
