"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { Scale, LogOut, FolderClock } from "lucide-react";
import { Button } from "@/components/ui/button";

export function AppHeader({ subtitle }: { subtitle?: string }) {
  const { data: session } = useSession();

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
        <Link href="/" className="flex items-center gap-2">
          <Scale size={20} className="text-slate-900" />
          <span className="font-serif text-lg font-semibold text-slate-900">Probaterra</span>
        </Link>

        <div className="flex items-center gap-4">
          {subtitle && (
            <span className="hidden text-xs font-medium uppercase tracking-wide text-slate-400 sm:inline">
              {subtitle}
            </span>
          )}

          <Link
            href="/cases"
            className="flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <FolderClock size={15} />
            My Cases
          </Link>

          {session?.user && (
            <div className="flex items-center gap-3 border-l border-slate-200 pl-4">
              <span className="hidden text-sm text-slate-500 sm:inline">
                {session.user.name}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => signOut({ callbackUrl: "/" })}
                aria-label="Log out"
              >
                <LogOut size={14} />
                Log out
              </Button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
