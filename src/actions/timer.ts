"use server";

import { requireUser } from "@/lib/auth";
import { ActionResult, actionSuccess, actionError } from "@/types/actions";
import { revalidatePath } from "next/cache";

export type ActiveTimer = {
    task_id: string;
    task_title: string;
    timer_start_at: string;
};

export type TimeLog = {
    id: string;
    task_id: string;
    started_at: string;
    stopped_at: string | null;
    duration: number | null;
};

/**
 * Get the currently active timer (if any).
 */
export async function getActiveTimer(): Promise<ActionResult<ActiveTimer | null>> {
    try {
        const { supabase, user } = await requireUser();

        // Find task with active timer
        const { data, error } = await supabase
            .from("tasks")
            .select("id, title, metadata")
            .eq("user_id", user.id)
            .is("deleted_at", null)
            .not("metadata->timer_start_at", "is", null)
            .single();

        if (error && error.code !== "PGRST116") { // PGRST116 = no rows
            console.error("Error fetching active timer:", error);
            return actionError("Database error", "Failed to check timer");
        }

        if (!data) {
            return actionSuccess(null, "No active timer");
        }

        const metadata = data.metadata as { timer_start_at?: string } | null;
        if (!metadata?.timer_start_at) {
            return actionSuccess(null, "No active timer");
        }

        return actionSuccess({
            task_id: data.id,
            task_title: data.title,
            timer_start_at: metadata.timer_start_at,
        }, "Timer active");
    } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        return actionError(message, "Failed to check timer");
    }
}

/**
 * Start timer on a task.
 */
export async function startTimer(taskId: string): Promise<ActionResult<ActiveTimer>> {
    try {
        if (!taskId) {
            return actionError("Missing task ID");
        }

        const { supabase, user } = await requireUser();

        // First, stop any existing timer
        const { data: existingTimer } = await supabase
            .from("tasks")
            .select("id, metadata")
            .eq("user_id", user.id)
            .is("deleted_at", null)
            .not("metadata->timer_start_at", "is", null)
            .single();

        if (existingTimer) {
            // Stop the existing timer first
            await stopTimerInternal(supabase, user.id, existingTimer.id);
        }

        // Start new timer
        const now = new Date().toISOString();
        const { data, error } = await supabase
            .from("tasks")
            .update({
                metadata: { timer_start_at: now },
            })
            .eq("id", taskId)
            .eq("user_id", user.id)
            .select("id, title")
            .single();

        if (error) {
            console.error("Error starting timer:", error);
            return actionError("Database error", "Failed to start timer");
        }

        revalidatePath("/");
        revalidatePath("/calendar");

        return actionSuccess({
            task_id: data.id,
            task_title: data.title,
            timer_start_at: now,
        }, `Timer started: ${data.title}`);
    } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        return actionError(message, "Failed to start timer");
    }
}

/**
 * Internal helper to stop a timer and create time log.
 */
async function stopTimerInternal(
    supabase: Awaited<ReturnType<typeof requireUser>>["supabase"],
    userId: string,
    taskId: string
): Promise<{ duration: number } | null> {
    // Get the task with timer
    const { data: task } = await supabase
        .from("tasks")
        .select("id, metadata")
        .eq("id", taskId)
        .eq("user_id", userId)
        .single();

    if (!task) return null;

    const metadata = task.metadata as { timer_start_at?: string } | null;
    if (!metadata?.timer_start_at) return null;

    const startedAt = new Date(metadata.timer_start_at);
    const stoppedAt = new Date();
    const duration = Math.floor((stoppedAt.getTime() - startedAt.getTime()) / 1000);

    // Create time log entry
    await supabase.from("time_logs").insert({
        task_id: taskId,
        user_id: userId,
        started_at: metadata.timer_start_at,
        stopped_at: stoppedAt.toISOString(),
        duration,
    });

    // Clear timer from task
    await supabase
        .from("tasks")
        .update({ metadata: {} })
        .eq("id", taskId)
        .eq("user_id", userId);

    return { duration };
}

/**
 * Stop the active timer on a task.
 */
export async function stopTimer(taskId: string): Promise<ActionResult<{ duration: number }>> {
    try {
        if (!taskId) {
            return actionError("Missing task ID");
        }

        const { supabase, user } = await requireUser();

        const result = await stopTimerInternal(supabase, user.id, taskId);

        if (!result) {
            return actionError("No active timer on this task");
        }

        revalidatePath("/");
        revalidatePath("/calendar");

        const minutes = Math.floor(result.duration / 60);
        const seconds = result.duration % 60;
        const timeStr = minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;

        return actionSuccess(result, `Timer stopped: ${timeStr}`);
    } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        return actionError(message, "Failed to stop timer");
    }
}

/**
 * Get time logs for a task.
 */
export async function getTaskTimeLogs(taskId: string): Promise<ActionResult<TimeLog[]>> {
    try {
        if (!taskId) {
            return actionError("Missing task ID");
        }

        const { supabase, user } = await requireUser();

        const { data, error } = await supabase
            .from("time_logs")
            .select("id, task_id, started_at, stopped_at, duration")
            .eq("task_id", taskId)
            .eq("user_id", user.id)
            .order("started_at", { ascending: false });

        if (error) {
            console.error("Error fetching time logs:", error);
            return actionError("Database error", "Failed to load time logs");
        }

        return actionSuccess(data as TimeLog[], `${data?.length || 0} time entries`);
    } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        return actionError(message, "Failed to load time logs");
    }
}

/**
 * Get total time spent on a task.
 */
export async function getTaskTotalTime(taskId: string): Promise<ActionResult<number>> {
    try {
        if (!taskId) {
            return actionError("Missing task ID");
        }

        const { supabase, user } = await requireUser();

        const { data, error } = await supabase
            .from("time_logs")
            .select("duration")
            .eq("task_id", taskId)
            .eq("user_id", user.id);

        if (error) {
            console.error("Error fetching total time:", error);
            return actionError("Database error", "Failed to calculate time");
        }

        const total = data?.reduce((sum, log) => sum + (log.duration || 0), 0) || 0;
        return actionSuccess(total, `Total: ${Math.floor(total / 60)}m`);
    } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        return actionError(message, "Failed to calculate time");
    }
}
