import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Heart, Search, ShoppingBag, Menu, X, Languages, MapPinned } from "lucide-react";
import { useCart } from "@/lib/cart-context";
import { useLang } from "@/lib/i18n";
import logoAsset from "@/assets/mishkaah-logo.png.asset.json";

export function SiteNavbar() {
  const { count } = useCart();
  const { t, lang, setLang } = useLang();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQ, setSearchQ] = useState("");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const links = [
    { to: "/" as const, label: t("nav.home") },
    { to: "/shop" as const, label: t("nav.shop") },
    { to: "/about" as const, label: t("nav.about") },
    { to: "/contact" as const, label: t("nav.contact") },
  ];

  return (
    <nav
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled
          ? "bg-nav-green/95 backdrop-blur-xl border-b border-white/10 shadow-lg"
          : "bg-nav-green/70 backdrop-blur-md border-b border-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-20 flex items-center justify-between gap-4">
        {/* Logo */}
        <Link to="/" className="flex items-center shrink-0 group" aria-label="Mishkaah">
          <img
            src={logoAsset.url}
            alt="Mishkaah · مشكاة"
            className="h-10 sm:h-12 w-auto object-contain"
          />
        </Link>

        {/* Desktop links */}
        <div className="hidden lg:flex items-center gap-8 text-sm">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="text-muted-foreground hover:text-foreground transition-colors story-link"
              activeProps={{ className: "text-foreground" }}
              activeOptions={{ exact: l.to === "/" }}
            >
              {l.label}
            </Link>
          ))}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 sm:gap-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const q = searchQ.trim();
              navigate({ to: "/shop", search: q ? { q } : {} });
            }}
            className="hidden md:flex h-9 w-48 lg:w-56 bg-black/30 border border-white/15 rounded-full px-3 items-center gap-2 focus-within:border-primary/60 transition-colors"
          >
            <Search className="size-3.5 text-white/70" />
            <input
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              placeholder={t("nav.search")}
              className="bg-transparent outline-none text-xs text-white placeholder:text-white/60 flex-1"
            />
          </form>

          <button
            onClick={() => setLang(lang === "ar" ? "en" : "ar")}
            className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest px-3 py-2 rounded-full hover:bg-card/60 transition"
            aria-label="Toggle language"
          >
            <Languages className="size-3.5" />
            {lang === "ar" ? "EN" : "ع"}
          </button>

          <Link
            to="/track"
            className="hidden sm:inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest px-2.5 py-1.5 bg-card/60 text-muted-foreground rounded-full ring-1 ring-border hover:text-foreground"
          >
            <MapPinned className="size-3" /> Track
          </Link>

          <Link to="/wishlist" className="text-muted-foreground hover:text-primary transition-colors p-2" aria-label="Wishlist">
            <Heart className="size-5" />
          </Link>

          <Link to="/cart" className="relative text-muted-foreground hover:text-primary transition-colors p-2" aria-label="Cart">
            <ShoppingBag className="size-5" />
            {count > 0 && (
              <span className="absolute -top-0.5 -right-0.5 bg-primary text-primary-foreground text-[10px] font-bold rounded-full size-4 grid place-items-center">
                {count}
              </span>
            )}
          </Link>

          <button
            className="lg:hidden p-2"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Menu"
          >
            {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-border bg-background/95 backdrop-blur-xl animate-fade-in">
          <div className="px-6 py-6 flex flex-col gap-4">
            {links.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                onClick={() => setMobileOpen(false)}
                className="text-lg font-medium text-foreground/90 hover:text-primary"
              >
                {l.label}
              </Link>
            ))}
            <button
              onClick={() => setLang(lang === "ar" ? "en" : "ar")}
              className="self-start mt-2 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest px-3 py-2 rounded-full bg-card border border-border"
            >
              <Languages className="size-3.5" />
              {lang === "ar" ? "English" : "العربية"}
            </button>
          </div>
        </div>
      )}
    </nav>
  );
}
