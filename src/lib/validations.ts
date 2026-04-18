import { z } from "zod";

// Common validators
const uuidSchema = z.string().uuid("Invalid UUID format");

// Task Schemas
export const createTaskSchema = z.object({
    title: z
        .string()
        .min(1, "Title is required")
        .max(500, "Title must be 500 characters or less")
        .trim(),
    spaceId: uuidSchema.optional().nullable(),
    priority: z.coerce.number().int().min(0).max(4).default(0),
});

export const toggleTaskSchema = z.object({
    taskId: uuidSchema,
    completed: z.boolean(),
});

export const deleteTaskSchema = z.object({
    taskId: uuidSchema,
});

export const updateTaskPrioritySchema = z.object({
    taskId: uuidSchema,
    priority: z.coerce.number().int().min(0, "Priority must be at least 0").max(4, "Priority must be at most 4"),
});

const allowedTaskFields = ["scheduled_start", "recurrence_rule", "title"] as const;

export const updateTaskFieldSchema = z.object({
    taskId: uuidSchema,
    field: z.enum(allowedTaskFields, {
        message: "Field must be one of: scheduled_start, recurrence_rule, title",
    }),
    value: z.string().max(1000).nullable(),
});

export const getTasksSchema = z.object({
    spaceId: uuidSchema.optional().nullable(),
});

export const searchTasksSchema = z.object({
    query: z.string().max(200, "Query must be 200 characters or less").trim(),
    limit: z.coerce.number().int().min(1).max(50).default(10),
});

// Space Schemas
export const createSpaceSchema = z.object({
    name: z
        .string()
        .min(1, "Name is required")
        .max(100, "Name must be 100 characters or less")
        .trim(),
    color: z
        .string()
        .max(50, "Color must be 50 characters or less")
        .optional()
        .default("ansi-white"),
});

export const deleteSpaceSchema = z.object({
    spaceId: uuidSchema,
});

// Habit Schemas
export const checkInHabitSchema = z.object({
    taskId: uuidSchema,
});

export const getCompletionLogsSchema = z.object({
    days: z.coerce.number().int().min(1).max(730).default(365),
});

// Type exports for use in actions
export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type ToggleTaskInput = z.infer<typeof toggleTaskSchema>;
export type DeleteTaskInput = z.infer<typeof deleteTaskSchema>;
export type UpdateTaskPriorityInput = z.infer<typeof updateTaskPrioritySchema>;
export type UpdateTaskFieldInput = z.infer<typeof updateTaskFieldSchema>;
export type GetTasksInput = z.infer<typeof getTasksSchema>;
export type SearchTasksInput = z.infer<typeof searchTasksSchema>;
export type CreateSpaceInput = z.infer<typeof createSpaceSchema>;
export type DeleteSpaceInput = z.infer<typeof deleteSpaceSchema>;
export type CheckInHabitInput = z.infer<typeof checkInHabitSchema>;
export type GetCompletionLogsInput = z.infer<typeof getCompletionLogsSchema>;

// Validation helper that throws a user-friendly error
export function validate<T>(schema: z.ZodSchema<T>, data: unknown): T {
    const result = schema.safeParse(data);
    if (!result.success) {
        const message = result.error.issues.map((e) => e.message).join(", ");
        throw new Error(`Validation error: ${message}`);
    }
    return result.data;
}
