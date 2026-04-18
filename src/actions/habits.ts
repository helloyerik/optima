"use server";

import { requireUser } from "@/lib/auth";
import {
    validate,
    checkInHabitSchema,
    getCompletionLogsSchema,
} from "@/lib/validations";
import { ActionResult, actionSuccess, actionError } from "@/types/actions";
import {
    isDueToday,
    calculateStreak,
    getPresetName,
    type StreakInfo,
} from "@/lib/habits";
import { revalidatePath } from "next/cache";

export type Habit = {
    id: string;
    title: string;
    description: string | null;
    recurrence_rule: string | null;
    priority: number;
    created_at: string;
};

export type HabitWithStatus = Habit & {
    streak: StreakInfo;
    isDueToday: boolean;
    isCompletedToday: boolean;
    scheduleLabel: string;
};

export type CompletionLog = {
    id: string;
    task_id: string;
    completed_at: string;
};

/**
 * Fetches all habits (tasks with a recurrence rule) for the current user.
 * @returns ActionResult with array of habit objects.
 */
export async function getHabits(): Promise<ActionResult<Habit[]>> {
    try {
        const { supabase, user } = await requireUser();

        const { data, error } = await supabase
            .from("tasks")
            .select("id, title, description, recurrence_rule, priority, created_at")
            .eq("user_id", user.id)
            .not("recurrence_rule", "is", null)
            .is("deleted_at", null)
            .order("priority", { ascending: false })
            .order("created_at", { ascending: false });

        if (error) {
            console.error("Error fetching habits:", error);
            return actionError("Database error", "Failed to fetch habits");
        }

        const habits = (data as Habit[]) || [];
        return actionSuccess(habits, `Loaded ${habits.length} habit${habits.length !== 1 ? "s" : ""}`);
    } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        return actionError(message, "Failed to fetch habits");
    }
}

/**
 * Fetches all habits with their current status (streak, due today, etc.)
 * @returns ActionResult with array of habits including status information.
 */
export async function getHabitsWithStatus(): Promise<ActionResult<HabitWithStatus[]>> {
    try {
        const { supabase, user } = await requireUser();

        // Fetch habits
        const { data: habitsData, error: habitsError } = await supabase
            .from("tasks")
            .select("id, title, description, recurrence_rule, priority, created_at")
            .eq("user_id", user.id)
            .not("recurrence_rule", "is", null)
            .is("deleted_at", null)
            .order("priority", { ascending: false })
            .order("created_at", { ascending: false });

        if (habitsError) {
            console.error("Error fetching habits:", habitsError);
            return actionError("Database error", "Failed to fetch habits");
        }

        const habits = (habitsData as Habit[]) || [];
        if (habits.length === 0) {
            return actionSuccess([], "No habits found");
        }

        // Fetch completion logs for all habits (past year)
        const habitIds = habits.map((h) => h.id);
        const startDate = new Date();
        startDate.setFullYear(startDate.getFullYear() - 1);

        const { data: logsData, error: logsError } = await supabase
            .from("completion_logs")
            .select("task_id, completed_at")
            .eq("user_id", user.id)
            .in("task_id", habitIds)
            .gte("completed_at", startDate.toISOString().split("T")[0]);

        if (logsError) {
            console.error("Error fetching completion logs:", logsError);
            return actionError("Database error", "Failed to fetch completion logs");
        }

        const logs = (logsData as { task_id: string; completed_at: string }[]) || [];

        // Group logs by habit
        const logsByHabit = new Map<string, string[]>();
        for (const log of logs) {
            const existing = logsByHabit.get(log.task_id) || [];
            existing.push(log.completed_at);
            logsByHabit.set(log.task_id, existing);
        }

        // Calculate status for each habit
        const today = new Date().toISOString().split("T")[0];
        const habitsWithStatus: HabitWithStatus[] = habits.map((habit) => {
            const completedDates = logsByHabit.get(habit.id) || [];
            const isCompletedToday = completedDates.includes(today);
            const due = habit.recurrence_rule ? isDueToday(habit.recurrence_rule) : false;

            const streak = habit.recurrence_rule
                ? calculateStreak(habit.recurrence_rule, completedDates, habit.created_at)
                : {
                      current: 0,
                      longest: 0,
                      isFrozen: false,
                      atRisk: false,
                      daysUntilReset: 1,
                      lastCompleted: null,
                  };

            const scheduleLabel = habit.recurrence_rule
                ? getPresetName(habit.recurrence_rule)
                : "No schedule";

            return {
                ...habit,
                streak,
                isDueToday: due,
                isCompletedToday,
                scheduleLabel,
            };
        });

        return actionSuccess(habitsWithStatus, `Loaded ${habitsWithStatus.length} habit${habitsWithStatus.length !== 1 ? "s" : ""}`);
    } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        return actionError(message, "Failed to fetch habits");
    }
}

/**
 * Get habits that are due today.
 */
export async function getTodayHabits(): Promise<ActionResult<HabitWithStatus[]>> {
    const result = await getHabitsWithStatus();
    if (!result.success || !result.data) {
        return result;
    }

    const todayHabits = result.data.filter((h) => h.isDueToday);
    return actionSuccess(todayHabits, `${todayHabits.length} habit${todayHabits.length !== 1 ? "s" : ""} due today`);
}

/**
 * Fetches completion logs for the past N days.
 * @param days - Number of days to fetch logs for (default: 365, max: 730).
 * @returns ActionResult with array of completion log objects.
 */
export async function getCompletionLogs(days: number = 365): Promise<ActionResult<CompletionLog[]>> {
    try {
        const input = validate(getCompletionLogsSchema, { days });
        const { supabase, user } = await requireUser();

        const startDate = new Date();
        startDate.setDate(startDate.getDate() - input.days);

        const { data, error } = await supabase
            .from("completion_logs")
            .select("id, task_id, completed_at")
            .eq("user_id", user.id)
            .gte("completed_at", startDate.toISOString().split("T")[0])
            .order("completed_at", { ascending: false });

        if (error) {
            console.error("Error fetching completion logs:", error);
            return actionError("Database error", "Failed to fetch completion logs");
        }

        const logs = (data as CompletionLog[]) || [];
        return actionSuccess(logs, `Loaded ${logs.length} completion log${logs.length !== 1 ? "s" : ""}`);
    } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        return actionError(message, "Failed to fetch completion logs");
    }
}

/**
 * Marks a habit as completed for today.
 * @param taskId - ID of the habit to check in.
 * @returns ActionResult with boolean indicating if this was a new check-in.
 */
export async function checkInHabit(taskId: string): Promise<ActionResult<boolean>> {
    try {
        const input = validate(checkInHabitSchema, { taskId });
        const { supabase, user } = await requireUser();

        const today = new Date().toISOString().split("T")[0];

        const { error } = await supabase
            .from("completion_logs")
            .insert({
                task_id: input.taskId,
                user_id: user.id,
                completed_at: today,
            });

        if (error) {
            // Unique constraint violation means already checked in
            if (error.code === "23505") {
                return actionSuccess(false, "Already checked in today");
            }
            console.error("Error checking in habit:", error);
            return actionError("Database error", "Failed to check in habit");
        }

        revalidatePath("/");
        revalidatePath("/habits");

        return actionSuccess(true, "Habit checked in!");
    } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        return actionError(message, "Failed to check in habit");
    }
}

/**
 * Undo a habit check-in for today.
 */
export async function uncheckInHabit(taskId: string): Promise<ActionResult<boolean>> {
    try {
        const input = validate(checkInHabitSchema, { taskId });
        const { supabase, user } = await requireUser();

        const today = new Date().toISOString().split("T")[0];

        const { error } = await supabase
            .from("completion_logs")
            .delete()
            .eq("task_id", input.taskId)
            .eq("user_id", user.id)
            .eq("completed_at", today);

        if (error) {
            console.error("Error unchecking habit:", error);
            return actionError("Database error", "Failed to undo check-in");
        }

        revalidatePath("/");
        revalidatePath("/habits");

        return actionSuccess(true, "Check-in removed");
    } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        return actionError(message, "Failed to undo check-in");
    }
}

/**
 * Create a new habit.
 */
export async function createHabit(
    title: string,
    recurrenceRule: string,
    description?: string,
    priority: number = 0
): Promise<ActionResult<Habit>> {
    try {
        if (!title.trim()) {
            return actionError("Title is required");
        }
        if (!recurrenceRule) {
            return actionError("Recurrence rule is required");
        }

        const { supabase, user } = await requireUser();

        const { data, error } = await supabase
            .from("tasks")
            .insert({
                user_id: user.id,
                title: title.trim(),
                description: description || null,
                priority,
                recurrence_rule: recurrenceRule,
            })
            .select("id, title, description, recurrence_rule, priority, created_at")
            .single();

        if (error) {
            console.error("Error creating habit:", error);
            return actionError("Database error", "Failed to create habit");
        }

        revalidatePath("/");
        revalidatePath("/habits");

        return actionSuccess(data as Habit, `Created habit: ${title}`);
    } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        return actionError(message, "Failed to create habit");
    }
}

/**
 * Delete a habit (soft delete).
 */
export async function deleteHabit(taskId: string): Promise<ActionResult<boolean>> {
    try {
        if (!taskId) {
            return actionError("Task ID is required");
        }

        const { supabase, user } = await requireUser();

        const { error } = await supabase
            .from("tasks")
            .update({ deleted_at: new Date().toISOString() })
            .eq("id", taskId)
            .eq("user_id", user.id);

        if (error) {
            console.error("Error deleting habit:", error);
            return actionError("Database error", "Failed to delete habit");
        }

        revalidatePath("/");
        revalidatePath("/habits");

        return actionSuccess(true, "Habit deleted");
    } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        return actionError(message, "Failed to delete habit");
    }
}
