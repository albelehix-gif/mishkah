import { Link } from "@tanstack/react-router";
import { Instagram, Facebook, Mail, Phone, MapPin } from "lucide-react";
import { useLang } from "@/lib/i18n";
import logoAsset from "@/assets/mishkaah-logo.png.asset.json";

export function SiteFooter() {
  const { t, lang } = useLang();
  const year = new Date().getFullYear();

  return (
    <footer className="relative mt-24 border-t border-border bg-gradient-to-b from-background to-black/40">
      <div className="absolute inset-x-0 -top-px h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
      <div className="max-w-7xl mx-auto px-6 py-16 grid gap-12 md:grid-cols-4">
        <div className="md:col-span-1">
          <img
            src={logoAsset.url}
            alt="Mishkaah · مشكاة"
            className="h-14 w-auto object-contain mb-4"
          />
          <p className="text-sm text-muted-foreground leading-relaxed">
            {t("footer.tagline")}
          </p>
          <div className="flex gap-3 mt-6">
            <a href="https://instagram.com" target="_blank" rel="noreferrer" className="size-9 grid place-items-center rounded-full bg-card border border-border hover:border-primary hover:text-primary transition">
              <Instagram className="size-4" />
            </a>
            <a href="https://facebook.com" target="_blank" rel="noreferrer" className="size-9 grid place-items-center rounded-full bg-card border border-border hover:border-primary hover:text-primary transition">
              <Facebook className="size-4" />
            </a>
          </div>
        </div>

        <div>
          <h4 className="font-bold uppercase text-[10px] tracking-[0.25em] text-primary mb-4">{t("footer.explore")}</h4>
          <ul className="space-y-2.5 text-sm">
            <li><Link to="/" className="text-muted-foreground hover:text-foreground">{t("nav.home")}</Link></li>
            <li><Link to="/shop" className="text-muted-foreground hover:text-foreground">{t("nav.shop")}</Link></li>
            <li><Link to="/about" className="text-muted-foreground hover:text-foreground">{t("nav.about")}</Link></li>
            <li><Link to="/contact" className="text-muted-foreground hover:text-foreground">{t("nav.contact")}</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-bold uppercase text-[10px] tracking-[0.25em] text-primary mb-4">{t("footer.support")}</h4>
          <ul className="space-y-2.5 text-sm">
            <li><a href="#" className="text-muted-foreground hover:text-foreground">{t("footer.returns")}</a></li>
            <li><a href="#" className="text-muted-foreground hover:text-foreground">FAQ</a></li>
            <li><Link to="/contact" className="text-muted-foreground hover:text-foreground">{t("nav.contact")}</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-bold uppercase text-[10px] tracking-[0.25em] text-primary mb-4">{t("nav.contact")}</h4>
          <ul className="space-y-2.5 text-sm text-muted-foreground">
            <li className="flex items-center gap-2"><Phone className="size-3.5 text-primary" /> +20 010 3442 1186</li>
            <li className="flex items-center gap-2"><Mail className="size-3.5 text-primary" /> albelehix@gmail.com</li>
            <li className="flex items-center gap-2"><MapPin className="size-3.5 text-primary" /> {lang === "ar" ? "القاهرة، مصر" : "Cairo, Egypt"}</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="max-w-7xl mx-auto px-6 py-5 flex flex-col sm:flex-row justify-between gap-3 text-[10px] uppercase tracking-widest text-muted-foreground">
          <span>© {year} {lang === "ar" ? "مشكاة" : "Mishkaah"} · {t("footer.rights")}</span>
          <div className="flex gap-6">
            <a href="#" className="hover:text-foreground">{t("footer.privacy")}</a>
            <a href="#" className="hover:text-foreground">{t("footer.terms")}</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
