/**
 * Database types generated from initial_schema.sql
 * These types provide full IDE autocomplete and compile-time safety for Supabase queries.
 *
 * To regenerate from live database:
 * npx supabase gen types typescript --project-id YOUR_PROJECT_ID > src/types/database.types.ts
 */

export type Json =
    | string
    | number
    | boolean
    | null
    | { [key: string]: Json | undefined }
    | Json[];

export interface Database {
    public: {
        Tables: {
            profiles: {
                Row: {
                    id: string;
                    username: string | null;
                    full_name: string | null;
                    avatar_url: string | null;
                    xp: number;
                    level: number;
                    created_at: string;
                    updated_at: string;
                };
                Insert: {
                    id: string;
                    username?: string | null;
                    full_name?: string | null;
                    avatar_url?: string | null;
                    xp?: number;
                    level?: number;
                    created_at?: string;
                    updated_at?: string;
                };
                Update: {
                    id?: string;
                    username?: string | null;
                    full_name?: string | null;
                    avatar_url?: string | null;
                    xp?: number;
                    level?: number;
                    created_at?: string;
                    updated_at?: string;
                };
                Relationships: [];
            };
            spaces: {
                Row: {
                    id: string;
                    user_id: string;
                    name: string;
                    icon: string | null;
                    color: string | null;
                    is_archived: boolean;
                    created_at: string;
                    updated_at: string;
                };
                Insert: {
                    id?: string;
                    user_id: string;
                    name: string;
                    icon?: string | null;
                    color?: string | null;
                    is_archived?: boolean;
                    created_at?: string;
                    updated_at?: string;
                };
                Update: {
                    id?: string;
                    user_id?: string;
                    name?: string;
                    icon?: string | null;
                    color?: string | null;
                    is_archived?: boolean;
                    created_at?: string;
                    updated_at?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: "spaces_user_id_fkey";
                        columns: ["user_id"];
                        referencedRelation: "profiles";
                        referencedColumns: ["id"];
                    }
                ];
            };
            tasks: {
                Row: {
                    id: string;
                    user_id: string;
                    space_id: string | null;
                    parent_id: string | null;
                    title: string;
                    description: string | null;
                    priority: number;
                    scheduled_start: string | null;
                    scheduled_end: string | null;
                    is_completed: boolean;
                    completed_at: string | null;
                    recurrence_rule: string | null;
                    metadata: Json;
                    deleted_at: string | null;
                    created_at: string;
                    updated_at: string;
                };
                Insert: {
                    id?: string;
                    user_id: string;
                    space_id?: string | null;
                    parent_id?: string | null;
                    title: string;
                    description?: string | null;
                    priority?: number;
                    scheduled_start?: string | null;
                    scheduled_end?: string | null;
                    is_completed?: boolean;
                    completed_at?: string | null;
                    recurrence_rule?: string | null;
                    metadata?: Json;
                    deleted_at?: string | null;
                    created_at?: string;
                    updated_at?: string;
                };
                Update: {
                    id?: string;
                    user_id?: string;
                    space_id?: string | null;
                    parent_id?: string | null;
                    title?: string;
                    description?: string | null;
                    priority?: number;
                    scheduled_start?: string | null;
                    scheduled_end?: string | null;
                    is_completed?: boolean;
                    completed_at?: string | null;
                    recurrence_rule?: string | null;
                    metadata?: Json;
                    deleted_at?: string | null;
                    created_at?: string;
                    updated_at?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: "tasks_user_id_fkey";
                        columns: ["user_id"];
                        referencedRelation: "profiles";
                        referencedColumns: ["id"];
                    },
                    {
                        foreignKeyName: "tasks_space_id_fkey";
                        columns: ["space_id"];
                        referencedRelation: "spaces";
                        referencedColumns: ["id"];
                    },
                    {
                        foreignKeyName: "tasks_parent_id_fkey";
                        columns: ["parent_id"];
                        referencedRelation: "tasks";
                        referencedColumns: ["id"];
                    }
                ];
            };
            completion_logs: {
                Row: {
                    id: string;
                    task_id: string;
                    user_id: string;
                    completed_at: string;
                    metadata: Json;
                    created_at: string;
                };
                Insert: {
                    id?: string;
                    task_id: string;
                    user_id: string;
                    completed_at: string;
                    metadata?: Json;
                    created_at?: string;
                };
                Update: {
                    id?: string;
                    task_id?: string;
                    user_id?: string;
                    completed_at?: string;
                    metadata?: Json;
                    created_at?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: "completion_logs_task_id_fkey";
                        columns: ["task_id"];
                        referencedRelation: "tasks";
                        referencedColumns: ["id"];
                    },
                    {
                        foreignKeyName: "completion_logs_user_id_fkey";
                        columns: ["user_id"];
                        referencedRelation: "profiles";
                        referencedColumns: ["id"];
                    }
                ];
            };
            time_logs: {
                Row: {
                    id: string;
                    task_id: string;
                    user_id: string;
                    started_at: string;
                    stopped_at: string | null;
                    duration: number | null;
                    created_at: string;
                };
                Insert: {
                    id?: string;
                    task_id: string;
                    user_id: string;
                    started_at: string;
                    stopped_at?: string | null;
                    duration?: number | null;
                    created_at?: string;
                };
                Update: {
                    id?: string;
                    task_id?: string;
                    user_id?: string;
                    started_at?: string;
                    stopped_at?: string | null;
                    duration?: number | null;
                    created_at?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: "time_logs_task_id_fkey";
                        columns: ["task_id"];
                        referencedRelation: "tasks";
                        referencedColumns: ["id"];
                    },
                    {
                        foreignKeyName: "time_logs_user_id_fkey";
                        columns: ["user_id"];
                        referencedRelation: "profiles";
                        referencedColumns: ["id"];
                    }
                ];
            };
        };
        Views: {};
        Functions: {};
        Enums: {};
        CompositeTypes: {};
    };
}

// Convenience type aliases for common use cases
export type Tables<T extends keyof Database["public"]["Tables"]> =
    Database["public"]["Tables"][T]["Row"];

export type InsertTables<T extends keyof Database["public"]["Tables"]> =
    Database["public"]["Tables"][T]["Insert"];

export type UpdateTables<T extends keyof Database["public"]["Tables"]> =
    Database["public"]["Tables"][T]["Update"];

// Entity type shortcuts
export type Profile = Tables<"profiles">;
export type Space = Tables<"spaces">;
export type Task = Tables<"tasks">;
export type CompletionLog = Tables<"completion_logs">;
export type TimeLog = Tables<"time_logs">;

// Insert type shortcuts
export type ProfileInsert = InsertTables<"profiles">;
export type SpaceInsert = InsertTables<"spaces">;
export type TaskInsert = InsertTables<"tasks">;
export type CompletionLogInsert = InsertTables<"completion_logs">;
export type TimeLogInsert = InsertTables<"time_logs">;

// Update type shortcuts
export type ProfileUpdate = UpdateTables<"profiles">;
export type SpaceUpdate = UpdateTables<"spaces">;
export type TaskUpdate = UpdateTables<"tasks">;
export type CompletionLogUpdate = UpdateTables<"completion_logs">;
export type TimeLogUpdate = UpdateTables<"time_logs">;
