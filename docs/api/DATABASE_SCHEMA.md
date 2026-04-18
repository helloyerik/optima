# Database Schema - Optima

> **Status:** Draft
> **Database:** PostgreSQL (via Supabase)

## Tables

### 1. `profiles`
Extends the default Supabase `auth.users` table.
- **id**: `uuid` (PK, References `auth.users.id` ON DELETE CASCADE)
- **username**: `text` (Unique)
- **full_name**: `text`
- **avatar_url**: `text`
- **xp**: `integer` (Default: 0)
- **level**: `integer` (Default: 1)
- **created_at**: `timestamptz` (Default: `now()`)
- **updated_at**: `timestamptz`

### 2. `spaces`
Workspaces for organizing tasks (e.g., Work, Personal).
- **id**: `uuid` (PK, Default: `gen_random_uuid()`)
- **user_id**: `uuid` (FK -> `profiles.id`)
- **name**: `text` (Not Null)
- **icon**: `text` (Emoji or icon name)
- **color**: `text` (Hex code or Tailwind color name)
- **is_archived**: `boolean` (Default: `false`)
- **created_at**: `timestamptz` (Default: `now()`)
- **updated_at**: `timestamptz`

### 3. `tasks`
The core entity for Tasks, Habits, and Calendar Events.
- **id**: `uuid` (PK, Default: `gen_random_uuid()`)
- **user_id**: `uuid` (FK -> `profiles.id`)
- **space_id**: `uuid` (FK -> `spaces.id`, Nullable for Inbox)
- **parent_id**: `uuid` (FK -> `tasks.id`, Self-reference for habit versions or subtasks)
- **title**: `text` (Not Null)
- **description**: `text`
- **priority**: `integer` (0=None, 1=Low, 2=Medium, 3=High. Default: 0)
- **scheduled_start**: `timestamptz` (For calendar events)
- **scheduled_end**: `timestamptz` (For calendar events)
- **is_completed**: `boolean` (Default: `false`)
- **completed_at**: `timestamptz`
- **recurrence_rule**: `text` (RRULE string for Habits)
- **metadata**: `jsonb` (Stores timer start time, external links, specific habit configs)
- **deleted_at**: `timestamptz` (Soft delete)
- **created_at**: `timestamptz` (Default: `now()`)
- **updated_at**: `timestamptz`

### 4. `completion_logs`
Tracks execution history for Habits (Recurring tasks).
- **id**: `uuid` (PK, Default: `gen_random_uuid()`)
- **task_id**: `uuid` (FK -> `tasks.id` ON DELETE CASCADE)
- **user_id**: `uuid` (FK -> `profiles.id`)
- **completed_at**: `date` (Not Null. The "logical" date of completion)
- **metadata**: `jsonb` (Notes, mood, etc.)
- **created_at**: `timestamptz` (Default: `now()`)

### 5. `time_logs`
Tracks actual time spent on tasks.
- **id**: `uuid` (PK, Default: `gen_random_uuid()`)
- **task_id**: `uuid` (FK -> `tasks.id` ON DELETE CASCADE)
- **user_id**: `uuid` (FK -> `profiles.id`)
- **started_at**: `timestamptz` (Not Null)
- **stopped_at**: `timestamptz`
- **duration**: `integer` (Seconds. Generated or calculated)
- **created_at**: `timestamptz` (Default: `now()`)

## Indexes & Constraints

- **tasks**:
    - Index on `user_id`
    - Index on `space_id`
    - Index on `scheduled_start` (For calendar range queries)
    - Index on `is_completed`
    - Index on `deleted_at` (For filtering soft deletes)

- **completion_logs**:
    - Unique Constraint on `(task_id, completed_at)` for habit integrity.
    - Index on `user_id`

## Row Level Security (RLS) Policies

All tables will have RLS enabled.
- **Select**: Users can view their own data (`auth.uid() = user_id`).
- **Insert**: Users can insert rows where `user_id = auth.uid()`.
- **Update**: Users can update their own data.
- **Delete**: Users can delete their own data.

## Triggers

- **handle_updated_at**: Automatically update `updated_at` column on `tasks`, `spaces`, `profiles`.
- **on_auth_user_created**: Automatically create a `profiles` row when a new user signs up.
- **gamification_xp**: Increment `profiles.xp` on task completion (logic to be defined in function).
