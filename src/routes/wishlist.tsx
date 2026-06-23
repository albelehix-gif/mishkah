import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Heart, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useCart } from "@/lib/cart-context";
import { money } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const WISHLIST_KEY = "miishkaah_wishlist_v1";
const readWishlist = () => JSON.parse(window.localStorage.getItem(WISHLIST_KEY) ?? "[]") as string[];
const writeWishlist = (ids: string[]) => window.localStorage.setItem(WISHLIST_KEY, JSON.stringify(ids));

export const Route = createFileRoute("/wishlist")({
  head: () => ({ meta: [{ title: "Wishlist — miishkaah" }] }),
  component: WishlistPage,
});

function WishlistPage() {
  const { add } = useCart();
  const qc = useQueryClient();

  const { data: items } = useQuery({
    queryKey: ["wishlist"],
    queryFn: async () => {
      const ids = readWishlist();
      if (ids.length === 0) return [];
      const { data, error } = await supabase.from("products").select("*").in("id", ids);
      if (error) throw error;
      return data;
    },
  });

  const removeMut = useMutation({
    mutationFn: async (productId: string) => {
      writeWishlist(readWishlist().filter((id) => id !== productId));
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["wishlist"] });
      qc.invalidateQueries({ queryKey: ["wishlist-ids"] });
    },
  });

  return (
    <main className="max-w-6xl mx-auto px-6 py-10">
      <h1 className="text-4xl font-display font-bold mb-10">Wishlist</h1>

      {items?.length === 0 ? (
        <p className="text-muted-foreground">Nothing saved yet.</p>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {items?.map((p) => {
            if (!p) return null;
            const price = Number(p.price);
            return (
              <div key={p.id} className="group">
                <Link
                  to="/product/$slug"
                  params={{ slug: p.slug }}
                  className="relative block aspect-square mb-3 rounded-xl overflow-hidden bg-card border border-border"
                >
                  {p.image_url && (
                    <img src={p.image_url} alt={p.title} className="size-full object-cover" />
                  )}
                </Link>
                <h3 className="font-medium text-sm">{p.title}</h3>
                <p className="font-bold mt-1">{money(price)}</p>
                <div className="flex gap-2 mt-3">
                  <Button
                    size="sm"
                    className="flex-1 rounded-lg"
                    disabled={p.stock === 0}
                    onClick={() => {
                      add({ id: p.id, slug: p.slug, title: p.title, price, image_url: p.image_url, stock: p.stock });
                      toast.success(`Added ${p.title}`);
                    }}
                  >
                    {p.stock === 0 ? "Out" : "Add to cart"}
                  </Button>
                  <Button size="icon" variant="outline" className="rounded-lg" onClick={() => removeMut.mutate(p.id)}>
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
