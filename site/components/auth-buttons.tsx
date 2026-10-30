"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { LogOut, LogIn } from "lucide-react";
import { toast } from "sonner";

interface UserData {
  id: string;
  email: string;
}

export function AuthButtons() {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => {
        if (res.ok) return res.json();
        return { user: null };
      })
      .then((data) => {
        setUser(data.user);
      })
      .catch(() => {
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, [pathname]);

  async function handleLogout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setUser(null);
      toast.success("Вы вышли из аккаунта");
      router.push("/login");
      router.refresh();
    } catch {
      toast.error("Ошибка при выходе");
    }
  }

  if (loading) return null;

  if (user) {
    if (user.email.endsWith("@local")) {
      return (
        <span className="rounded-full bg-muted px-3 py-1.5 t-caption text-muted-foreground">
          Локально
        </span>
      );
    }
    return (
      <div className="flex items-center gap-2">
        <span className="t-caption text-muted-foreground hidden sm:inline truncate max-w-[120px]">
          {user.email}
        </span>
        <button
          onClick={handleLogout}
          className="inline-flex items-center justify-center p-2 rounded-md hover:bg-accent hover:text-accent-foreground transition-colors"
          title="Выйти"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1">
      <Link
        href="/login"
        className="inline-flex items-center justify-center gap-1 px-2 py-1.5 t-caption font-medium rounded-md hover:bg-accent hover:text-accent-foreground transition-colors"
      >
        <LogIn className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Войти</span>
      </Link>
    </div>
  );
}
