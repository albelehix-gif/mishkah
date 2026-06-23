import { createFileRoute, Outlet, Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { LayoutDashboard, Package, FolderTree, ShoppingBag, ArrowLeft, LogOut, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  readAdminCredentials,
  isAdminSignedIn,
  setAdminSignedIn,
} from "@/lib/admin-local-auth";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Admin — Mishkaah" }] }),
  component: AdminLayout,
});

const links = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { to: "/admin/orders", label: "Orders", icon: ShoppingBag, exact: false },
  { to: "/admin/products", label: "Products", icon: Package, exact: false },
  { to: "/admin/categories", label: "Categories", icon: FolderTree, exact: false },
  { to: "/admin/settings", label: "Settings", icon: Settings, exact: false },
] as const;

function AdminLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [signedIn, setSignedIn] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setSignedIn(isAdminSignedIn());
    setHydrated(true);
  }, []);

  if (!hydrated) {
    return <div className="min-h-screen grid place-items-center text-muted-foreground">Loading…</div>;
  }

  if (!signedIn) {
    return <AdminSignIn onSuccess={() => setSignedIn(true)} />;
  }

  return (
    <div className="min-h-screen bg-background flex">
      <aside className="w-60 shrink-0 border-r border-border bg-sidebar flex flex-col">
        <div className="p-6 border-b border-border">
          <Link to="/" className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-3" /> Back to store
          </Link>
          <h2 className="font-display text-lg font-bold mt-3 uppercase tracking-tight">Mishkaah / Admin</h2>
        </div>
        <nav className="p-3 flex-1">
          {links.map((l) => {
            const active = l.exact ? pathname === l.to : pathname.startsWith(l.to);
            return (
              <Link
                key={l.to}
                to={l.to}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm mb-1 transition-colors ${
                  active ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-card hover:text-foreground"
                }`}
              >
                <l.icon className="size-4" />
                {l.label}
              </Link>
            );
          })}
          <button
            onClick={() => {
              setAdminSignedIn(false);
              setSignedIn(false);
            }}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm mt-4 w-full text-start text-muted-foreground hover:bg-card hover:text-foreground"
          >
            <LogOut className="size-4" /> Sign out
          </button>
        </nav>
      </aside>
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}

function AdminSignIn({ onSuccess }: { onSuccess: () => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const creds = readAdminCredentials();
    if (username.trim() === creds.username && password === creds.password) {
      setAdminSignedIn(true);
      toast.success("Welcome back, admin");
      onSuccess();
    } else {
      toast.error("Invalid username or password");
    }
  }

  return (
    <main className="min-h-screen grid place-items-center px-6 bg-background">
      <form onSubmit={submit} className="w-full max-w-sm bg-card border border-border rounded-2xl p-7 space-y-5 animate-fade-in">
        <div>
          <h1 className="font-display text-3xl font-bold">Admin login</h1>
          <p className="text-sm text-muted-foreground mt-1">Enter the admin username and password.</p>
        </div>
        <div>
          <Label>Username</Label>
          <Input required autoFocus value={username} onChange={(e) => setUsername(e.target.value)} className="mt-1.5" />
        </div>
        <div>
          <Label>Password</Label>
          <Input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1.5" />
        </div>
        <Button type="submit" className="w-full rounded-xl font-bold">Enter admin</Button>
      </form>
    </main>
  );
}