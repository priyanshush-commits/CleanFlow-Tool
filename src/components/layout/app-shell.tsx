import type { ReactNode } from "react";
import { Sidebar } from "./sidebar";
import { Navbar } from "./navbar";
import { Toaster } from "@/components/ui/sonner";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex bg-background text-foreground relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-mesh opacity-70" />
      <div className="pointer-events-none absolute -top-40 -left-40 w-[520px] h-[520px] rounded-full bg-primary/25 blur-[120px] animate-blob -z-10" />
      <div className="pointer-events-none absolute top-1/3 -right-40 w-[520px] h-[520px] rounded-full bg-accent/25 blur-[120px] animate-blob -z-10" />

      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar />
        <main className="flex-1 min-w-0">{children}</main>
      </div>
      <Toaster position="top-right" richColors />
    </div>
  );
}
