import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useCart } from "@/lib/cart-context";
import { supabase } from "@/integrations/supabase/client";
import { money } from "@/lib/format";
import { LottiePlayer } from "@/components/lottie-player";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export const Route = createFileRoute("/checkout")({
  head: () => ({ meta: [{ title: "Checkout — miishkaah" }] }),
  component: CheckoutPage,
});

function CheckoutPage() {
  const { items, total, clear } = useCart();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    postal_code: "",
    country: "",
  });

  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const shipping = total >= 100 ? 0 : 15;
  const grand = total + shipping;

  if (items.length === 0) {
    return (
      <main className="max-w-2xl mx-auto px-6 py-20 text-center">
        <h1 className="text-3xl font-display font-bold mb-3">Cart is empty</h1>
        <Button asChild className="rounded-xl mt-4">
          <Link to="/shop">Continue shopping</Link>
        </Button>
      </main>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const overStock = items.find((item) => typeof item.stock === "number" && item.quantity > item.stock);
    if (overStock) {
      toast.error(`Only ${overStock.stock} available for ${overStock.title}`);
      return;
    }
    const { data: stockRows, error: stockError } = await supabase
      .from("products")
      .select("id, title, stock")
      .in("id", items.map((item) => item.id));
    if (stockError) return toast.error(stockError.message);
    const validIds = new Set((stockRows ?? []).map((p: { id: string }) => p.id));
    const stale = items.find((item) => {
      const row = stockRows?.find((p: { id: string; stock: number }) => p.id === item.id);
      return !row || item.quantity > row.stock;
    });
    if (stale) {
      const row = stockRows?.find((p: { id: string; stock: number }) => p.id === stale.id);
      toast.error(row ? `Only ${row.stock} available for ${stale.title}` : `${stale.title} is unavailable`);
      return;
    }
    const orderId = crypto.randomUUID();
    const orderCode = `MSH-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    setSubmitting(true);
    try {
      const { error } = await supabase.from("orders").insert({
        id: orderId,
        order_code: orderCode,
        user_id: null,
        status: "pending",
        total: grand,
        ...form,
      });
      if (error) throw error;

      const { error: itemsErr } = await supabase.from("order_items").insert(
        items.map((i) => ({
          order_id: orderId,
          product_id: validIds.has(i.id) ? i.id : null,
          title: i.title,
          unit_price: i.price,
          quantity: i.quantity,
          image_url: i.image_url,
        })),
      );
      if (itemsErr) {
        // Stock trigger rejected — roll the empty order back so we don't leave an orphan.
        await supabase.from("orders").delete().eq("id", orderId);
        const msg = /insufficient stock/i.test(itemsErr.message)
          ? itemsErr.message.replace(/.*Insufficient/i, "Insufficient")
          : itemsErr.message;
        throw new Error(msg);
      }

      toast.success("Order placed! Thank you.");
      clear();
      setCelebrating(true);
      window.setTimeout(() => {
        navigate({ to: "/track", search: { id: orderCode } });
      }, 4000);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="max-w-6xl mx-auto px-6 py-10">
      {celebrating && (
        <div className="fixed inset-0 z-[100] bg-background/90 backdrop-blur grid place-items-center animate-fade-in">
          <div className="text-center">
            <LottiePlayer
              src="https://lottie.host/296677ce-693a-4bed-9143-bde7eaf6d798/tuZWInBVwW.lottie"
              className="w-[320px] h-[320px] max-w-[80vw] mx-auto"
            />
            <p className="font-display text-2xl font-bold">Order placed</p>
          </div>
        </div>
      )}
      <h1 className="text-4xl font-display font-bold mb-10">Checkout</h1>

      <form onSubmit={handleSubmit} className="grid lg:grid-cols-[1fr_360px] gap-10">
        <div className="bg-card border border-border rounded-2xl p-8 space-y-6">
          <h2 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
            Shipping Details
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Full name"><Input required value={form.full_name} onChange={(e) => set("full_name", e.target.value)} /></Field>
            <Field label="Email"><Input required type="email" value={form.email} onChange={(e) => set("email", e.target.value)} /></Field>
            <Field label="Phone"><Input value={form.phone} onChange={(e) => set("phone", e.target.value)} /></Field>
            <Field label="Country"><Input required value={form.country} onChange={(e) => set("country", e.target.value)} /></Field>
            <Field label="Address" className="col-span-2"><Input required value={form.address} onChange={(e) => set("address", e.target.value)} /></Field>
            <Field label="City"><Input required value={form.city} onChange={(e) => set("city", e.target.value)} /></Field>
            <Field label="Postal code"><Input required value={form.postal_code} onChange={(e) => set("postal_code", e.target.value)} /></Field>
          </div>
        </div>

        <aside className="bg-card border border-border rounded-2xl p-6 h-fit sticky top-24">
          <h2 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-4">
            Order
          </h2>
          <div className="space-y-3 mb-4">
            {items.map((i) => (
              <div key={i.id} className="flex justify-between text-sm">
                <span className="text-muted-foreground">
                  {i.title} <span className="text-foreground">× {i.quantity}</span>
                </span>
                <span>{money(i.price * i.quantity)}</span>
              </div>
            ))}
          </div>
          <div className="space-y-2 text-sm pt-4 border-t border-border">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span>{money(total)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Shipping</span>
              <span>{shipping === 0 ? "Free" : money(shipping)}</span>
            </div>
          </div>
          <div className="flex justify-between mt-4 pt-4 border-t border-border font-display text-lg font-bold">
            <span>Total</span>
            <span>{money(grand)}</span>
          </div>
          <Button type="submit" size="lg" disabled={submitting} className="w-full rounded-xl mt-6 font-bold">
            {submitting ? "Placing order..." : "Place order"}
          </Button>
        </aside>
      </form>
    </main>
  );
}

function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <Label className="text-xs uppercase tracking-wider text-muted-foreground mb-1.5 block">{label}</Label>
      {children}
    </div>
  );
}
