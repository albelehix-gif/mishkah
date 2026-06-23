import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { KeyRound, Mail, Save, User as UserIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  readAdminCredentials,
  saveAdminCredentials,
  DEFAULT_ADMIN,
} from "@/lib/admin-local-auth";

export const Route = createFileRoute("/admin/settings")({
  component: AdminSettings,
});

function AdminSettings() {
  const [username, setUsername] = useState(DEFAULT_ADMIN.username);
  const [recoveryEmail, setRecoveryEmail] = useState(DEFAULT_ADMIN.recoveryEmail);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const c = readAdminCredentials();
    setUsername(c.username);
    setRecoveryEmail(c.recoveryEmail);
  }, []);

  function saveLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!username.trim()) return toast.error("Username is required");
    if (password || confirm) {
      if (password.length < 4) return toast.error("Password must be at least 4 characters");
      if (password !== confirm) return toast.error("Passwords do not match");
    }
    setSaving(true);
    const current = readAdminCredentials();
    saveAdminCredentials({
      username: username.trim(),
      password: password || current.password,
      recoveryEmail: current.recoveryEmail,
    });
    setSaving(false);
    setPassword("");
    setConfirm("");
    toast.success("Admin login updated");
  }

  function saveRecovery() {
    const current = readAdminCredentials();
    saveAdminCredentials({ ...current, recoveryEmail: recoveryEmail.trim() || DEFAULT_ADMIN.recoveryEmail });
    toast.success("Recovery email saved");
  }

  return (
    <div className="p-10 max-w-3xl space-y-8 animate-fade-in">
      <div>
        <h1 className="text-3xl font-display font-bold mb-2">Settings</h1>
        <p className="text-sm text-muted-foreground">Manage the admin username, password, and recovery email.</p>
      </div>

      <form onSubmit={saveLogin} className="bg-card border border-border rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2 font-bold"><UserIcon className="size-4 text-primary" /> Admin login</div>
        <div>
          <Label>Username</Label>
          <Input value={username} onChange={(e) => setUsername(e.target.value)} className="mt-1.5" />
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <Label>New password</Label>
            <Input type="password" placeholder="Leave blank to keep current" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1.5" />
          </div>
          <div>
            <Label>Confirm new password</Label>
            <Input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className="mt-1.5" />
          </div>
        </div>
        <Button type="submit" disabled={saving} className="rounded-xl font-bold">
          <Save className="size-4" /> {saving ? "Saving…" : "Save login"}
        </Button>
      </form>

      <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2 font-bold"><Mail className="size-4 text-primary" /> Recovery email</div>
        <div>
          <Label>Admin email</Label>
          <Input type="email" value={recoveryEmail} onChange={(e) => setRecoveryEmail(e.target.value)} className="mt-1.5" />
          <p className="text-xs text-muted-foreground mt-1.5">Used for password recovery and store-side notifications.</p>
        </div>
        <Button type="button" variant="outline" onClick={saveRecovery} className="rounded-xl font-bold">
          <KeyRound className="size-4" /> Save email
        </Button>
      </div>
    </div>
  );
}