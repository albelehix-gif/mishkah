import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Sparkles, Truck, ShieldCheck, Headphones, Star } from "lucide-react";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ProductCard } from "@/components/product-card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useLang } from "@/lib/i18n";
import { toast } from "sonner";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Mishkaah · مشكاة — Lighting that comes alive" },
      { name: "description", content: "Discover chandeliers, smart lighting, LED strips, outdoor lights and more. Mishkaah — premium lighting for modern living." },
      { property: "og:title", content: "Mishkaah — Lighting that comes alive" },
      { property: "og:description", content: "Modern lighting solutions: chandeliers, sconces, smart bulbs, LED strips." },
      { property: "og:image", content: "https://images.unsplash.com/photo-1565374395542-0ce18882c857?w=1200" },
    ],
  }),
  component: HomePage,
});

const HERO_VIDEO = "https://cdn.coverr.co/videos/coverr-modern-living-room-with-lighting-9558/1080p.mp4";
const HERO_POSTER = "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=1920&q=80";

function HomePage() {
  const { t, lang, pick } = useLang();
  const [email, setEmail] = useState("");

  const { data: featured, isLoading: loadingFeatured } = useQuery({
    queryKey: ["products", "featured"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("featured", true)
        .limit(8);
      if (error) throw error;
      return data;
    },
  });

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("*").order("name");
      if (error) throw error;
      return data;
    },
  });

  return (
    <main className="overflow-hidden">
      {/* HERO */}
      <section className="relative min-h-[92vh] flex items-center justify-center overflow-hidden -mt-20">
        <video
          autoPlay
          muted
          loop
          playsInline
          poster={HERO_POSTER}
          className="absolute inset-0 size-full object-cover"
        >
          <source src={HERO_VIDEO} type="video/mp4" />
        </video>
        <div className="absolute inset-0 bg-gradient-to-b from-background/60 via-background/30 to-background" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,var(--background)_90%)]" />

        <div className="relative z-10 max-w-4xl text-center px-6 pt-24">
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/15 text-primary text-[11px] font-bold tracking-[0.25em] uppercase ring-1 ring-primary/30 backdrop-blur animate-fade-in">
            <Sparkles className="size-3" />
            {lang === "ar" ? "إصدارات ٢٠٢٦" : "2026 Collection"}
          </span>
          <h1 className="mt-6 font-display text-5xl sm:text-6xl md:text-8xl font-bold text-balance leading-[0.95] animate-fade-in">
            {t("brand.tagline")}
          </h1>
          <p className="mt-6 text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto text-balance animate-fade-in">
            {t("brand.sub")}
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3 animate-fade-in">
            <Button asChild size="lg" className="rounded-full h-14 px-10 text-base font-bold glow-emerald">
              <Link to="/shop">{t("cta.shopCats")} <ArrowRight className="size-4 ms-2 rtl:rotate-180" /></Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="rounded-full h-14 px-10 text-base font-bold bg-background/50 backdrop-blur border-white/20 hover:bg-background">
              <Link to="/shop">{lang === "ar" ? "تسوق الآن" : "Shop now"}</Link>
            </Button>
          </div>

          {/* Stats strip */}
          <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-6 max-w-3xl mx-auto animate-fade-in">
            {[
              { v: "500+", k: t("stat.products") },
              { v: "15K+", k: t("stat.clients") },
              { v: "10+", k: t("stat.years") },
              { v: "25", k: t("stat.cities") },
            ].map((s) => (
              <div key={s.k} className="text-center">
                <div className="font-display text-3xl md:text-4xl font-bold gold-text">{s.v}</div>
                <div className="text-[10px] uppercase tracking-widest text-muted-foreground mt-1">{s.k}</div>
              </div>
            ))}
          </div>
        </div>

        {/* scroll hint */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 text-[10px] tracking-[0.4em] uppercase text-muted-foreground">
          {lang === "ar" ? "اكتشف ↓" : "Explore ↓"}
        </div>
      </section>

      {/* USP STRIP */}
      <section className="border-y border-border bg-card/40">
        <div className="max-w-7xl mx-auto px-6 py-8 grid grid-cols-2 md:grid-cols-4 gap-6">
          {[
            { I: Truck, t: lang === "ar" ? "شحن مجاني" : "Free shipping", s: lang === "ar" ? "للطلبات +٥٠٠ ج.م" : "Orders over 500" },
            { I: ShieldCheck, t: lang === "ar" ? "ضمان ٢٤ شهر" : "24-month warranty", s: lang === "ar" ? "على كل المنتجات" : "On all products" },
            { I: Sparkles, t: lang === "ar" ? "تركيب احترافي" : "Pro installation", s: lang === "ar" ? "متاح في القاهرة" : "Available in Cairo" },
            { I: Headphones, t: lang === "ar" ? "دعم ٢٤/٧" : "24/7 support", s: lang === "ar" ? "واتساب وماسنجر" : "WhatsApp & Messenger" },
          ].map((u) => (
            <div key={u.t} className="flex items-center gap-3">
              <div className="size-10 rounded-full bg-primary/10 grid place-items-center text-primary shrink-0">
                <u.I className="size-5" />
              </div>
              <div>
                <div className="font-bold text-sm">{u.t}</div>
                <div className="text-xs text-muted-foreground">{u.s}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CATEGORIES BENTO */}
      <section id="categories" className="max-w-7xl mx-auto px-6 py-24 scroll-mt-24">
        <div className="flex items-end justify-between mb-12">
          <div>
            <span className="text-[10px] uppercase tracking-[0.3em] text-primary">01 — {lang === "ar" ? "الأقسام" : "Categories"}</span>
            <h2 className="font-display text-4xl md:text-5xl font-bold mt-2">{t("section.categories")}</h2>
            <p className="text-muted-foreground mt-2">{t("section.categoriesSub")}</p>
          </div>
          <Link to="/shop" className="hidden md:inline-flex items-center gap-1 text-xs font-bold uppercase tracking-widest text-primary">
            {t("cta.viewAll")} <ArrowRight className="size-3 rtl:rotate-180" />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 auto-rows-[200px] gap-4">
          {(categories ?? []).slice(0, 8).map((cat, i) => {
            const span =
              i === 0 ? "md:col-span-2 md:row-span-2" :
              i === 3 ? "md:row-span-2" :
              "";
            return (
              <Link
                key={cat.id}
                to="/shop"
                search={{ category: cat.slug }}
                className={`group relative overflow-hidden rounded-3xl bg-card border border-border hover:border-primary/50 transition-all ${span}`}
              >
                {cat.image_url && (
                  <img
                    src={cat.image_url}
                    alt={pick(cat.name_ar, cat.name)}
                    loading="lazy"
                    className="absolute inset-0 size-full object-cover opacity-70 group-hover:opacity-100 group-hover:scale-110 transition-all duration-700"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
                <div className="absolute inset-0 p-6 flex flex-col justify-end">
                  <h3 className="font-display text-2xl md:text-3xl font-bold">
                    {pick(cat.name_ar, cat.name)}
                  </h3>
                  <p className="text-xs text-white/70 mt-1 flex items-center gap-1">
                    {lang === "ar" ? "تسوق المجموعة" : "Shop collection"}
                    <ArrowRight className="size-3 rtl:rotate-180 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* FEATURED PRODUCTS */}
      <section className="max-w-7xl mx-auto px-6 py-24">
        <div className="flex items-end justify-between mb-12">
          <div>
            <span className="text-[10px] uppercase tracking-[0.3em] text-primary">02 — {lang === "ar" ? "مختارة" : "Curated"}</span>
            <h2 className="font-display text-4xl md:text-5xl font-bold mt-2">{t("section.featured")}</h2>
            <p className="text-muted-foreground mt-2">{t("section.featuredSub")}</p>
          </div>
          <Link to="/shop" className="hidden md:inline-flex items-center gap-1 text-xs font-bold uppercase tracking-widest text-primary">
            {t("cta.viewAll")} <ArrowRight className="size-3 rtl:rotate-180" />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 lg:gap-8">
          {loadingFeatured
            ? Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="space-y-3">
                  <Skeleton className="aspect-[4/5] rounded-2xl" />
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-4 w-1/3" />
                </div>
              ))
            : featured?.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>

      {/* LOOKBOOK / EDITORIAL */}
      <section className="relative py-24 overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-16 items-center">
          <div className="relative aspect-[4/5] rounded-3xl overflow-hidden">
            <img
              src="https://images.unsplash.com/photo-1618220179428-22790b461013?w=1200&q=80"
              alt="Lookbook interior"
              className="size-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 text-white">
              <span className="text-[10px] uppercase tracking-[0.3em] text-primary/90">Lookbook 2026</span>
              <h3 className="font-display text-2xl font-bold mt-1">{lang === "ar" ? "غرفة المعيشة الحديثة" : "Modern Living Room"}</h3>
            </div>
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-[0.3em] text-primary">03 — Lookbook</span>
            <h2 className="font-display text-4xl md:text-5xl font-bold mt-2 text-balance">
              {t("section.lookbook")}
            </h2>
            <p className="text-muted-foreground mt-4 leading-relaxed">
              {lang === "ar"
                ? "استلهم من تصاميمنا الجاهزة. كل قطعة من مشكاة مصممة لتتكامل مع أسلوبك وتعيد تعريف الإضاءة في منزلك."
                : "Get inspired by our curated room scenes. Every Mishkaah piece is designed to complement your style and redefine how light lives in your home."}
            </p>
            <div className="grid grid-cols-3 gap-3 mt-8">
              {[
                "https://images.unsplash.com/photo-1565636192335-bca5f2b76d3a?w=600",
                "https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?w=600",
                "https://images.unsplash.com/photo-1540932239986-30128078f3c5?w=600",
              ].map((src) => (
                <div key={src} className="aspect-square rounded-xl overflow-hidden border border-border">
                  <img src={src} alt="" className="size-full object-cover hover:scale-110 transition duration-700" />
                </div>
              ))}
            </div>
            <Button asChild className="mt-8 rounded-full h-12 px-8 font-bold">
              <Link to="/shop">{t("cta.shop")} <ArrowRight className="size-4 ms-2 rtl:rotate-180" /></Link>
            </Button>
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="max-w-7xl mx-auto px-6 py-24">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-[10px] uppercase tracking-[0.3em] text-primary">04 — Reviews</span>
          <h2 className="font-display text-4xl md:text-5xl font-bold mt-2">{t("section.testimonials")}</h2>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            { n: lang === "ar" ? "سارة ع." : "Sara A.", r: lang === "ar" ? "ثريا الكريستال غيرت شكل صالتي بالكامل. جودة استثنائية وتركيب سريع." : "The crystal chandelier transformed my living room. Exceptional quality and quick installation." },
            { n: lang === "ar" ? "أحمد م." : "Ahmed M.", r: lang === "ar" ? "إضاءة ذكية سهلة الإعداد، التطبيق ممتاز ودعم العملاء سريع جداً." : "Smart lighting was a breeze to set up. The app is excellent and support is lightning fast." },
            { n: lang === "ar" ? "نور خ." : "Nour K.", r: lang === "ar" ? "تشكيلة كبيرة وأسعار ممتازة. تجربة شراء راقية من البداية للنهاية." : "Huge selection and great pricing. A premium experience from start to finish." },
          ].map((t, i) => (
            <div key={i} className="bg-card border border-border rounded-2xl p-8 hover:border-primary/40 transition">
              <div className="flex gap-1 mb-4 text-warning">
                {Array.from({ length: 5 }).map((_, j) => (<Star key={j} className="size-4 fill-current" />))}
              </div>
              <p className="text-sm leading-relaxed text-foreground/90">"{t.r}"</p>
              <div className="mt-6 pt-6 border-t border-border flex items-center gap-3">
                <div className="size-10 rounded-full bg-primary/15 text-primary grid place-items-center font-bold">
                  {t.n.charAt(0)}
                </div>
                <div className="text-sm font-bold">{t.n}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* NEWSLETTER */}
      <section className="max-w-5xl mx-auto px-6 pb-24">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-card via-card to-primary/10 border border-primary/20 p-10 md:p-16 text-center">
          <div className="absolute -top-20 left-1/2 -translate-x-1/2 size-60 bg-primary/30 blur-[120px] rounded-full" />
          <span className="relative text-[10px] uppercase tracking-[0.3em] text-primary">Newsletter</span>
          <h2 className="relative font-display text-3xl md:text-4xl font-bold mt-2">{t("section.newsletter")}</h2>
          <p className="relative text-muted-foreground mt-2 max-w-md mx-auto">{t("section.newsletterSub")}</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (email) { toast.success(t("newsletter.toast")); setEmail(""); }
            }}
            className="relative mt-8 max-w-md mx-auto flex gap-2"
          >
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t("newsletter.email")}
              className="flex-1 h-12 px-4 rounded-full bg-background/80 border border-border focus:border-primary focus:outline-none text-sm"
            />
            <Button type="submit" className="h-12 px-6 rounded-full font-bold">{t("newsletter.cta")}</Button>
          </form>
        </div>
      </section>
    </main>
  );
}
