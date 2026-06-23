import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { z } from "zod";
import { SlidersHorizontal } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { ProductCard } from "@/components/product-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { useLang } from "@/lib/i18n";

const shopSearch = z.object({
  category: z.string().trim().min(1).optional(),
  q: z.string().trim().optional(),
});

function validateShopSearch(raw: Record<string, unknown>) {
  const parsed = shopSearch.safeParse(raw);
  if (parsed.success) return parsed.data;
  console.warn("[shop-search] Invalid search/category query params", {
    raw,
    issues: parsed.error.issues,
    source: typeof window === "undefined" ? "server" : "client",
  });
  return {
    category: typeof raw.category === "string" ? raw.category.trim() || undefined : undefined,
    q: typeof raw.q === "string" ? raw.q.trim() : undefined,
  };
}

export const Route = createFileRoute("/shop")({
  validateSearch: validateShopSearch,
  head: () => ({
    meta: [
      { title: "Shop — Mishkaah · مشكاة" },
      { name: "description", content: "Browse all Mishkaah lighting products: chandeliers, sconces, smart bulbs, LED strips, outdoor and more." },
      { property: "og:title", content: "Shop — Mishkaah" },
      { property: "og:description", content: "Browse all Mishkaah lighting." },
    ],
  }),
  component: ShopPage,
});

function ShopPage() {
  const { t, pick, lang } = useLang();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  const [query, setQuery] = useState(search.q ?? "");
  const [maxPrice, setMaxPrice] = useState(3000);

  // Sync external ?q changes (e.g. from navbar search) into the local input.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { setQuery(search.q ?? ""); }, [search.q]);

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("*").order("name");
      if (error) throw error;
      return data;
    },
  });

  const activeCat = categories?.find((c) => c.slug === search.category) ?? null;
  const unknownCategory = !!search.category && !!categories && !activeCat;

  useEffect(() => {
    if (!unknownCategory) return;
    console.warn("[shop-search] Unknown category slug", {
      category: search.category,
      source: "client",
    });
  }, [search.category, unknownCategory]);

  const { data: products, isLoading } = useQuery({
    queryKey: ["products", search.category ?? null, activeCat?.id ?? null, maxPrice, query, lang],
    enabled: !search.category || !!categories,
    queryFn: async () => {
      if (unknownCategory) return [];
      let q = supabase.from("products").select("*").lte("price", maxPrice).order("created_at", { ascending: false });
      if (activeCat) q = q.eq("category_id", activeCat.id);
      const term = query.trim();
      if (term) {
        const safeTerm = term.replace(/[,%]/g, " ").trim();
        q = q.or(`title.ilike.%${safeTerm}%,title_ar.ilike.%${safeTerm}%,description.ilike.%${safeTerm}%,description_ar.ilike.%${safeTerm}%`);
      }
      const { data, error } = await q;
      if (error) throw error;
      return data;
    },
  });

  return (
    <main className="max-w-7xl mx-auto px-6 py-12">
      <header className="mb-10 pb-8 border-b border-border">
        <span className="text-[10px] uppercase tracking-[0.3em] text-primary">{t("nav.shop")}</span>
        <h1 className="font-display text-4xl md:text-5xl font-bold mt-2">
          {activeCat ? pick(activeCat.name_ar, activeCat.name) : t("shop.title")}
        </h1>
        <p className="text-muted-foreground mt-2">
          {activeCat ? pick(activeCat.description_ar, activeCat.description) : t("shop.sub")}
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-10">
        <aside className="space-y-8 lg:sticky lg:top-24 lg:self-start">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground">
            <SlidersHorizontal className="size-3.5" />
            {lang === "ar" ? "تصفية" : "Filters"}
          </div>

          <div>
            <Input
              placeholder={t("nav.search")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="bg-card border-border rounded-full h-11"
            />
          </div>

          <div>
            <h3 className="text-[10px] font-bold uppercase tracking-[0.25em] text-muted-foreground mb-4">
              {t("filter.category")}
            </h3>
            <div className="space-y-1">
              <button
                onClick={() => navigate({ search: {} })}
                className={`block w-full text-start text-sm py-2 px-3 rounded-lg transition ${
                  !activeCat ? "bg-primary/10 text-primary font-medium" : "text-muted-foreground hover:text-foreground hover:bg-card"
                }`}
              >
                {t("filter.all")}
              </button>
              {categories?.map((c) => (
                <button
                  key={c.id}
                  onClick={() => navigate({ search: { category: c.slug } })}
                  className={`block w-full text-start text-sm py-2 px-3 rounded-lg transition ${
                    activeCat?.id === c.id ? "bg-primary/10 text-primary font-medium" : "text-muted-foreground hover:text-foreground hover:bg-card"
                  }`}
                >
                  {pick(c.name_ar, c.name)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-[10px] font-bold uppercase tracking-[0.25em] text-muted-foreground mb-4">
              {t("filter.price")}
            </h3>
            <Slider min={50} max={3000} step={50} value={[maxPrice]} onValueChange={([v]) => setMaxPrice(v)} />
            <p className="text-xs text-muted-foreground mt-3 font-mono">
              {lang === "ar" ? `حتى ${maxPrice}` : `Up to $${maxPrice}`}
            </p>
          </div>
        </aside>

        <section>
          {isLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-6 lg:gap-8">
              {Array.from({ length: 9 }).map((_, i) => (
                <div key={i} className="space-y-3">
                  <Skeleton className="aspect-[4/5] rounded-2xl" />
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-4 w-1/3" />
                </div>
              ))}
            </div>
          ) : products?.length === 0 ? (
            <div className="text-center py-20 text-muted-foreground">
              {unknownCategory
                ? (lang === "ar" ? "هذا التصنيف غير موجود." : "This category does not exist.")
                : activeCat
                  ? (lang === "ar" ? "لا توجد منتجات في هذا التصنيف حالياً." : "No products in this category yet.")
                  : t("shop.empty")}
            </div>
          ) : (
            <>
              <div className="text-xs text-muted-foreground mb-6">
                {products?.length} {lang === "ar" ? "منتج" : "products"}
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-6 lg:gap-8">
                {products?.map((p) => <ProductCard key={p.id} product={p} />)}
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
