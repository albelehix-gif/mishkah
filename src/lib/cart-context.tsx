import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

export interface CartItem {
  id: string;
  slug: string;
  title: string;
  price: number;
  image_url: string | null;
  quantity: number;
  stock?: number;
}

interface CartContextValue {
  items: CartItem[];
  add: (item: Omit<CartItem, "quantity">, qty?: number) => void;
  remove: (id: string) => void;
  setQty: (id: string, qty: number) => void;
  clear: () => void;
  /** Refresh stock from server for each item; clamp quantities and drop
   * removed products. Returns a list of items that were adjusted. */
  syncStock: (
    rows: { id: string; stock: number }[],
  ) => { id: string; title: string; stock: number }[];
  total: number;
  count: number;
}

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "singitron_cart_v1";

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {}
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, hydrated]);

  const add: CartContextValue["add"] = (item, qty = 1) => {
    setItems((prev) => {
      const maxStock = typeof item.stock === "number" ? Math.max(0, item.stock) : undefined;
      if (maxStock === 0) return prev;
      const existing = prev.find((p) => p.id === item.id);
      if (existing) {
        return prev.map((p) =>
          p.id === item.id
            ? {
                ...p,
                ...item,
                quantity: maxStock === undefined ? p.quantity + qty : Math.min(maxStock, p.quantity + qty),
              }
            : p,
        );
      }
      return [...prev, { ...item, quantity: maxStock === undefined ? qty : Math.min(maxStock, qty) }];
    });
  };

  const remove = (id: string) =>
    setItems((prev) => prev.filter((p) => p.id !== id));

  const setQty = (id: string, qty: number) =>
    setItems((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const maxStock = typeof p.stock === "number" ? Math.max(1, p.stock) : undefined;
        return { ...p, quantity: Math.max(1, maxStock === undefined ? qty : Math.min(maxStock, qty)) };
      }),
    );

  const clear = () => setItems([]);

  const syncStock = useCallback<CartContextValue["syncStock"]>((rows) => {
    const map = new Map(rows.map((r) => [r.id, r.stock]));
    const adjustments: { id: string; title: string; stock: number }[] = [];
    setItems((prev) => {
      const next: CartItem[] = [];
      for (const it of prev) {
        const live = map.get(it.id);
        if (live === undefined) continue; // product no longer exists — drop it
        if (live <= 0) {
          adjustments.push({ id: it.id, title: it.title, stock: 0 });
          continue;
        }
        if (it.quantity > live) {
          adjustments.push({ id: it.id, title: it.title, stock: live });
          next.push({ ...it, quantity: live, stock: live });
        } else if (it.stock !== live) {
          next.push({ ...it, stock: live });
        } else {
          next.push(it);
        }
      }
      return next;
    });
    return adjustments;
  }, []);

  const total = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const count = items.reduce((s, i) => s + i.quantity, 0);

  return (
    <CartContext.Provider value={{ items, add, remove, setQty, clear, syncStock, total, count }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
