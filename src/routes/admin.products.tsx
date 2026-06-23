import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useRef } from "react";
import { Plus, Pencil, Trash2, Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { money } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/products")({
  component: AdminProducts,
});

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

interface ProductRow {
  id: string;
  title: string;
  title_ar: string | null;
  slug: string;
  description: string | null;
  description_ar: string | null;
  price: number | string;
  stock: number;
  image_url: string | null;
  category_id: string | null;
  featured: boolean;
  product_images?: { image_url: string; sort_order: number }[];
}

const empty: Omit<ProductRow, "id"> = {
  title: "", title_ar: "", slug: "", description: "", description_ar: "",
  price: 0, stock: 0, image_url: "", category_id: null, featured: false,
};

function AdminProducts() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ProductRow | null>(null);
  const [form, setForm] = useState<Omit<ProductRow, "id">>(empty);
  const [images, setImages] = useState<string[]>([]);
  const fileInput = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const { data: products } = useQuery({
    queryKey: ["admin-products"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("*, product_images(image_url, sort_order)").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => (await supabase.from("categories").select("*").order("name")).data ?? [],
  });

  const save = useMutation({
    mutationFn: async () => {
      const payload = {
        title: form.title,
        title_ar: form.title_ar || null,
        slug: form.slug,
        description: form.description || null,
        description_ar: form.description_ar || null,
        price: Number(form.price),
        stock: Number(form.stock),
        image_url: images[0] || form.image_url || null,
        category_id: form.category_id,
        featured: form.featured,
      };
      let productId = editing?.id;
      if (editing) {
        const { error } = await supabase.from("products").update(payload).eq("id", editing.id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from("products").insert(payload).select("id").single();
        if (error) throw error;
        productId = data.id;
      }
      if (productId) {
        await supabase.from("product_images").delete().eq("product_id", productId);
        const rows = images.map((image_url, sort_order) => ({ product_id: productId, image_url, sort_order }));
        if (rows.length) {
          const { error } = await supabase.from("product_images").insert(rows);
          if (error) throw error;
        }
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      qc.invalidateQueries({ queryKey: ["products"] });
      toast.success(editing ? "Product updated" : "Product created");
      setOpen(false);
      setEditing(null);
      setForm(empty);
      setImages([]);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("products").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      toast.success("Product deleted");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  async function onPickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    if (files.some((file) => file.size > 2 * 1024 * 1024)) {
      toast.error("Each image must be 2MB or smaller");
      return;
    }
    setUploading(true);
    try {
      const urls = await Promise.all(files.map(fileToDataUrl));
      setImages((current) => [...current, ...urls]);
      setForm((f) => ({ ...f, image_url: f.image_url || urls[0] || "" }));
      toast.success(files.length === 1 ? "Image attached" : "Images attached");
    } finally {
      setUploading(false);
    }
  }

  function openNew() {
    setEditing(null);
    setForm(empty);
    setImages([]);
    setOpen(true);
  }

  function openEdit(p: ProductRow) {
    setEditing(p);
    setForm({
      title: p.title, title_ar: p.title_ar ?? "", slug: p.slug,
      description: p.description ?? "", description_ar: p.description_ar ?? "",
      price: Number(p.price), stock: p.stock, image_url: p.image_url ?? "",
      category_id: p.category_id, featured: p.featured,
    });
    setImages(
      (p.product_images ?? [])
        .slice()
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((img) => img.image_url)
        .concat(p.image_url ? [p.image_url] : [])
        .filter((url, index, arr) => !!url && arr.indexOf(url) === index),
    );
    setOpen(true);
  }

  return (
    <div className="p-10">
      <div className="flex justify-between items-center mb-10">
        <div>
          <h1 className="text-3xl font-display font-bold mb-2">Products</h1>
          <p className="text-sm text-muted-foreground">{products?.length ?? 0} items in catalog</p>
        </div>
        <Button onClick={openNew} className="rounded-xl">
          <Plus className="size-4" /> New product
        </Button>
      </div>

      <div className="bg-card border border-border rounded-2xl overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-white/5 text-muted-foreground font-bold uppercase text-[10px] tracking-widest">
            <tr>
              <th className="px-6 py-4">Product</th>
              <th className="px-6 py-4">Price</th>
              <th className="px-6 py-4">Stock</th>
              <th className="px-6 py-4">Featured</th>
              <th className="px-6 py-4"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {products?.map((p) => {
              const out = p.stock === 0;
              const low = p.stock > 0 && p.stock < 10;
              return (
                <tr key={p.id} className="hover:bg-white/5">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      {p.image_url && <img src={p.image_url} alt="" className="size-10 rounded object-cover" />}
                      <div>
                        <div className="font-medium">{p.title}</div>
                        <div className="text-xs text-muted-foreground font-mono">{p.slug}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 font-bold">{money(Number(p.price))}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <span className="font-mono">{p.stock}</span>
                      {out && <span className="px-2 py-0.5 rounded-full bg-destructive/20 text-destructive text-[9px] font-bold uppercase">Out</span>}
                      {low && <span className="px-2 py-0.5 rounded-full bg-warning/20 text-warning text-[9px] font-bold uppercase">Low</span>}
                    </div>
                  </td>
                  <td className="px-6 py-4">{p.featured ? "Yes" : "—"}</td>
                  <td className="px-6 py-4 text-right">
                    <div className="inline-flex gap-1">
                      <Button size="icon" variant="ghost" onClick={() => openEdit(p as ProductRow)}>
                        <Pencil className="size-4" />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => del.mutate(p.id)}>
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit product" : "New product"}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Title (EN)</Label>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div>
              <Label>Title (AR)</Label>
              <Input value={form.title_ar ?? ""} onChange={(e) => setForm({ ...form, title_ar: e.target.value })} dir="rtl" />
            </div>
            <div className="col-span-2">
              <Label>Slug</Label>
              <Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="e.g. crystal-cascade" />
            </div>
            <div className="col-span-2">
              <Label>Description (EN)</Label>
              <Textarea value={form.description ?? ""} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="col-span-2">
              <Label>Description (AR)</Label>
              <Textarea value={form.description_ar ?? ""} onChange={(e) => setForm({ ...form, description_ar: e.target.value })} dir="rtl" />
            </div>
            <div>
              <Label>Price</Label>
              <Input type="number" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} />
            </div>
            <div>
              <Label>Stock</Label>
              <Input type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })} />
            </div>
            <div className="col-span-2">
              <Label>Image</Label>
              <div className="flex items-center gap-3 mt-2">
                <input ref={fileInput} type="file" accept="image/*" multiple hidden onChange={onPickFile} />
                <Button type="button" variant="outline" size="sm" onClick={() => fileInput.current?.click()} disabled={uploading}>
                  <Upload className="size-4" /> {uploading ? "Loading..." : "Upload from device"}
                </Button>
                {images.slice(0, 4).map((src) => <img key={src} src={src} alt="" className="size-12 rounded object-cover border border-border" />)}
              </div>
              <Input
                className="mt-2"
                placeholder="...or paste image URL"
                value={form.image_url?.startsWith("data:") ? "" : (form.image_url ?? "")}
                onChange={(e) => { setForm({ ...form, image_url: e.target.value }); setImages(e.target.value ? [e.target.value] : []); }}
              />
              {images.length > 0 && (
                <Button type="button" variant="ghost" size="sm" className="mt-2" onClick={() => setImages([])}>
                  Clear images
                </Button>
              )}
            </div>
            <div>
              <Label>Category</Label>
              <Select value={form.category_id ?? "none"} onValueChange={(v) => setForm({ ...form, category_id: v === "none" ? null : v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {categories?.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-3 pt-6">
              <Switch checked={form.featured} onCheckedChange={(v) => setForm({ ...form, featured: v })} />
              <Label>Featured</Label>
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
