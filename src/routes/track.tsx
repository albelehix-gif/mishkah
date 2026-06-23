import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { Search, Package, Truck, CheckCircle2, Clock } from "lucide-react";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { money } from "@/lib/format";
import type { Database } from "@/integrations/supabase/types";

const trackSearch = z.object({ id: z.string().optional() });
type OrderStatus = Database["public"]["Enums"]["order_status"];
const flow: OrderStatus[] = ["pending", "processing", "shipped", "delivered"];

export const Route = createFileRoute("/track")({
  validateSearch: (raw) => trackSearch.parse(raw),
  head: () => ({ meta: [{ title: "Track order — miishkaah" }] }),
  component: TrackPage,
});

function TrackPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [code, setCode] = useState(search.id ?? "");
  const normalized = (search.id ?? "").trim().toUpperCase();

  const { data, isFetching } = useQuery({
    queryKey: ["order-track", normalized],
    enabled: normalized.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("order_tracking")
        .select("*")
        .eq("order_code", normalized)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const current = data?.status === "cancelled" ? -1 : flow.indexOf(data?.status ?? "pending");

  return (
    <main className="max-w-3xl mx-auto px-6 py-16 animate-fade-in">
      <h1 className="font-display text-4xl md:text-5xl font-bold mb-3">Track your order</h1>
      <p className="text-muted-foreground mb-8">Enter the order ID shown after checkout.</p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          navigate({ search: { id: code.trim().toUpperCase() } });
        }}
        className="flex gap-2 mb-10"
      >
        <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="MSH-ABC123" className="h-12 rounded-xl" />
        <Button type="submit" className="h-12 rounded-xl font-bold">
          <Search className="size-4" /> Track
        </Button>
      </form>

      {isFetching ? (
        <div className="text-muted-foreground">Loading…</div>
      ) : normalized && !data ? (
        <div className="bg-card border border-border rounded-2xl p-8 text-center text-muted-foreground">
          No order found for this ID.
        </div>
      ) : data ? (
        <section className="bg-card border border-border rounded-2xl p-8">
          <div className="flex flex-wrap justify-between gap-4 mb-8">
            <div>
              <p className="text-xs uppercase tracking-widest text-muted-foreground">Order ID</p>
              <p className="font-mono text-xl font-bold mt-1">{data.order_code}</p>
            </div>
            <div className="text-right">
              <p className="text-xs uppercase tracking-widest text-muted-foreground">Total</p>
              <p className="font-display text-xl font-bold mt-1">{money(Number(data.total))}</p>
            </div>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {flow.map((step, i) => {
              const done = i <= current;
              const Icon = step === "pending" ? Clock : step === "processing" ? Package : step === "shipped" ? Truck : CheckCircle2;
              return (
                <div key={step} className="text-center">
                  <div className={`mx-auto size-11 rounded-full grid place-items-center border transition ${done ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground"}`}>
                    <Icon className="size-5" />
                  </div>
                  <p className={`mt-2 text-[10px] uppercase font-bold ${done ? "text-foreground" : "text-muted-foreground"}`}>{step}</p>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}
    </main>
  );
}