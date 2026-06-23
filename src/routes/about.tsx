import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Sparkles, Award, Users, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLang } from "@/lib/i18n";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — Mishkaah · مشكاة" },
      { name: "description", content: "Mishkaah is the region's destination for modern lighting — thoughtful designs that pair beauty with performance." },
      { property: "og:title", content: "About Mishkaah" },
      { property: "og:description", content: "Lighting that comes alive — our story." },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  const { t, lang } = useLang();

  return (
    <main>
      <section className="relative py-32 px-6 text-center overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,var(--primary)_-200%,transparent_60%)] opacity-30" />
        <div className="relative max-w-3xl mx-auto">
          <span className="text-[10px] uppercase tracking-[0.4em] text-primary">{t("nav.about")}</span>
          <h1 className="font-display text-5xl md:text-7xl font-bold mt-4 text-balance">{t("about.title")}</h1>
          <p className="text-lg text-muted-foreground mt-6 text-balance">{t("about.lead")}</p>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-6 py-16 grid md:grid-cols-2 gap-12 items-center">
        <div className="relative aspect-[4/5] rounded-3xl overflow-hidden">
          <img src="https://images.unsplash.com/photo-1565374395542-0ce18882c857?w=1200" alt="Showroom" className="size-full object-cover" />
        </div>
        <div className="space-y-5">
          <span className="text-[10px] uppercase tracking-[0.3em] text-primary">Story</span>
          <h2 className="font-display text-3xl md:text-4xl font-bold">
            {lang === "ar" ? "أكثر من ١٠ سنوات من الإضاءة المتقنة" : "Over a decade of crafted lighting"}
          </h2>
          <p className="text-muted-foreground leading-relaxed">
            {lang === "ar"
              ? "بدأنا مشكاة كمتجر متخصص في تقديم تصاميم إضاءة لم تكن متوفرة محلياً. اليوم، نخدم آلاف العملاء بمجموعة منتقاة من القطع الفاخرة والذكية، مع تركيب احترافي ودعم لا يقارن."
              : "We started Mishkaah to bring lighting designs that simply weren't available locally. Today, we serve thousands of customers with a curated collection of premium and smart pieces, backed by professional installation and unmatched support."}
          </p>
          <div className="grid grid-cols-2 gap-4 pt-4">
            {[
              { I: Award, t: lang === "ar" ? "جودة معتمدة" : "Certified quality" },
              { I: Users, t: lang === "ar" ? "فريق متخصص" : "Expert team" },
              { I: Globe, t: lang === "ar" ? "شحن لكل المدن" : "Nationwide shipping" },
              { I: Sparkles, t: lang === "ar" ? "تصاميم حصرية" : "Exclusive designs" },
            ].map((b) => (
              <div key={b.t} className="flex items-center gap-3 bg-card border border-border rounded-xl p-3">
                <b.I className="size-5 text-primary" />
                <span className="text-sm font-medium">{b.t}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="max-w-3xl mx-auto px-6 py-24 text-center">
        <h2 className="font-display text-3xl md:text-4xl font-bold">
          {lang === "ar" ? "هل أنت جاهز لإضاءة منزلك؟" : "Ready to light your home?"}
        </h2>
        <Button asChild size="lg" className="mt-6 rounded-full h-13 px-10 font-bold">
          <Link to="/shop">{t("cta.shop")} <ArrowRight className="size-4 ms-2 rtl:rotate-180" /></Link>
        </Button>
      </section>
    </main>
  );
}
