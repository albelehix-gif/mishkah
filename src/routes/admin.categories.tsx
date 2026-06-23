import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useRef } from "react";
import { Plus, Trash2, Upload, Pencil } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/categories")({
  component: AdminCategories,
});

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

interface CategoryRow {
  id: string;
  name: string;
  name_ar: string | null;
  slug: string;
  description: string | null;
  description_ar: string | null;
  image_url: string | null;
}

const empty: Omit<CategoryRow, "id"> = {
  name: "", name_ar: "", slug: "", description: "", description_ar: "", image_url: "",
};

function AdminCategories() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryRow | null>(null);
  const [form, setForm] = useState<Omit<CategoryRow, "id">>(empty);
  const fileInput = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const { data: cats } = useQuery({
    queryKey: ["admin-categories"],
    queryFn: async () => (await supabase.from("categories").select("*").order("name")).data ?? [],
  });

  const save = useMutation({
    mutationFn: async () => {
      const payload = {
        name: form.name,
        name_ar: form.name_ar || null,
        slug: form.slug,
        description: form.description || null,
        description_ar: form.description_ar || null,
        image_url: form.image_url || null,
      };
      if (editing) {
        const { error } = await supabase.from("categories").update(payload).eq("id", editing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("categories").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-categories"] });
      qc.invalidateQueries({ queryKey: ["categories"] });
      toast.success(editing ? "Category updated" : "Category created");
      setOpen(false);
      setEditing(null);
      setForm(empty);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("categories").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-categories"] });
      qc.invalidateQueries({ queryKey: ["categories"] });
      toast.success("Deleted");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  async function onPickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Image too large (max 2MB)");
      return;
    }
    setUploading(true);
    try {
      const url = await fileToDataUrl(file);
      setForm((f) => ({ ...f, image_url: url }));
      toast.success("Image attached");
    } finally {
      setUploading(false);
    }
  }

  function openNew() {
    setEditing(null);
    setForm(empty);
    setOpen(true);
  }

  function openEdit(c: CategoryRow) {
    setEditing(c);
    setForm({
      name: c.name, name_ar: c.name_ar ?? "", slug: c.slug,
      description: c.description ?? "", description_ar: c.description_ar ?? "",
      image_url: c.image_url ?? "",
    });
    setOpen(true);
  }

  return (
    <div className="p-10">
      <div className="flex justify-between items-center mb-10">
        <div>
          <h1 className="text-3xl font-display font-bold mb-2">Categories</h1>
          <p className="text-sm text-muted-foreground">{cats?.length ?? 0} categories</p>
        </div>
        <Button onClick={openNew} className="rounded-xl">
          <Plus className="size-4" /> New category
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {cats?.map((c) => (
          <div key={c.id} className="bg-card border border-border rounded-2xl p-4 flex items-center gap-4">
            {c.image_url
              ? <img src={c.image_url} alt="" className="size-14 rounded-lg object-cover" />
              : <div className="size-14 rounded-lg bg-muted" />
            }
            <div className="flex-1 min-w-0">
              <p className="font-bold truncate">{c.name}</p>
              <p className="text-xs text-muted-foreground font-mono truncate">/{c.slug}</p>
            </div>
            <Button size="icon" variant="ghost" onClick={() => openEdit(c as CategoryRow)}>
              <Pencil className="size-4" />
            </Button>
            <Button size="icon" variant="ghost" onClick={() => del.mutate(c.id)}>
              <Trash2 className="size-4 text-destructive" />
            </Button>
          </div>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? "Edit category" : "New category"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Name (EN)</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div>
                <Label>Name (AR)</Label>
                <Input value={form.name_ar ?? ""} onChange={(e) => setForm({ ...form, name_ar: e.target.value })} dir="rtl" />
              </div>
            </div>
            <div>
              <Label>Slug</Label>
              <Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="e.g. chandeliers" />
            </div>
            <div>
              <Label>Description (EN)</Label>
              <Textarea value={form.description ?? ""} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div>
              <Label>Description (AR)</Label>
              <Textarea value={form.description_ar ?? ""} onChange={(e) => setForm({ ...form, description_ar: e.target.value })} dir="rtl" />
            </div>
            <div>
              <Label>Image</Label>
              <div className="flex items-center gap-3 mt-2">
                <input ref={fileInput} type="file" accept="image/*" hidden onChange={onPickFile} />
                <Button type="button" variant="outline" size="sm" onClick={() => fileInput.current?.click()} disabled={uploading}>
                  <Upload className="size-4" /> {uploading ? "Loading..." : "Upload from device"}
                </Button>
                {form.image_url && <img src={form.image_url} alt="" className="size-12 rounded object-cover border border-border" />}
              </div>
              <Input
                className="mt-2"
                placeholder="...or paste image URL"
                value={form.image_url?.startsWith("data:") ? "" : (form.image_url ?? "")}
                onChange={(e) => setForm({ ...form, image_url: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => save.mutate()} disabled={save.isPending}>
              {save.isPending ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
