import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { money } from "@/lib/format";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import type { Database } from "@/integrations/supabase/types";

type OrderStatus = Database["public"]["Enums"]["order_status"];
const statuses: OrderStatus[] = ["pending", "processing", "shipped", "delivered", "cancelled"];

export const Route = createFileRoute("/admin/orders")({
  component: AdminOrders,
});

function AdminOrders() {
  const qc = useQueryClient();

  const { data: orders } = useQuery({
    queryKey: ["admin-orders"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*, order_items(*)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  // Realtime: refresh the list whenever an order changes anywhere
  useEffect(() => {
    const channel = supabase
      .channel("admin-orders-stream")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => {
        qc.invalidateQueries({ queryKey: ["admin-orders"] });
        qc.invalidateQueries({ queryKey: ["admin-stats"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "order_items" }, () => {
        qc.invalidateQueries({ queryKey: ["admin-orders"] });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [qc]);

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: OrderStatus }) => {
      const { error } = await supabase.from("orders").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-orders"] });
      toast.success("Status updated");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="p-10">
      <h1 className="text-3xl font-display font-bold mb-2">Orders</h1>
      <p className="text-sm text-muted-foreground mb-10">{orders?.length ?? 0} orders total</p>

      <div className="bg-card border border-border rounded-2xl overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-white/5 text-muted-foreground font-bold uppercase text-[10px] tracking-widest">
            <tr>
              <th className="px-6 py-4">Order ID</th>
              <th className="px-6 py-4">Date</th>
              <th className="px-6 py-4">Customer</th>
              <th className="px-6 py-4">Items</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {orders?.map((o) => (
              <tr key={o.id} className="hover:bg-white/5">
                <td className="px-6 py-4 font-mono">{o.order_code ?? `#${o.id.slice(0, 8).toUpperCase()}`}</td>
                <td className="px-6 py-4">{new Date(o.created_at).toLocaleDateString()}</td>
                <td className="px-6 py-4">
                  <div>{o.full_name}</div>
                  <div className="text-xs text-muted-foreground">{o.email}</div>
                </td>
                <td className="px-6 py-4 text-muted-foreground">{o.order_items.length}</td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                  <span className={`size-2 rounded-full ${statusDot(o.status)}`} />
                  <Select
                    value={o.status}
                    onValueChange={(v) => updateStatus.mutate({ id: o.id, status: v as OrderStatus })}
                  >
                    <SelectTrigger className="w-36 h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {statuses.map((s) => (
                        <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  </div>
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

function statusDot(s: OrderStatus): string {
  switch (s) {
    case "pending": return "bg-warning";
    case "processing": return "bg-primary animate-pulse";
    case "shipped": return "bg-blue-400";
    case "delivered": return "bg-success";
    case "cancelled": return "bg-destructive";
    default: return "bg-muted";
  }
}
