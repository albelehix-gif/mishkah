import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { Package, ShoppingBag, DollarSign, AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { money } from "@/lib/format";

export const Route = createFileRoute("/admin/")({
  component: AdminOverview,
});

function AdminOverview() {
  const qc = useQueryClient();
  const { data: stats } = useQuery({
    queryKey: ["admin-stats"],
    queryFn: async () => {
      const [orders, products, lowStock, recent] = await Promise.all([
        supabase.from("orders").select("total", { count: "exact" }),
        supabase.from("products").select("id", { count: "exact", head: true }),
        supabase.from("products").select("id", { count: "exact", head: true }).lt("stock", 10),
        supabase.from("orders").select("*").order("created_at", { ascending: false }).limit(5),
      ]);
      const revenue = (orders.data ?? []).reduce((s, o) => s + Number(o.total), 0);
      return {
        revenue,
        ordersCount: orders.count ?? 0,
        productsCount: products.count ?? 0,
        lowStockCount: lowStock.count ?? 0,
        recent: recent.data ?? [],
      };
    },
  });

  // Realtime: new orders pop in instantly
  useEffect(() => {
    const channel = supabase
      .channel("admin-overview-stream")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => {
        qc.invalidateQueries({ queryKey: ["admin-stats"] });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [qc]);

  return (
    <div className="p-10">
      <h1 className="text-3xl font-display font-bold mb-2">Overview</h1>
      <p className="text-sm text-muted-foreground mb-10">System telemetry and inventory metrics</p>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        <Metric label="Total Revenue" value={money(stats?.revenue ?? 0)} icon={DollarSign} />
        <Metric label="Orders" value={String(stats?.ordersCount ?? 0)} icon={ShoppingBag} />
        <Metric label="Products" value={String(stats?.productsCount ?? 0)} icon={Package} />
        <Metric label="Low stock" value={String(stats?.lowStockCount ?? 0)} icon={AlertTriangle} />
      </div>

      <div className="bg-card border border-border rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-border">
          <h2 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
            Recent Orders
          </h2>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="bg-white/5 text-muted-foreground font-bold uppercase text-[10px] tracking-widest">
            <tr>
              <th className="px-6 py-4">Order ID</th>
              <th className="px-6 py-4">Customer</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {stats?.recent.map((o) => (
              <tr key={o.id} className="hover:bg-white/5">
                <td className="px-6 py-4 font-mono">{o.order_code ?? `#${o.id.slice(0, 8).toUpperCase()}`}</td>
                <td className="px-6 py-4">{o.full_name}</td>
                <td className="px-6 py-4">
                  <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold uppercase">
                    {o.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-right font-bold">{money(Number(o.total))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Metric({ label, value, icon: Icon }: { label: string; value: string; icon: typeof DollarSign }) {
  return (
    <div className="bg-card border border-border p-6 rounded-2xl">
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs text-muted-foreground font-bold uppercase tracking-wider">{label}</p>
        <Icon className="size-4 text-primary" />
      </div>
      <p className="text-3xl font-display font-bold">{value}</p>
    </div>
  );
}
