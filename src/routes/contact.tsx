import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Phone, Mail, MapPin, MessageCircle, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLang } from "@/lib/i18n";
import { toast } from "sonner";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — Mishkaah · مشكاة" },
      { name: "description", content: "Get in touch with the Mishkaah team. WhatsApp, email, phone — we're here to help." },
      { property: "og:title", content: "Contact Mishkaah" },
      { property: "og:description", content: "We're here to help you find the perfect lighting." },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  const { t, lang } = useLang();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  return (
    <main className="max-w-6xl mx-auto px-6 py-16">
      <header className="text-center max-w-2xl mx-auto">
        <span className="text-[10px] uppercase tracking-[0.4em] text-primary">{t("nav.contact")}</span>
        <h1 className="font-display text-5xl md:text-6xl font-bold mt-4">{t("contact.title")}</h1>
        <p className="text-muted-foreground mt-4">{t("contact.sub")}</p>
      </header>

      <div className="grid lg:grid-cols-[1fr_1.2fr] gap-10 mt-16">
        {/* Contact info */}
        <div className="space-y-4">
          {[
            { I: MessageCircle, l: "WhatsApp", v: "+20 010 3442 1186", href: "https://wa.me/2001034421186", color: "bg-[#25D366]" },
            { I: Phone, l: t("contact.phone"), v: "+20 010 3442 1186", href: "tel:+2001034421186", color: "bg-primary" },
            { I: Mail, l: t("contact.email"), v: "albelehix@gmail.com", href: "mailto:albelehix@gmail.com", color: "bg-primary" },
            { I: MapPin, l: t("contact.address"), v: lang === "ar" ? "القاهرة، مصر" : "Cairo, Egypt", href: "#", color: "bg-primary" },
          ].map((c) => (
            <a
              key={c.l}
              href={c.href}
              target={c.href.startsWith("http") ? "_blank" : undefined}
              rel="noreferrer"
              className="flex items-center gap-4 bg-card border border-border rounded-2xl p-5 hover:border-primary/40 transition group"
            >
              <div className={`size-12 ${c.color} rounded-full grid place-items-center text-white shrink-0`}>
                <c.I className="size-5" />
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{c.l}</div>
                <div className="font-bold mt-0.5 group-hover:text-primary transition">{c.v}</div>
              </div>
            </a>
          ))}
        </div>

        {/* Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const subject = encodeURIComponent(`Mishkaah message from ${name}`);
            const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\n\n${message}`);
            window.location.href = `mailto:albelehix@gmail.com?subject=${subject}&body=${body}`;
            toast.success(lang === "ar" ? "تم إرسال رسالتك. سنعود إليك قريباً." : "Message sent — we'll be in touch soon.");
            setName(""); setEmail(""); setMessage("");
          }}
          className="bg-card border border-border rounded-3xl p-8 space-y-4"
        >
          <h2 className="font-display text-2xl font-bold">{lang === "ar" ? "أرسل رسالة" : "Send a message"}</h2>
          <Input
            required
            placeholder={lang === "ar" ? "الاسم" : "Name"}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="h-12 rounded-xl"
          />
          <Input
            required
            type="email"
            placeholder={lang === "ar" ? "البريد الإلكتروني" : "Email"}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-12 rounded-xl"
          />
          <textarea
            required
            rows={5}
            placeholder={lang === "ar" ? "رسالتك..." : "Your message..."}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full bg-background border border-border rounded-xl p-3 text-sm focus:border-primary focus:outline-none"
          />
          <Button type="submit" size="lg" className="w-full h-12 rounded-full font-bold">
            <Send className="size-4 me-2" />
            {lang === "ar" ? "إرسال" : "Send message"}
          </Button>
        </form>
      </div>
    </main>
  );
}
