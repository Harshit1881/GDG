"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    LayoutDashboard,
    CheckSquare,
    FileText,
    Calendar,
    MessageSquare,
    Settings,
    Sparkles,
    Menu,
    X,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const navItems = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/tasks", label: "Tasks", icon: CheckSquare },
    { href: "/notes", label: "Notes", icon: FileText },
    { href: "/events", label: "Calendar", icon: Calendar },
    { href: "/chat", label: "AI Assistant", icon: MessageSquare },
    { href: "/settings", label: "Settings", icon: Settings },
];

function SidebarNav({
    pathname,
    onNavigate,
}: {
    pathname: string;
    onNavigate?: () => void;
}) {
    return (
        <nav className="flex flex-col gap-1">
            {navItems.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                    <Link
                        key={item.href}
                        href={item.href}
                        onClick={onNavigate}
                        className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                            active
                                ? "bg-blue-50 text-blue-700"
                                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                    >
                        <Icon className="h-4 w-4" />
                        {item.label}
                    </Link>
                );
            })}
        </nav>
    );
}

export function AppShell({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const [mobileOpen, setMobileOpen] = useState(false);

    return (
        <div className="min-h-screen flex bg-slate-50 text-slate-900">
            {mobileOpen && (
                <div className="fixed inset-0 z-50 flex md:hidden">
                    <div
                        className="fixed inset-0 bg-black/40"
                        onClick={() => setMobileOpen(false)}
                        aria-hidden="true"
                    />
                    <aside className="relative z-10 flex w-64 flex-col border-r bg-white p-4 shadow-lg">
                        <div className="flex items-center justify-between px-2 py-3 mb-4">
                            <div className="flex items-center gap-2">
                                <Sparkles className="h-5 w-5 text-blue-600" />
                                <span className="font-bold text-lg tracking-tight">
                                    Expert Assistant
                                </span>
                            </div>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                onClick={() => setMobileOpen(false)}
                                aria-label="Close navigation menu"
                            >
                                <X className="h-4 w-4" />
                            </Button>
                        </div>
                        <SidebarNav
                            pathname={pathname}
                            onNavigate={() => setMobileOpen(false)}
                        />
                    </aside>
                </div>
            )}

            <aside className="hidden md:flex w-64 flex-col border-r bg-white p-4">
                <div className="flex items-center gap-2 px-2 py-3 mb-4">
                    <Sparkles className="h-5 w-5 text-blue-600" />
                    <span className="font-bold text-lg tracking-tight">Expert Assistant</span>
                </div>
                <SidebarNav pathname={pathname} />
            </aside>

            <div className="flex-1 flex flex-col min-w-0">
                <header className="h-14 border-b bg-white px-4 md:px-8 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="md:hidden"
                            onClick={() => setMobileOpen(true)}
                            aria-label="Open navigation menu"
                        >
                            <Menu className="h-5 w-5" />
                        </Button>
                        <span className="font-semibold text-sm text-slate-600">
                            Personal Workspace · Zero to Hero
                        </span>
                    </div>
                    <Link href="/auth" className="text-sm font-medium text-blue-600 hover:underline">
                        Account
                    </Link>
                </header>
                <main className="flex-1 p-4 md:p-8 max-w-6xl w-full mx-auto">{children}</main>
            </div>
        </div>
    );
}