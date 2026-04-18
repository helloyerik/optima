"use server";

import { requireUser } from "@/lib/auth";
import {
    validate,
    createTaskSchema,
    toggleTaskSchema,
    deleteTaskSchema,
    updateTaskPrioritySchema,
    updateTaskFieldSchema,
    getTasksSchema,
    searchTasksSchema,
} from "@/lib/validations";
import { ActionResult, actionSuccess, actionOk, actionError } from "@/types/actions";
import { revalidatePath } from "next/cache";

export type Task = {
    id: string;
    title: string;
    is_completed: boolean | null;
    priority: number | null;
    space_id: string | null;
    scheduled_start: string | null;
    recurrence_rule: string | null;
    created_at: string;
};

export type ScoredTask = Task & {
    /** Smart Today score: (priority * 100) - daysOld */
    score: number;
};

/**
 * Calculates the Smart Today score for a task.
 * Formula: Score = (Priority * 100) - DaysOld
 * - P0 (priority=2) → 200 base points
 * - P1 (priority=1) → 100 base points
 * - P2 (priority=0) → 0 base points
 * Higher scores appear first.
 */
function calculateSmartScore(task: Task): number {
    const priority = task.priority ?? 0;
    const createdAt = new Date(task.created_at);
    const now = new Date();
    const daysOld = Math.floor((now.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24));

    return (priority * 100) - daysOld;
}

/**
 * Fetches tasks from the database and applies Smart Today scoring.
 * Formula: Score = (Priority * 100) - DaysOld
 *
 * @param spaceId - (Optional) Filter tasks by space ID.
 * @returns ActionResult with array of scored task objects, sorted by score.
 */
export async function getTasks(spaceId?: string | null): Promise<ActionResult<ScoredTask[]>> {
    try {
        const input = validate(getTasksSchema, { spaceId });
        const { supabase, user } = await requireUser();

        let query = supabase
            .from("tasks")
            .select("id, title, is_completed, priority, space_id, scheduled_start, recurrence_rule, created_at")
            .eq("user_id", user.id)
            .is("deleted_at", null)
            .order("created_at", { ascending: false });

        if (input.spaceId) {
            query = query.eq("space_id", input.spaceId);
        }

        const { data, error } = await query;

        if (error) {
            console.error("Error fetching tasks:", JSON.stringify(error, null, 2));
            return actionError("Database error", "Failed to fetch tasks");
        }

        const tasks = (data || []) as Task[];

        // Calculate scores and sort by score descending
        const scoredTasks: ScoredTask[] = tasks
            .map((task) => ({
                ...task,
                score: calculateSmartScore(task),
            }))
            .sort((a, b) => {
                // First: Incomplete tasks beat completed ones
                if (a.is_completed !== b.is_completed) {
                    return a.is_completed ? 1 : -1;
                }
                // Second: Sort by score
                return b.score - a.score;
            });

        return actionSuccess(scoredTasks, `Loaded ${scoredTasks.length} task${scoredTasks.length !== 1 ? "s" : ""}`);
    } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        return actionError(message, "Failed to fetch tasks");
    }
}


/**
 * Toggles the completion status of a task.
 * @param taskId - The ID of the task to update.
 * @param completed - New completion state.
 * @returns ActionResult indicating success/failure.
 */
export async function toggleTask(taskId: string, completed: boolean): Promise<ActionResult<void>> {
    try {
        const input = validate(toggleTaskSchema, { taskId, completed });
        const { supabase, user } = await requireUser();

        const { error } = await supabase
            .from("tasks")
            .update({
                is_completed: input.completed,
                completed_at: input.completed ? new Date().toISOString() : null
            })
            .eq("id", input.taskId)
            .eq("user_id", user.id);

        if (error) {
            console.error("Error toggling task:", JSON.stringify(error, null, 2));
            return actionError("Database error", "Failed to toggle task");
        }

        revalidatePath("/");
        return actionOk(input.completed ? "Task completed" : "Task uncompleted");
    } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        return actionError(message, "Failed to toggle task");
    }
}

/**
 * Creates a new task.
 * @param title - The title of the task.
 * @returns ActionResult with the created task object.
 */
export async function createTask(title: string): Promise<ActionResult<Task>> {
    try {
        const input = validate(createTaskSchema, { title });
        const { supabase, user } = await requireUser();

        const { data, error } = await supabase
            .from("tasks")
            .insert({
                user_id: user.id,
                title: input.title,
                priority: input.priority,
                is_completed: false,
            })
            .select()
            .single();

        if (error) {
            console.error("Error creating task:", error);
            return actionError("Database error", "Failed to create task");
        }

        revalidatePath("/");
        return actionSuccess(data as Task, `Created: ${input.title}`);
    } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        return actionError(message, "Failed to create task");
    }
}

/**
 * Marks a task as deleted (soft delete).
 * @param taskId - The ID of the task to delete.
 * @returns ActionResult indicating success/failure.
 */
export async function deleteTask(taskId: string): Promise<ActionResult<void>> {
    try {
        const input = validate(deleteTaskSchema, { taskId });
        const { supabase, user } = await requireUser();

        const { error } = await supabase
            .from("tasks")
            .update({ deleted_at: new Date().toISOString() })
            .eq("id", input.taskId)
            .eq("user_id", user.id);

        if (error) {
            console.error("Error deleting task:", JSON.stringify(error, null, 2));
            return actionError("Database error", "Failed to delete task");
        }

        revalidatePath("/");
        return actionOk("Task deleted");
    } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        return actionError(message, "Failed to delete task");
    }
}

/**
 * Updates the priority of a task.
 * @param taskId - The ID of the task.
 * @param priority - The new priority value (0-4).
 * @returns ActionResult indicating success/failure.
 */
export async function updateTaskPriority(taskId: string, priority: number): Promise<ActionResult<void>> {
    try {
        const input = validate(updateTaskPrioritySchema, { taskId, priority });
        const { supabase, user } = await requireUser();

        const { error } = await supabase
            .from("tasks")
            .update({ priority: input.priority })
            .eq("id", input.taskId)
            .eq("user_id", user.id);

        if (error) {
            console.error("Error updating priority:", error);
            return actionError("Database error", "Failed to update priority");
        }

        revalidatePath("/");
        const priorityLabels = ["P2", "P1", "P0"];
        return actionOk(`Priority set to ${priorityLabels[input.priority] || `P${input.priority}`}`);
    } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        return actionError(message, "Failed to update priority");
    }
}

/**
 * Updates a specific field of a task.
 * @param taskId - The ID of the task.
 * @param field - The field name (only whitelisted fields allowed).
 * @param value - The new value for the field.
 * @returns ActionResult indicating success/failure.
 */
export async function updateTaskField(
    taskId: string,
    field: string,
    value: string | null
): Promise<ActionResult<void>> {
    try {
        const input = validate(updateTaskFieldSchema, { taskId, field, value });
        const { supabase, user } = await requireUser();

        const { error } = await supabase
            .from("tasks")
            .update({ [input.field]: input.value })
            .eq("id", input.taskId)
            .eq("user_id", user.id);

        if (error) {
            console.error(`Error updating task field "${input.field}":`, error);
            return actionError("Database error", `Failed to update ${input.field}`);
        }

        revalidatePath("/");

        const fieldLabels: Record<string, string> = {
            scheduled_start: "Schedule updated",
            recurrence_rule: "Recurrence updated",
            title: "Title updated",
        };
        return actionOk(fieldLabels[input.field] || `${input.field} updated`);
    } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        return actionError(message, `Failed to update ${field}`);
    }
}

/**
 * Simple fuzzy matching: checks if all query characters appear in order.
 * Returns a score (lower is better match), or -1 if no match.
 */
function fuzzyMatch(query: string, target: string): number {
    const lowerQuery = query.toLowerCase();
    const lowerTarget = target.toLowerCase();

    let queryIdx = 0;
    let score = 0;
    let lastMatchIdx = -1;

    for (let i = 0; i < lowerTarget.length && queryIdx < lowerQuery.length; i++) {
        if (lowerTarget[i] === lowerQuery[queryIdx]) {
            // Bonus for consecutive matches
            if (lastMatchIdx === i - 1) {
                score -= 5;
            }
            // Bonus for match at word boundary
            if (i === 0 || lowerTarget[i - 1] === " " || lowerTarget[i - 1] === "-") {
                score -= 10;
            }
            lastMatchIdx = i;
            queryIdx++;
            score += i; // Prefer earlier matches
        }
    }

    // All query characters found?
    return queryIdx === lowerQuery.length ? score : -1;
}

/**
 * Searches tasks by title using fuzzy matching.
 * @param query - The search query string.
 * @param limit - Maximum number of results (default: 10).
 * @returns ActionResult with matching tasks sorted by relevance.
 */
export async function searchTasks(query: string, limit: number = 10): Promise<ActionResult<Task[]>> {
    try {
        const input = validate(searchTasksSchema, { query, limit });
        const { supabase, user } = await requireUser();

        // Empty query returns no results
        if (!input.query) {
            return actionSuccess([], "Enter a search term");
        }

        // Fetch all non-deleted tasks for fuzzy search
        const { data, error } = await supabase
            .from("tasks")
            .select("id, title, is_completed, priority, space_id, scheduled_start, recurrence_rule, created_at")
            .eq("user_id", user.id)
            .is("deleted_at", null);

        if (error) {
            console.error("Error searching tasks:", JSON.stringify(error, null, 2));
            return actionError("Database error", "Failed to search tasks");
        }

        const tasks = (data || []) as Task[];

        // Apply fuzzy matching and sort by score
        const matches = tasks
            .map((task) => ({
                task,
                score: fuzzyMatch(input.query, task.title),
            }))
            .filter((m) => m.score >= 0)
            .sort((a, b) => a.score - b.score)
            .slice(0, input.limit)
            .map((m) => m.task);

        return actionSuccess(matches, `Found ${matches.length} result${matches.length !== 1 ? "s" : ""}`);
    } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        return actionError(message, "Failed to search tasks");
    }
}

/**
 * Deletes all tasks for the current user.
 * @returns ActionResult indicating success/failure.
 */
export async function purgeTasks(): Promise<ActionResult<void>> {
    try {
        const { supabase, user } = await requireUser();

        const { error } = await supabase
            .from("tasks")
            .update({ deleted_at: new Date().toISOString() })
            .eq("user_id", user.id)
            .is("deleted_at", null);

        if (error) {
            console.error("Error purging tasks:", JSON.stringify(error, null, 2));
            return actionError("Database error", "Failed to purge tasks");
        }

        revalidatePath("/");
        return actionOk("All tasks cleared");
    } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        return actionError(message, "Failed to purge tasks");
    }
}
