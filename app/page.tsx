import React from "react";
import { getUserSession } from "@/app/lib/session";
import TaskCard, { Task } from "@/app/components/TaskCard";
import AddTaskButton from "@/app/components/AddTaskButton";

// --- Main Page Component ---
export default async function Home() {
  const user = await getUserSession();

  let tasks: Task[] = [];
  if (user?.email) {
    try {
      const res = await fetch(`http://localhost:5000/api/tasks?email=${user.email}`, { next: { tags: ['tasks'] } });
      if (res.ok) {
        tasks = await res.json();
      }
    } catch (error) {
      console.error("Failed to fetch tasks", error);
    }
  }

  if (!user) {
    return (
        <div className="min-h-screen bg-background text-foreground font-sans p-6 md:p-12 flex flex-col items-center justify-center bg-[radial-gradient(var(--muted)_1px,transparent_1px)] [background-size:20px_20px]">
            <div className="bg-card p-10 rounded-[2.5rem] border-2 border-border shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] text-center max-w-lg w-full">
                <h1 className="text-4xl font-black text-foreground mb-4 uppercase tracking-tight">Workspace</h1>
                <p className="text-foreground font-medium mb-8 text-lg">Please log in to manage your tasks.</p>
                <a href="/api/auth/signin" className="bg-primary text-primary-foreground px-8 py-3 rounded-xl border-2 border-border shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-y-1 hover:translate-x-1 hover:shadow-none transition-all font-bold text-lg inline-block">
                    Login to Continue
                </a>
            </div>
        </div>
    )
  }

  const activeTasks = tasks.filter((t) => t.status === "Active");
  const doneTasks = tasks.filter((t) => t.status !== "Active");

  return (
    <div className="min-h-screen bg-background text-foreground font-sans p-6 md:p-12 bg-[radial-gradient(var(--muted)_1px,transparent_1px)] [background-size:20px_20px]">
      {/* Header */}
      <header className="flex flex-col sm:flex-row justify-between items-center mb-10 max-w-6xl mx-auto bg-card p-6 md:p-8 rounded-3xl border-2 border-border shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">
        <div>
          <h1 className="text-3xl md:text-4xl font-black text-foreground uppercase tracking-tight">
            My Workspace
          </h1>
          <p className="text-foreground font-bold mt-2 text-sm md:text-base">จัดการงานและซิงค์กับ Google Calendar อัตโนมัติ ✨</p>
        </div>
        <div className="text-left sm:text-right mt-4 sm:mt-0 bg-muted/50 p-3 rounded-2xl border-2 border-border">
            <p className="font-semibold">{user.name}</p>
            <p className="text-sm text-muted-foreground">{user.email}</p>
        </div>
      </header>

      {/* Actions */}
      <div className="flex justify-end max-w-6xl mx-auto mb-6">
        <AddTaskButton email={user.email || ""} />
      </div>

      {/* Kanban Board Layout */}
      <main className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-6xl mx-auto">
        {/* Active Column */}
        <div className="bg-card p-6 rounded-3xl border-2 border-border shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] min-h-[500px] flex flex-col">
          <div className="flex items-center justify-between mb-6 pb-4 border-b-2 border-border">
            <h2 className="text-2xl font-black uppercase">Active</h2>
            <span className="bg-primary text-primary-foreground border-2 border-border shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] px-4 py-1 rounded-full text-sm font-bold">
              {activeTasks.length}
            </span>
          </div>
          <div className="flex flex-col gap-4">
            {activeTasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
              />
            ))}
            {activeTasks.length === 0 && (
              <div className="text-center text-foreground font-bold mt-10 bg-muted/50 p-6 rounded-2xl border-2 border-dashed border-border">ไม่มี Task ที่กำลังดำเนินการ 🚀</div>
            )}
          </div>
        </div>

        {/* Done Column */}
        <div className="bg-card p-6 rounded-3xl border-2 border-border shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] min-h-[500px] flex flex-col">
          <div className="flex items-center justify-between mb-6 pb-4 border-b-2 border-border">
            <h2 className="text-2xl font-black uppercase">Done</h2>
            <span className="bg-secondary text-secondary-foreground border-2 border-border shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] px-4 py-1 rounded-full text-sm font-bold">
              {doneTasks.length}
            </span>
          </div>
          <div className="flex flex-col gap-4">
            {doneTasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
              />
            ))}
             {doneTasks.length === 0 && (
              <div className="text-center text-foreground font-bold mt-10 bg-muted/50 p-6 rounded-2xl border-2 border-dashed border-border">ไม่มี Task ที่ทำเสร็จแล้ว 🎯</div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

// --- Icons (Lucide-like simple SVGs) ---
const PlusIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
);
const TrashIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
);
const CalendarIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
);
