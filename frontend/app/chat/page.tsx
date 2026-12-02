"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bot, Send, Sparkles, User as UserIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { apiFetch } from "@/lib/api";
import type { CalendarEvent, Note, Task } from "@/types/workspace";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

const QUICK_PROMPTS = [
  "Summarize my open tasks",
  "What upcoming events do I have?",
  "Show my recent notes",
  "Give me today's overview",
];

function buildAssistantReply(
  prompt: string,
  data: { tasks: Task[]; notes: Note[]; events: CalendarEvent[]; nowMs: number | null }
): string {
  const q = prompt.trim().toLowerCase();
  const openTasks = data.tasks.filter((t) => t.status !== "done");
  const upcomingEvents =
    data.nowMs === null
      ? []
      : [...data.events]
          .filter((ev) => new Date(ev.starts_at).getTime() >= data.nowMs!)
          .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());
  const recentNotes = [...data.notes].sort(
    (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
  );

  if (q.includes("task") || q.includes("todo") || q.includes("pending")) {
    if (openTasks.length === 0) {
      return "You have no open tasks right now. Visit the Tasks page to add one.";
    }
    const list = openTasks
      .slice(0, 5)
      .map((t) => `- ${t.title} [${t.priority}${t.due_date ? `, due ${t.due_date}` : ""}]`)
      .join("\n");
    return `You have ${openTasks.length} open task(s):\n${list}`;
  }

  if (q.includes("event") || q.includes("calendar") || q.includes("schedule")) {
    if (upcomingEvents.length === 0) {
      return "You have no upcoming events scheduled. Add one on the Calendar page.";
    }
    const list = upcomingEvents
      .slice(0, 5)
      .map(
        (ev) =>
          `- ${ev.title} (${new Date(ev.starts_at).toLocaleString()}${
            ev.location ? ` @ ${ev.location}` : ""
          })`
      )
      .join("\n");
    return `Here are your next ${Math.min(upcomingEvents.length, 5)} upcoming event(s):\n${list}`;
  }

  if (q.includes("note")) {
    if (recentNotes.length === 0) {
      return "You haven't saved any notes yet. Head to the Notes page to create one.";
    }
    const list = recentNotes
      .slice(0, 5)
      .map((n) => `- ${n.title}${n.tags.length ? ` (${n.tags.map((t) => `#${t}`).join(", ")})` : ""}`)
      .join("\n");
    return `Here are your most recent notes (${recentNotes.length} total):\n${list}`;
  }

  const matchingNotes = recentNotes.filter(
    (n) =>
      n.title.toLowerCase().includes(q) ||
      n.content.toLowerCase().includes(q) ||
      n.tags.some((t) => t.toLowerCase().includes(q))
  );
  const matchingTasks = openTasks.filter((t) => t.title.toLowerCase().includes(q));

  if (!q.includes("overview") && !q.includes("summary") && (matchingNotes.length > 0 || matchingTasks.length > 0)) {
    const parts: string[] = [];
    if (matchingTasks.length > 0) {
      parts.push(`Matching tasks:\n${matchingTasks.slice(0, 3).map((t) => `- ${t.title}`).join("\n")}`);
    }
    if (matchingNotes.length > 0) {
      parts.push(`Matching notes:\n${matchingNotes.slice(0, 3).map((n) => `- ${n.title}`).join("\n")}`);
    }
    return parts.join("\n\n");
  }

  return [
    `Workspace overview (Day 1 local preview):`,
    `- Open tasks: ${openTasks.length}`,
    `- Upcoming events: ${upcomingEvents.length}`,
    `- Saved notes: ${recentNotes.length}`,
    `Ask about "tasks", "events", or "notes", or connect the Day 2 RAG backend for full AI answers.`,
  ].join("\n");
}

export default function ChatPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [syncStatus, setSyncStatus] = useState<"loading" | "synced" | "offline">("loading");
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Hi! I'm your Expert Assistant workspace chat. Ask me about your tasks, notes, or upcoming events (Day 2 will connect full RAG + LLM responses).",
    },
  ]);

  useEffect(() => {
    let cancelled = false;

    Promise.allSettled([
      apiFetch<Task[]>("/api/tasks"),
      apiFetch<Note[]>("/api/notes"),
      apiFetch<CalendarEvent[]>("/api/events"),
    ]).then(([tRes, nRes, eRes]) => {
      if (cancelled) return;
      let okCount = 0;
      if (tRes.status === "fulfilled") {
        setTasks(tRes.value);
        okCount += 1;
      }
      if (nRes.status === "fulfilled") {
        setNotes(nRes.value);
        okCount += 1;
      }
      if (eRes.status === "fulfilled") {
        setEvents(eRes.value);
        okCount += 1;
      }
      setNowMs(Date.now());
      setSyncStatus(okCount > 0 ? "synced" : "offline");
    });

    return () => {
      cancelled = true;
    };
  }, []);

  function submitPrompt(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;

    const replyText = buildAssistantReply(trimmed, { tasks, notes, events, nowMs });
    setMessages((prev) => [
      ...prev,
      {
        id: `user-${prev.length + 1}`,
        role: "user",
        content: trimmed,
      },
      {
        id: `assistant-${prev.length + 2}`,
        role: "assistant",
        content: replyText,
      },
    ]);
    setInput("");
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    submitPrompt(input);
  }

  const openTaskCount = tasks.filter((t) => t.status !== "done").length;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-blue-600" />
            AI Assistant
          </h1>
          <p className="text-sm text-slate-600">
            Chat with your workspace tasks, notes, and calendar context.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">
            {syncStatus === "loading"
              ? "Syncing workspace..."
              : syncStatus === "synced"
                ? "Workspace synced"
                : "Offline / Guest preview"}
          </Badge>
          <Link href="/tasks" className="text-xs font-medium text-blue-600 hover:underline">
            {openTaskCount} open tasks
          </Link>
          <Link href="/notes" className="text-xs font-medium text-blue-600 hover:underline">
            {notes.length} notes
          </Link>
          <Link href="/events" className="text-xs font-medium text-blue-600 hover:underline">
            {events.length} events
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((prompt) => (
          <Button
            key={prompt}
            type="button"
            variant="outline"
            size="sm"
            onClick={() => submitPrompt(prompt)}
          >
            {prompt}
          </Button>
        ))}
      </div>

      <Card>
        <CardHeader className="border-b pb-3">
          <CardTitle className="text-base">Conversation</CardTitle>
        </CardHeader>
        <CardContent className="p-4 space-y-4">
          <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-3 ${isUser ? "justify-end" : "justify-start"}`}
                >
                  {!isUser && (
                    <div className="h-8 w-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                      <Bot className="h-4 w-4" />
                    </div>
                  )}
                  <div
                    className={`rounded-xl px-4 py-2.5 text-sm whitespace-pre-wrap max-w-[80%] ${
                      isUser
                        ? "bg-blue-600 text-white"
                        : "bg-slate-100 text-slate-800"
                    }`}
                  >
                    {msg.content}
                  </div>
                  {isUser && (
                    <div className="h-8 w-8 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center shrink-0">
                      <UserIcon className="h-4 w-4" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <form onSubmit={handleSubmit} className="flex gap-2 pt-2 border-t">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about your tasks, notes, or upcoming events..."
              aria-label="Chat message"
            />
            <Button type="submit" disabled={!input.trim()}>
              <Send className="h-4 w-4 mr-1" />
              Send
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
