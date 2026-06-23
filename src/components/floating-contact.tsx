import { MessageCircle } from "lucide-react";
import { useLang } from "@/lib/i18n";

const WHATSAPP = "2001034421186";
const MESSENGER = "Mishkaah99";

export function FloatingContact() {
  const { lang } = useLang();
  const msg =
    lang === "ar"
      ? "هلا، أرغب في الاستفسار عن منتج من مشكاة"
      : "Hi, I'd like to ask about a Mishkaah product";
  const enc = encodeURIComponent(msg);
  const side = lang === "ar" ? "left-4" : "right-4";

  return (
    <div className={`fixed bottom-6 ${side} z-50 flex flex-col gap-3`}>
      <a
        href={`https://wa.me/${WHATSAPP}?text=${enc}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="WhatsApp"
        className="size-14 rounded-full bg-[#25D366] text-white grid place-items-center shadow-lg shadow-black/40 hover:scale-110 transition-transform"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" className="size-7">
          <path d="M17.6 6.32A7.85 7.85 0 0 0 12.05 4a7.94 7.94 0 0 0-6.88 11.9L4 20l4.22-1.11a7.93 7.93 0 0 0 3.82.97h.01a7.94 7.94 0 0 0 5.55-13.54zM12.05 18.5a6.6 6.6 0 0 1-3.36-.92l-.24-.14-2.5.66.67-2.44-.16-.25a6.6 6.6 0 1 1 5.59 3.09zm3.62-4.94c-.2-.1-1.17-.58-1.35-.64-.18-.07-.31-.1-.45.1s-.51.64-.62.77c-.12.13-.23.15-.43.05-.2-.1-.84-.31-1.6-.99-.59-.53-.99-1.18-1.1-1.38-.12-.2-.01-.31.09-.4.09-.09.2-.23.3-.35.1-.12.13-.2.2-.33.07-.13.03-.25-.02-.35-.05-.1-.45-1.09-.62-1.49-.16-.39-.33-.34-.45-.34l-.39-.01a.75.75 0 0 0-.54.25c-.18.2-.7.69-.7 1.67 0 .98.71 1.93.82 2.07.1.13 1.4 2.14 3.39 3 .47.21.84.33 1.13.42.47.15.9.13 1.24.08.38-.06 1.17-.48 1.33-.94.16-.46.16-.85.12-.94-.05-.08-.18-.13-.38-.23z"/>
        </svg>
      </a>
      <a
        href={`https://m.me/${MESSENGER}?text=${enc}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Messenger"
        className="size-14 rounded-full bg-gradient-to-br from-[#00B2FF] to-[#006AFF] text-white grid place-items-center shadow-lg shadow-black/40 hover:scale-110 transition-transform"
      >
        <MessageCircle className="size-7" />
      </a>
    </div>
  );
}
