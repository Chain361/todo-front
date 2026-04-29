"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";

export default function AddTaskButton({ email }: { email: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("Medium");
  const [dueDate, setDueDate] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  
  // State for the checklist
  const [subtasks, setSubtasks] = useState<string[]>([]);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState("");
  const [showChecklistInput, setShowChecklistInput] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const router = useRouter();

  const handleAddSubtask = () => {
    if (newSubtaskTitle.trim()) {
      setSubtasks([...subtasks, newSubtaskTitle.trim()]);
      setNewSubtaskTitle("");
    }
  };

  const handleRemoveSubtask = (index: number) => {
    setSubtasks(subtasks.filter((_, i) => i !== index));
  };

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setPriority("Medium");
    setDueDate("");
    setSubtasks([]);
    setNewSubtaskTitle("");
    setShowChecklistInput(false);
    setError("");
  };

  const handleGenerateSubtasks = async () => {
    if (!title.trim() && !description.trim()) return;

    setIsGenerating(true);
    setError("");
    
    try {
      const res = await fetch("http://localhost:5000/api/ai/generate-checklist", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to generate subtasks");
      }

      const data = await res.json();
      if (data.checklists && Array.isArray(data.checklists)) {
        setSubtasks((prev) => [...prev, ...data.checklists]);
      }
    } catch (error: any) {
      console.error("Error generating subtasks", error);
      setError(error.message || "Failed to generate subtasks");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError("");
    
    try {
      const isoDate = new Date(dueDate).toISOString();

      // 1. Create the main task
      const taskRes = await fetch("http://localhost:5000/api/tasks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          title,
          description,
          priority,
          due_date: isoDate,
        }),
      });

      if (!taskRes.ok) {
        const errorData = await taskRes.json();
        throw new Error(errorData.message || "Failed to create task");
      }

      const taskData = await taskRes.json();
      console.log("Task creation response:", taskData); // Debugging line
      const taskId = taskData.task_id;

      // 2. Create subtasks if any
      if (subtasks.length > 0) {
        const subtaskPromises = subtasks.map(subtaskTitle => {
          return fetch(`http://localhost:5000/api/tasks/${taskId}/subtasks`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              title: subtaskTitle
            }),
          });
        });

        const subtaskResponses = await Promise.all(subtaskPromises);
        for (const res of subtaskResponses) {
          if (!res.ok) {
            const errorData = await res.json().catch(() => ({ message: 'Failed to parse error response' }));
            throw new Error(errorData.message || `A subtask failed to be created.`);
          }
        }
      }

      setIsOpen(false);
      resetForm();
      router.refresh();

    } catch (error: any) {
      console.error("Error creating task or subtasks", error);
      setError(error.message || "A network error occurred. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="bg-primary text-primary-foreground px-5 py-2.5 rounded-xl border-2 border-border shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-y-0.5 hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:translate-y-1 active:translate-x-1 active:shadow-none transition-all font-black uppercase text-sm flex items-center gap-2"
      >
        <PlusIcon /> Add Task
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-card p-8 rounded-3xl border-2 border-border shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] w-full max-w-md max-h-[90vh] overflow-y-auto">
            <h2 className="text-3xl font-black mb-6 uppercase tracking-tight">Create New Task</h2>
            
            {error && <div className="mb-4 text-destructive text-sm font-medium">{error}</div>}
            
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {/* --- Standard task fields --- */}
              <div>
                <label className="block text-sm font-medium mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full p-3 rounded-xl border-2 border-border bg-background focus:outline-none focus:ring-4 focus:ring-ring/50 font-medium transition-all"
                  placeholder="Task title"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-3 rounded-xl border-2 border-border bg-background focus:outline-none focus:ring-4 focus:ring-ring/50 font-medium transition-all"
                  placeholder="Task description"
                  rows={3}
                />
              </div>
              
              {/* --- Checklist Section --- */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-medium">Checklist</label>
                  <button
                    type="button"
                    onClick={handleGenerateSubtasks}
                    disabled={(!title.trim() && !description.trim()) || isGenerating}
                    className="text-xs bg-secondary text-secondary-foreground px-3 py-1.5 rounded-lg border-2 border-border shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:translate-y-0.5 hover:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] active:translate-y-1 active:translate-x-1 active:shadow-none disabled:opacity-50 transition-all font-bold"
                  >
                    {isGenerating ? "Generating..." : "✨ Generate subtasks"}
                  </button>
                </div>
                
                {subtasks.length > 0 && (
                  <div className="flex flex-col gap-2 mb-4 bg-muted/50 p-4 rounded-2xl border-2 border-border">
                    {subtasks.map((st, index) => (
                      <div key={index} className="flex items-center justify-between gap-2">
                        <input
                          type="checkbox"
                          disabled
                          className="w-5 h-5 rounded border-2 border-border text-primary focus:ring-ring/50"
                        />
                        <input
                          type="text"
                          value={st}
                          onChange={(e) => {
                            const newSubtasks = [...subtasks];
                            newSubtasks[index] = e.target.value;
                            setSubtasks(newSubtasks);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                            }
                          }}
                          className="flex-1 bg-background border-2 border-border hover:border-border focus:bg-background focus:border-border focus:outline-none focus:ring-4 focus:ring-ring/50 px-3 py-2 rounded-xl text-sm font-medium transition-all"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveSubtask(index)}
                          className="text-destructive text-xs font-bold hover:underline"
                        >
                          Remove
                        </button>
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
                          e.preventDefault();
                          handleAddSubtask();
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={handleAddSubtask}
                      disabled={!newSubtaskTitle.trim()}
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

              {/* --- More task fields --- */}
              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="block text-sm font-medium mb-1">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full p-3 rounded-xl border-2 border-border bg-background focus:outline-none focus:ring-4 focus:ring-ring/50 font-medium transition-all"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>
                <div className="flex-1">
                  <label className="block text-sm font-medium mb-1">Due Date</label>
                  <input
                    type="datetime-local"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full p-3 rounded-xl border-2 border-border bg-background focus:outline-none focus:ring-4 focus:ring-ring/50 font-medium transition-all"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-4 mt-6">
                <button type="button" onClick={() => { setIsOpen(false); resetForm(); }} className="bg-background text-foreground border-2 border-border px-5 py-2.5 rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-y-0.5 hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:translate-y-1 active:translate-x-1 active:shadow-none disabled:opacity-50 transition-all font-black uppercase text-sm" disabled={isSubmitting}>
                  Cancel
                </button>
                <button type="submit" className="bg-primary text-primary-foreground border-2 border-border px-5 py-2.5 rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-y-0.5 hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:translate-y-1 active:translate-x-1 active:shadow-none disabled:opacity-50 transition-all font-black uppercase text-sm" disabled={isSubmitting}>
                  {isSubmitting ? "Creating..." : "Create Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

const PlusIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
);
