"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, CheckCircle2, CalendarClock, FileText, Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";
import type { CalendarEvent, Note, Task } from "@/types/workspace";

export default function DashboardPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    Promise.allSettled([
      apiFetch<Task[]>("/api/tasks"),
      apiFetch<Note[]>("/api/notes"),
      apiFetch<CalendarEvent[]>("/api/events"),
    ]).then(([tRes, nRes, eRes]) => {
      if (cancelled) return;
      if (tRes.status === "fulfilled") setTasks(tRes.value);
      if (nRes.status === "fulfilled") setNotes(nRes.value);
      if (eRes.status === "fulfilled") setEvents(eRes.value);
      setNow(Date.now());
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const pendingTasks = tasks.filter((t) => t.status !== "done");
  const recentNotes = [...notes]
    .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
    .slice(0, 3);

  const upcomingEvents =
    now === null
      ? []
      : [...events]
          .filter((event) => new Date(event.starts_at).getTime() >= now)
          .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime())
          .slice(0, 3);

  return (
    <div className="space-y-6">
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border bg-white p-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Welcome to Expert Assistant</h1>
          <p className="text-sm text-slate-600 mt-1">
            Today&apos;s overview: {pendingTasks.length} open tasks · {events.length} upcoming events · {notes.length} notes
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/tasks" className={buttonVariants({ size: "sm" })}>
            <Plus className="h-4 w-4 mr-1" /> New Task
          </Link>
          <Link href="/chat" className={buttonVariants({ variant: "outline", size: "sm" })}>
            <Sparkles className="h-4 w-4 mr-1" /> Ask AI
          </Link>
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Open Tasks</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{loading ? "—" : pendingTasks.length}</div>
            <p className="text-xs text-slate-500 mt-1">Synced from FastAPI + MongoDB</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Upcoming Events</CardTitle>
            <CalendarClock className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{loading ? "—" : events.length}</div>
            <p className="text-xs text-slate-500 mt-1">Deadlines &amp; sessions</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Recent Notes</CardTitle>
            <FileText className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{loading ? "—" : notes.length}</div>
            <p className="text-xs text-slate-500 mt-1">Ready for Day 2 RAG indexing</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <FileText className="h-4 w-4 text-amber-600" />
              Recent Notes
            </CardTitle>
            <Link href="/notes" className="text-xs font-medium text-blue-600 hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-slate-500">Loading notes...</p>
            ) : recentNotes.length === 0 ? (
              <p className="text-sm text-slate-500">
                No notes yet. Create your first note to see it here.
              </p>
            ) : (
              <ul className="space-y-3">
                {recentNotes.map((note) => (
                  <li key={note.id} className="border-b pb-2 last:border-b-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {note.title}
                      </p>
                      <span className="text-xs text-slate-400 shrink-0">
                        {new Date(note.updated_at).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">
                      {note.content}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-emerald-600" />
              Upcoming Events
            </CardTitle>
            <Link href="/events" className="text-xs font-medium text-blue-600 hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-slate-500">Loading events...</p>
            ) : upcomingEvents.length === 0 ? (
              <p className="text-sm text-slate-500">
                No upcoming events scheduled.
              </p>
            ) : (
              <ul className="space-y-3">
                {upcomingEvents.map((event) => (
                  <li key={event.id} className="border-b pb-2 last:border-b-0 last:pb-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {event.title}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {new Date(event.starts_at).toLocaleString(undefined, {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                      {event.location ? ` · ${event.location}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
