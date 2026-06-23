import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Heart, Minus, Plus, ShieldCheck, Truck, Star, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useCart } from "@/lib/cart-context";
import { useToggleWishlist, useWishlistIds } from "@/lib/use-wishlist";
import { useLang } from "@/lib/i18n";
import { money } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductCard } from "@/components/product-card";
import { toast } from "sonner";

export const Route = createFileRoute("/product/$slug")({
  component: ProductPage,
  notFoundComponent: () => (
    <div className="max-w-2xl mx-auto p-20 text-center">
      <h1 className="text-3xl font-display font-bold">Product not found</h1>
      <Link to="/shop" className="text-primary mt-4 inline-block">← Back to catalog</Link>
    </div>
  ),
  errorComponent: ({ error }) => (
    <div className="max-w-2xl mx-auto p-20 text-center">
      <h1 className="text-2xl font-display font-bold">Couldn't load this product</h1>
      <p className="text-muted-foreground mt-2">{error.message}</p>
    </div>
  ),
});

function ProductPage() {
  const { slug } = Route.useParams();
  const { add, items: cartItems } = useCart();
  const { t, pick, lang } = useLang();
  const [qty, setQty] = useState(1);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const wishlistIds = useWishlistIds();
  const toggleWishlist = useToggleWishlist();

  const { data: product, isLoading } = useQuery({
    queryKey: ["product", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*, categories(name, name_ar, slug), product_images(image_url, sort_order)")
        .eq("slug", slug)
        .maybeSingle();
      if (error) throw error;
      if (!data) throw notFound();
      return data;
    },
  });

  const { data: related } = useQuery({
    queryKey: ["product-related", product?.category_id],
    enabled: !!product?.category_id,
    queryFn: async () => {
      const { data } = await supabase
        .from("products")
        .select("*")
        .eq("category_id", product!.category_id!)
        .neq("id", product!.id)
        .limit(4);
      return data ?? [];
    },
  });

  const inWishlist = product ? wishlistIds.has(product.id) : false;

  useEffect(() => {
    setSelectedImage(null);
  }, [product?.id]);

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-10 grid md:grid-cols-2 gap-12">
        <Skeleton className="aspect-square rounded-2xl" />
        <div className="space-y-4">
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-32" />
        </div>
      </div>
    );
  }

  if (!product) return null;
  const price = Number(product.price);
  const title = pick(product.title_ar, product.title);
  const desc = pick(product.description_ar, product.description);
  const catName = product.categories ? pick(product.categories.name_ar, product.categories.name) : "";
  const inCartQty = cartItems.find((c) => c.id === product.id)?.quantity ?? 0;
  const remaining = Math.max(0, product.stock - inCartQty);
  const maxQty = Math.max(1, remaining);
  const isLow = product.stock > 0 && product.stock < 10;
  const images = (product.product_images ?? [])
    .slice()
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((img) => img.image_url)
    .concat(product.image_url ? [product.image_url] : [])
    .filter((src, index, arr) => !!src && arr.indexOf(src) === index);
  const heroImage = selectedImage ?? images[0] ?? product.image_url;

  return (
    <main className="max-w-7xl mx-auto px-6 py-10">
      <nav className="text-xs text-muted-foreground mb-6 uppercase tracking-widest">
        <Link to="/shop" className="hover:text-foreground">{t("nav.shop")}</Link>
        {catName && <> · <span>{catName}</span></>}
      </nav>

      <div className="grid md:grid-cols-2 gap-12">
        <div className="relative aspect-square bg-card border border-border rounded-3xl overflow-hidden group">
          {heroImage && (
            <img src={heroImage} alt={title} className="size-full object-cover transition-transform duration-700 group-hover:scale-105" />
          )}
          <div className="absolute top-4 left-4 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-background/80 backdrop-blur text-[10px] font-bold uppercase tracking-widest text-primary ring-1 ring-primary/30">
            <Sparkles className="size-3" /> Mishkaah
          </div>
        </div>
        {images.length > 1 && (
          <div className="md:col-span-1 flex gap-3 overflow-x-auto -mt-8">
            {images.map((src) => (
              <button
                key={src}
                type="button"
                onClick={() => setSelectedImage(src)}
                className={`size-20 shrink-0 rounded-xl overflow-hidden border ${heroImage === src ? "border-primary" : "border-border"}`}
              >
                <img src={src} alt="" className="size-full object-cover" />
              </button>
            ))}
          </div>
        )}

        <div className="space-y-6">
          {catName && (
            <span className="inline-block text-[10px] font-bold uppercase tracking-[0.3em] text-primary">{catName}</span>
          )}
          <h1 className="text-4xl md:text-5xl font-display font-bold leading-tight">{title}</h1>

          <div className="flex items-center gap-3 text-sm">
            <div className="flex items-center gap-1 text-warning">
              {Array.from({ length: 5 }).map((_, i) => <Star key={i} className="size-4 fill-current" />)}
              <span className="text-foreground ms-1 font-bold">{product.rating ?? 4.8}</span>
            </div>
            <span className="text-muted-foreground">·</span>
            {product.stock === 0 ? (
              <span className="px-2 py-0.5 rounded-full bg-destructive/15 text-destructive text-xs font-bold uppercase tracking-widest">
                {t("stock.out")}
              </span>
            ) : isLow ? (
              <span className="px-2 py-0.5 rounded-full bg-warning/20 text-warning text-xs font-bold uppercase tracking-widest">
                {lang === "ar" ? `متبقي ${product.stock} فقط` : `Only ${product.stock} left`}
              </span>
            ) : (
              <span className="text-success text-xs font-bold">
                {product.stock} {t("stock.in")}
              </span>
            )}
          </div>

          <p className="text-4xl font-display font-bold gold-text">{money(price)}</p>

          <p className="text-muted-foreground leading-relaxed">{desc}</p>

          <div className="flex items-center gap-3 pt-2">
            <div className="flex items-center bg-card border border-border rounded-full">
              <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="size-12 grid place-items-center hover:text-primary">
                <Minus className="size-4" />
              </button>
              <span className="w-10 text-center font-bold">{qty}</span>
              <button
                onClick={() => {
                  setQty((q) => {
                    if (q >= maxQty) {
                      toast.error(lang === "ar" ? `لا يوجد سوى ${maxQty} متاح` : `Only ${maxQty} available`);
                      return q;
                    }
                    return q + 1;
                  });
                }}
                className="size-12 grid place-items-center hover:text-primary disabled:opacity-40"
                disabled={qty >= maxQty}
              >
                <Plus className="size-4" />
              </button>
            </div>

            <Button
              size="lg"
              className="flex-1 h-12 rounded-full font-bold"
              onClick={() => {
                if (product.stock === 0) {
                  toast.error(lang === "ar" ? "نفذ المخزون" : "Out of stock");
                  return;
                }
                if (remaining === 0) {
                  toast.error(
                    lang === "ar"
                      ? `لديك بالفعل ${inCartQty} في السلة (الحد الأقصى ${product.stock})`
                      : `You already have ${inCartQty} in cart (max ${product.stock})`,
                  );
                  return;
                }
                add({ id: product.id, slug: product.slug, title, price, image_url: product.image_url, stock: product.stock }, qty);
                toast.success(lang === "ar" ? `أضيف ${qty} × ${title}` : `Added ${qty} × ${title}`);
              }}
              disabled={product.stock === 0 || remaining === 0}
            >
              {product.stock === 0
                ? t("stock.out")
                : remaining === 0
                  ? (lang === "ar" ? "وصلت للحد الأقصى" : "Max in cart")
                  : t("cta.add")}
            </Button>

            <Button
              variant="outline"
              size="icon"
              className="size-12 rounded-full bg-card border-border"
              onClick={() => {
                toggleWishlist.mutate(
                  { productId: product.id, on: !inWishlist },
                  {
                    onSuccess: () => toast.success(inWishlist ? "Removed from wishlist" : "Saved to wishlist"),
                    onError: (e) => toast.error((e as Error).message),
                  },
                );
              }}
            >
              <Heart className={`size-5 ${inWishlist ? "fill-success text-success" : ""}`} />
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-6 border-t border-border">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Truck className="size-4 text-primary" /> {t("product.shipping")}
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <ShieldCheck className="size-4 text-primary" /> {t("product.warranty")}
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Sparkles className="size-4 text-primary" /> {t("product.installation")}
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Star className="size-4 text-primary fill-current" /> {t("product.support")}
            </div>
          </div>
        </div>
      </div>

      {related && related.length > 0 && (
        <section className="mt-24">
          <h2 className="font-display text-2xl md:text-3xl font-bold mb-8">
            {lang === "ar" ? "قد يعجبك أيضاً" : "You may also like"}
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {related.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}
    </main>
  );
}
