
"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

// --- Types ---
export type Priority = "High" | "Medium" | "Low";
export type Status = "Active" | "Done";

export interface Subtask {
  id: number;
  title: string;
  is_complete: boolean;
}

export interface Task {
    calendar_event_id: string;
    description: string;
    due_date: string;
    id: number;
    priority: Priority;
    progress: number;
    status: Status;
    subtasks: Subtask[];
    title: string;
}

// --- Task Card Component ---
const TaskCard = ({ task }: { task: Task }) => {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState(task.title || "");
  const [description, setDescription] = useState(task.description || "");
  const [priority, setPriority] = useState<Priority>(task.priority || "Medium");
  const [status, setStatus] = useState<Status>(task.status || "Active");

  const formatLocalDatetime = (dateStr: string) => {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    const tzOffset = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - tzOffset).toISOString().slice(0, 16);
  };
  const [dueDate, setDueDate] = useState(formatLocalDatetime(task.due_date));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [subtasks, setSubtasks] = useState<Subtask[]>(task.subtasks || []);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState("");
  const [isAddingSubtask, setIsAddingSubtask] = useState(false);
  const [showChecklistInput, setShowChecklistInput] = useState(false);

  useEffect(() => {
    setSubtasks(task.subtasks || []);
  }, [task.subtasks]);

  const priorityColors = {
    High: "bg-destructive text-destructive-foreground border-2 border-border shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]",
    Medium: "bg-accent text-accent-foreground border-2 border-border shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]",
    Low: "bg-secondary text-secondary-foreground border-2 border-border shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]",
  };

  const handleStatusToggle = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const newStatus = task.status === "Active" ? "Done" : "Active";
    
    try {
      const res = await fetch(`http://localhost:5000/api/tasks/${task.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status: newStatus,
        }),
      });

      if (res.ok) {
        router.refresh();
      }
    } catch (error) {
      console.error("Error updating task status", error);
    }
  };

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    
    try {
      const res = await fetch(`http://localhost:5000/api/tasks/${task.id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        router.refresh();
      }
    } catch (error) {
      console.error("Error deleting task", error);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError("");

    try {
      const isoDate = new Date(dueDate).toISOString();
      const res = await fetch(`http://localhost:5000/api/tasks/${task.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title,
          description,
          priority,
          status,
          due_date: isoDate,
        }),
      });

      if (res.ok) {
        setIsOpen(false);
        router.refresh();
      } else {
        const errorData = await res.json();
        setError(errorData.message || "Failed to update task");
      }
    } catch (error) {
      console.error("Error updating task", error);
      setError("A network error occurred. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddSubtask = async () => {
    if (!newSubtaskTitle.trim()) return;
    setIsAddingSubtask(true);
    setError("");

    try {
      const res = await fetch(`http://localhost:5000/api/tasks/${task.id}/subtasks`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: newSubtaskTitle,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setSubtasks([
          ...subtasks,
          { id: data.subtask_id, title: newSubtaskTitle, is_complete: false },
        ]);
        setNewSubtaskTitle("");
        router.refresh(); // Fetch new data (e.g., refreshed progress)
      } else {
        const errorData = await res.json();
        setError(errorData.message || "Failed to add subtask");
      }
    } catch (error) {
      console.error("Error adding subtask", error);
      setError("A network error occurred. Please try again.");
    } finally {
      setIsAddingSubtask(false);
    }
  };

  const handleToggleSubtask = async (subtaskId: number, currentStatus: boolean) => {
    const newStatus = !currentStatus;

    // Optimistic update
    setSubtasks(subtasks.map(st => 
      st.id === subtaskId ? { ...st, is_complete: newStatus } : st
    ));

    try {
      const res = await fetch(`http://localhost:5000/api/subtasks/${subtaskId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          is_complete: newStatus,
        }),
      });

      if (res.ok) {
        router.refresh(); // Refresh to update the progress bar from server
      } else {
        // Revert on failure
        setSubtasks(subtasks.map(st => 
          st.id === subtaskId ? { ...st, is_complete: currentStatus } : st
        ));
      }
    } catch (error) {
      console.error("Error toggling subtask", error);
      // Revert on failure
      setSubtasks(subtasks.map(st => 
        st.id === subtaskId ? { ...st, is_complete: currentStatus } : st
      ));
    }
  };

  return (
    <>
      <div 
        onClick={() => setIsOpen(true)}
        className="bg-background text-foreground p-5 rounded-2xl border-2 border-border shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-1 hover:-translate-x-1 hover:shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] transition-all group relative cursor-pointer"
      >
        <div className="flex justify-between items-start mb-3">
          <span className={`text-xs px-3 py-1 rounded-full font-black uppercase tracking-wider ${priorityColors[task.priority]}`}>
            {task.priority}
          </span>
          <span suppressHydrationWarning className="text-sm font-bold bg-muted/50 border-2 border-border px-2 py-0.5 rounded-lg">{new Date(task.due_date).toLocaleDateString()}</span>
        </div>

        <h3 className="text-xl font-black mb-4">{task.title}</h3>
        
        <div>
          <div className="flex justify-between text-sm font-bold mb-1.5">
              <span className="uppercase">Progress</span>
              <span className="text-primary">{task.progress}%</span>
          </div>
          <div className="w-full bg-card border-2 border-border rounded-full h-3.5 overflow-hidden">
              <div className="bg-primary h-full border-r-2 border-border" style={{ width: `${task.progress}%` }}></div>
          </div>
        </div>
        
        <div className="mt-4 flex justify-between items-center">
          <button
            type="button"
            onClick={handleDelete}
            className="px-3 py-1.5 rounded-lg border-2 border-border bg-card text-destructive shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:bg-destructive hover:text-destructive-foreground hover:translate-y-0.5 hover:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] active:translate-y-1 active:translate-x-1 active:shadow-none transition-all text-xs font-black uppercase"
          >
            Delete
          </button>
          <button
            type="button"
            onClick={handleStatusToggle}
            className="px-3 py-1.5 rounded-lg border-2 border-border bg-primary text-primary-foreground shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:translate-y-0.5 hover:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] active:translate-y-1 active:translate-x-1 active:shadow-none transition-all text-xs font-black uppercase"
          >
            {task.status === "Active" ? "Mark As Done" : "Mark As Undone"}
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" 
             onClick={(e) => { if (e.target === e.currentTarget) setIsOpen(false); }}>
          <div className="bg-card p-8 rounded-3xl border-2 border-border shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] w-full max-w-md max-h-[90vh] overflow-y-auto">
            <h2 className="text-3xl font-black mb-6 uppercase tracking-tight">Edit Task</h2>
            
            {error && <div className="mb-4 text-destructive text-sm font-medium">{error}</div>}
            
            <form onSubmit={handleUpdate} className="flex flex-col gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full p-3 rounded-xl border-2 border-border bg-background focus:outline-none focus:ring-4 focus:ring-ring/50 font-medium transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-3 rounded-xl border-2 border-border bg-background focus:outline-none focus:ring-4 focus:ring-ring/50 font-medium transition-all"
                  rows={3}
                />
              </div>
              
              {/* Checklist Section */}
              <div>
                <label className="block text-sm font-medium mb-2">Checklist</label>
                
                {subtasks.length > 0 && (
                  <div className="flex flex-col gap-2 mb-4 bg-muted/50 p-4 rounded-2xl border-2 border-border">
                    {subtasks.map((st) => (
                      <div key={st.id} className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={!!st.is_complete}
                          onChange={() => handleToggleSubtask(st.id, !!st.is_complete)}
                          className="w-5 h-5 rounded border-2 border-border text-primary focus:ring-ring/50"
                        />
                        <span className={`text-sm ${st.is_complete ? 'line-through text-muted-foreground' : ''}`}>
                          {st.title}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                
                {(showChecklistInput || subtasks.length > 0) ? (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newSubtaskTitle}
                      onChange={(e) => setNewSubtaskTitle(e.target.value)}
                      placeholder="Add an item..."
                      className="flex-1 p-3 rounded-xl border-2 border-border bg-background focus:outline-none focus:ring-4 focus:ring-ring/50 font-medium text-sm transition-all"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault(); // Prevents saving the whole task immediately 
                          handleAddSubtask();
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={handleAddSubtask}
                      disabled={!newSubtaskTitle.trim() || isAddingSubtask}
                      className="bg-secondary text-secondary-foreground border-2 border-border px-4 py-2 rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-y-0.5 hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:translate-y-1 active:translate-x-1 active:shadow-none disabled:opacity-50 transition-all font-bold text-sm"
                    >
                      Add
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowChecklistInput(true)}
                    className="w-full text-left px-4 py-3 rounded-xl border-2 border-dashed border-border bg-muted/50 hover:bg-muted text-sm font-bold transition-colors"
                  >
                    + Add Checklist
                  </button>
                )}
              </div>

              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="block text-sm font-medium mb-1">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as Status)}
                    className="w-full p-3 rounded-xl border-2 border-border bg-background focus:outline-none focus:ring-4 focus:ring-ring/50 font-medium transition-all"
                  >
                    <option value="Active">Active</option>
                    <option value="Done">Done</option>
                  </select>
                </div>
                <div className="flex-1">
                  <label className="block text-sm font-medium mb-1">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as Priority)}
                    className="w-full p-3 rounded-xl border-2 border-border bg-background focus:outline-none focus:ring-4 focus:ring-ring/50 font-medium transition-all"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Due Date</label>
                <input
                  type="datetime-local"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full p-3 rounded-xl border-2 border-border bg-background focus:outline-none focus:ring-4 focus:ring-ring/50 font-medium transition-all"
                />
              </div>
              <div className="flex justify-end gap-4 mt-6">
                <button type="button" onClick={() => setIsOpen(false)} className="bg-background text-foreground border-2 border-border px-5 py-2.5 rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-y-0.5 hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:translate-y-1 active:translate-x-1 active:shadow-none disabled:opacity-50 transition-all font-black uppercase text-sm" disabled={isSubmitting}>
                  Cancel
                </button>
                <button type="submit" className="bg-primary text-primary-foreground border-2 border-border px-5 py-2.5 rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-y-0.5 hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:translate-y-1 active:translate-x-1 active:shadow-none disabled:opacity-50 transition-all font-black uppercase text-sm" disabled={isSubmitting}>
                  {isSubmitting ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default TaskCard;
