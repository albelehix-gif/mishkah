import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useCart } from "@/lib/cart-context";
import { supabase } from "@/integrations/supabase/client";
import { money } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Route = createFileRoute("/cart")({
  head: () => ({ meta: [{ title: "Cart — miishkaah" }] }),
  component: CartPage,
});

function CartPage() {
  const { items, total, setQty, remove, syncStock } = useCart();

  // On mount + whenever items change, refresh stock from DB so the cart can't
  // exceed what's actually available right now.
  const productIds = items.map((i) => i.id);
  const { data: liveStock } = useQuery({
    queryKey: ["cart-stock", productIds.join(",")],
    enabled: productIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("id, stock")
        .in("id", productIds);
      if (error) throw error;
      return data ?? [];
    },
    refetchOnWindowFocus: true,
  });

  useEffect(() => {
    if (!liveStock) return;
    const adjustments = syncStock(
      liveStock.map((r: { id: string; stock: number }) => ({ id: r.id, stock: r.stock })),
    );
    adjustments.forEach((a: { id: string; title: string; stock: number }) => {
      toast.info(`Adjusted ${a.title}: only ${a.stock} available`);
    });
  }, [liveStock, syncStock]);

  if (items.length === 0) {
    return (
      <main className="max-w-3xl mx-auto px-6 py-20 text-center">
        <h1 className="text-4xl font-display font-bold mb-3">Your cart is empty</h1>
        <p className="text-muted-foreground mb-8">Start browsing the catalog.</p>
        <Button asChild size="lg" className="rounded-xl">
          <Link to="/shop">Browse products</Link>
        </Button>
      </main>
    );
  }

  return (
    <main className="max-w-6xl mx-auto px-6 py-10">
      <h1 className="text-4xl font-display font-bold mb-10">Cart</h1>

      <div className="grid lg:grid-cols-[1fr_360px] gap-10">
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex gap-4 p-4 bg-card border border-border rounded-2xl"
            >
              <div className="size-24 rounded-xl overflow-hidden bg-neutral-900 shrink-0">
                {item.image_url && (
                  <img src={item.image_url} alt={item.title} className="size-full object-cover" />
                )}
              </div>
              <div className="flex-1 flex flex-col justify-between">
                <div>
                  <Link to="/product/$slug" params={{ slug: item.slug }} className="font-medium hover:text-primary">
                    {item.title}
                  </Link>
                  <p className="text-sm text-muted-foreground">{money(item.price)} each</p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center bg-background border border-border rounded-lg">
                    <button className="size-8 grid place-items-center" onClick={() => setQty(item.id, item.quantity - 1)}>
                      <Minus className="size-3" />
                    </button>
                    <span className="w-8 text-center text-sm font-bold">{item.quantity}</span>
                    <button
                      className="size-8 grid place-items-center disabled:opacity-40"
                      onClick={() => setQty(item.id, item.quantity + 1)}
                      disabled={typeof item.stock === "number" && item.quantity >= item.stock}
                    >
                      <Plus className="size-3" />
                    </button>
                  </div>
                  {typeof item.stock === "number" && item.quantity >= item.stock && (
                    <span className="text-xs text-warning">Only {item.stock} available</span>
                  )}
                  <button
                    onClick={() => remove(item.id)}
                    className="text-muted-foreground hover:text-destructive p-2"
                    aria-label="Remove"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
              <p className="font-display font-bold text-lg">{money(item.price * item.quantity)}</p>
            </div>
          ))}
        </div>

        <aside className="bg-card border border-border rounded-2xl p-6 h-fit sticky top-24">
          <h2 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-4">
            Order Summary
          </h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span>{money(total)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Shipping</span>
              <span>{total >= 100 ? "Free" : money(15)}</span>
            </div>
          </div>
          <div className="flex justify-between mt-4 pt-4 border-t border-border font-display text-lg font-bold">
            <span>Total</span>
            <span>{money(total + (total >= 100 ? 0 : 15))}</span>
          </div>
          <Button asChild size="lg" className="w-full rounded-xl mt-6 font-bold">
            <Link to="/checkout">Checkout</Link>
          </Button>
        </aside>
      </div>
    </main>
  );
}
