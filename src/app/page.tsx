import { AppShell } from "@/components/layout/AppShell";
import { TaskList } from "@/components/tasks/TaskList";

export default function Home() {
    return (
        <AppShell>
            <TaskList />
        </AppShell>
    );
}
