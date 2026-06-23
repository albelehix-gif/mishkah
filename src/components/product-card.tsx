import { Link } from "@tanstack/react-router";
import { Plus, Heart } from "lucide-react";
import { money } from "@/lib/format";
import { useCart } from "@/lib/cart-context";
import { useLang } from "@/lib/i18n";
import { useWishlistIds, useToggleWishlist } from "@/lib/use-wishlist";
import { toast } from "sonner";

interface Product {
  id: string;
  slug: string;
  title: string;
  title_ar?: string | null;
  description: string | null;
  description_ar?: string | null;
  price: number | string;
  image_url: string | null;
  stock?: number;
}

export function ProductCard({ product }: { product: Product }) {
  const { add } = useCart();
  const { pick, lang } = useLang();
  const wishlistIds = useWishlistIds();
  const toggleWishlist = useToggleWishlist();
  const liked = wishlistIds.has(product.id);
  const price = typeof product.price === "string" ? Number(product.price) : product.price;
  const title = pick(product.title_ar, product.title);
  const desc = pick(product.description_ar, product.description);
  const stock = typeof product.stock === "number" ? product.stock : undefined;
  const isOut = stock === 0;
  const isLow = stock !== undefined && stock > 0 && stock < 10;

  return (
    <div className="group">
      <Link
        to="/product/$slug"
        params={{ slug: product.slug }}
        className="relative block aspect-[4/5] mb-4 rounded-2xl overflow-hidden bg-card border border-border"
      >
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={title}
            loading="lazy"
            className="size-full object-cover transition-all duration-700 group-hover:scale-110"
          />
        ) : (
          <div className="size-full bg-neutral-900" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-90" />
        {/* Stock badge */}
        {isOut && (
          <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold uppercase tracking-widest">
            {lang === "ar" ? "نفذ المخزون" : "Out of stock"}
          </div>
        )}
        {!isOut && isLow && (
          <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-warning text-black text-[10px] font-bold uppercase tracking-widest">
            {lang === "ar" ? `متبقي ${stock}` : `Only ${stock} left`}
          </div>
        )}
        {/* Wishlist heart — always visible, fills green when in wishlist */}
        <div className="absolute top-3 right-3 flex flex-col gap-2">
          <button
            onClick={(e) => {
              e.preventDefault();
              toggleWishlist.mutate(
                { productId: product.id, on: !liked },
                {
                  onSuccess: () =>
                    toast.success(
                      liked
                        ? (lang === "ar" ? "أزيل من المفضلة" : "Removed from wishlist")
                        : (lang === "ar" ? "أضيف للمفضلة" : "Saved to wishlist"),
                    ),
                  onError: (err) => toast.error((err as Error).message),
                },
              );
            }}
            aria-label="Wishlist"
            aria-pressed={liked}
            className={`size-9 backdrop-blur rounded-full grid place-items-center transition ${
              liked
                ? "bg-success text-primary-foreground ring-2 ring-success/40"
                : "bg-background/80 text-foreground hover:bg-primary/80 hover:text-primary-foreground"
            }`}
          >
            <Heart className={`size-4 ${liked ? "fill-current" : ""}`} />
          </button>
        </div>
        <button
          onClick={(e) => {
            e.preventDefault();
            if (isOut) {
              toast.error(lang === "ar" ? "نفذ المخزون" : "Out of stock");
              return;
            }
            add({ id: product.id, slug: product.slug, title, price, image_url: product.image_url, stock });
            toast.success(lang === "ar" ? `أضيف ${title} للسلة` : `Added ${title}`);
          }}
          disabled={isOut}
          aria-label="Add to cart"
          className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 px-3.5 h-10 bg-primary hover:bg-primary/90 disabled:bg-muted disabled:text-muted-foreground rounded-full text-xs font-bold uppercase tracking-widest text-primary-foreground translate-y-12 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all"
        >
          <Plus className="size-3.5" />
          {lang === "ar" ? "أضف" : "Add"}
        </button>
      </Link>
      <Link to="/product/$slug" params={{ slug: product.slug }} className="block">
        <h3 className="font-medium text-sm leading-snug">{title}</h3>
        {desc && <p className="text-muted-foreground text-xs line-clamp-1 mt-0.5">{desc}</p>}
        <p className="mt-2 font-display font-bold text-base gold-text">{money(price)}</p>
      </Link>
    </div>
  );
}
