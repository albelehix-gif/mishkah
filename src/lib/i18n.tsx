import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Lang = "ar" | "en";

type Dict = Record<string, { ar: string; en: string }>;

export const dict: Dict = {
  "brand.name": { ar: "مشكاة", en: "Mishkaah" },
  "brand.tagline": { ar: "مشكاة تضيء الحياة", en: "Mishkaah lights up life" },
  "brand.sub": {
    ar: "حلول إضاءة عصرية تجمع بين الجودة والتصميم الأنيق لكل مساحة",
    en: "Modern lighting solutions that pair quality with refined design for every space",
  },
  "nav.home": { ar: "الرئيسية", en: "Home" },
  "nav.shop": { ar: "المتجر", en: "Shop" },
  "nav.categories": { ar: "الأقسام", en: "Categories" },
  "nav.bestsellers": { ar: "الأكثر مبيعاً", en: "Best Sellers" },
  "nav.offers": { ar: "العروض", en: "Offers" },
  "nav.about": { ar: "من نحن", en: "About Us" },
  "nav.contact": { ar: "تواصل معنا", en: "Contact Us" },
  "nav.search": { ar: "ابحث عن منتج...", en: "Search products..." },
  "cta.shop": { ar: "تسوق الآن", en: "Shop Now" },
  "cta.shopCats": { ar: "تصفح الأقسام", en: "Shop Categories" },
  "cta.viewAll": { ar: "عرض الكل", en: "View All" },
  "cta.details": { ar: "التفاصيل", en: "Details" },
  "cta.add": { ar: "أضف للسلة", en: "Add to cart" },
  "cta.buy": { ar: "اشتري الآن", en: "Buy Now" },
  "cta.signin": { ar: "تسجيل الدخول", en: "Sign in" },
  "section.featured": { ar: "الأكثر مبيعاً", en: "Best Sellers" },
  "section.featuredSub": { ar: "اختياراتنا لإضاءة لا تُنسى", en: "Our picks for unforgettable lighting" },
  "section.categories": { ar: "تسوق حسب القسم", en: "Shop by Category" },
  "section.categoriesSub": { ar: "من الثريات الفاخرة إلى الإضاءة الذكية", en: "From statement chandeliers to smart lighting" },
  "section.lookbook": { ar: "إلهام لمساحتك", en: "Inspiration for your space" },
  "section.testimonials": { ar: "ماذا يقول عملاؤنا", en: "What our clients say" },
  "section.newsletter": { ar: "اشترك في النشرة", en: "Join the Newsletter" },
  "section.newsletterSub": { ar: "احصل على ١٠٪ خصم على أول طلب وكن أول من يعرف بالإصدارات الجديدة", en: "Get 10% off your first order and early access to new drops" },
  "newsletter.email": { ar: "بريدك الإلكتروني", en: "Your email" },
  "newsletter.cta": { ar: "اشترك", en: "Subscribe" },
  "newsletter.toast": { ar: "تم الاشتراك! تحقق من بريدك", en: "Subscribed! Check your inbox" },
  "stock.in": { ar: "متوفر", en: "In stock" },
  "stock.out": { ar: "نفذ المخزون", en: "Out of stock" },
  "filter.search": { ar: "البحث", en: "Search" },
  "filter.category": { ar: "القسم", en: "Category" },
  "filter.price": { ar: "السعر الأقصى", en: "Max price" },
  "filter.all": { ar: "كل المنتجات", en: "All products" },
  "shop.title": { ar: "كل المنتجات", en: "All Products" },
  "shop.sub": { ar: "تصفح مجموعتنا الكاملة من حلول الإضاءة", en: "Browse our full lighting collection" },
  "shop.empty": { ar: "لا توجد منتجات مطابقة", en: "No products match these filters" },
  "product.qty": { ar: "الكمية", en: "Quantity" },
  "product.warranty": { ar: "ضمان سنتين", en: "2-year warranty" },
  "product.shipping": { ar: "شحن مجاني لطلبات +٥٠٠", en: "Free shipping over 500" },
  "product.support": { ar: "دعم فني ٢٤/٧", en: "24/7 support" },
  "product.installation": { ar: "تركيب احترافي", en: "Professional install" },
  "about.title": { ar: "عن مشكاة", en: "About Mishkaah" },
  "about.lead": {
    ar: "مشكاة هي وجهتك الأولى لحلول الإضاءة الحديثة في المنطقة. نقدم تصاميم مدروسة تجمع بين الجمال والأداء.",
    en: "Mishkaah is your destination for modern lighting in the region — thoughtful designs that pair beauty with performance.",
  },
  "contact.title": { ar: "تواصل معنا", en: "Contact Us" },
  "contact.sub": { ar: "نحن هنا للمساعدة في اختيار الإضاءة المثالية لمساحتك", en: "We're here to help you find the perfect lighting for your space" },
  "contact.whatsapp": { ar: "واتساب", en: "WhatsApp" },
  "contact.email": { ar: "البريد", en: "Email" },
  "contact.phone": { ar: "الهاتف", en: "Phone" },
  "contact.address": { ar: "العنوان", en: "Address" },
  "footer.rights": { ar: "جميع الحقوق محفوظة", en: "All rights reserved" },
  "footer.tagline": { ar: "تصميم وإضاءة تنبض بالحياة", en: "Design and lighting that come alive" },
  "footer.explore": { ar: "استكشف", en: "Explore" },
  "footer.support": { ar: "الدعم", en: "Support" },
  "footer.legal": { ar: "قانوني", en: "Legal" },
  "footer.privacy": { ar: "سياسة الخصوصية", en: "Privacy" },
  "footer.terms": { ar: "الشروط والأحكام", en: "Terms" },
  "footer.returns": { ar: "الإرجاع", en: "Returns" },
  "stat.products": { ar: "منتج", en: "Products" },
  "stat.clients": { ar: "عميل سعيد", en: "Happy clients" },
  "stat.years": { ar: "سنوات خبرة", en: "Years experience" },
  "stat.cities": { ar: "مدن نخدمها", en: "Cities served" },
};

type Ctx = {
  lang: Lang;
  dir: "rtl" | "ltr";
  setLang: (l: Lang) => void;
  t: (key: keyof typeof dict | string) => string;
  pick: <T extends { ar?: string | null; en?: string | null }>(
    ar: string | null | undefined,
    en: string | null | undefined,
  ) => string;
};

const LangCtx = createContext<Ctx | null>(null);

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("ar");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = (localStorage.getItem("mishkaah_lang") as Lang | null) ?? "ar";
    setLangState(saved);
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  const setLang = (l: Lang) => {
    setLangState(l);
    if (typeof window !== "undefined") localStorage.setItem("mishkaah_lang", l);
  };

  const t = (key: string) => {
    const entry = dict[key];
    if (!entry) return key;
    return entry[lang] ?? entry.en ?? key;
  };

  const pick = (ar: string | null | undefined, en: string | null | undefined) => {
    if (lang === "ar") return ar || en || "";
    return en || ar || "";
  };

  return (
    <LangCtx.Provider value={{ lang, dir: lang === "ar" ? "rtl" : "ltr", setLang, t, pick }}>
      {children}
    </LangCtx.Provider>
  );
}

export function useLang() {
  const ctx = useContext(LangCtx);
  if (!ctx) throw new Error("useLang must be inside LangProvider");
  return ctx;
}
