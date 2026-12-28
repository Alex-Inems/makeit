"use client";

import { useEffect, useRef, useState } from "react";
import { whatsappHref } from "@/lib/storefront/model";

type ChatMessage = {
  id: string;
  from: "support" | "me";
  text: string;
  at: string;
};

const STORAGE_KEY = "yangaa-support-chat";
const SUPPORT_PHONE = process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP || "";

const TOPICS = [
  { label: "Wallet & payouts", text: "I need help with my wallet and payouts." },
  { label: "Add a product", text: "I need help adding a product." },
  { label: "Store setup", text: "I need help setting up my store." },
  { label: "Orders", text: "I need help with an order." },
] as const;

function nowLabel() {
  return new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function greeting(at = ""): ChatMessage {
  return {
    id: "hello",
    from: "support",
    text: "Hi, welcome to Yangaa Support. How can we help you today?",
    at,
  };
}

function messageId(prefix: string) {
  return `${prefix}-${crypto.randomUUID()}`;
}

function replyFor(text: string) {
  const value = text.toLowerCase();
  if (value.includes("wallet") || value.includes("payout") || value.includes("withdraw")) {
    return "Open Wallet & Payouts to see your available balance, payouts, and bank details. If a payout is late, send the amount and date here and we will check it.";
  }
  if (value.includes("product") || value.includes("category")) {
    return "Go to Products, then Add Product. Pick the product type, fill in the details, and publish. If a field is missing, tell us the product type and we will walk you through it.";
  }
  if (value.includes("store") || value.includes("setup") || value.includes("template")) {
    return "Store setup lives in Settings. You can change the store name, template, delivery, and support channels there. Tell us what you want to change.";
  }
  if (value.includes("order") || value.includes("sale") || value.includes("customer")) {
    return "Sales and Orders show every payment. Open the order to see the buyer, items, and fulfilment. Send the order number if something looks wrong.";
  }
  return "Thanks, we have your message. A Yangaa support person will reply here. You can also send the store name and what you were trying to do.";
}

function readThread(): ChatMessage[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as ChatMessage[]) : null;
    if (Array.isArray(parsed) && parsed.length) return parsed;
  } catch {
    /* start a fresh thread */
  }
  return [greeting()];
}

export function SupportWidget() {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([greeting()]);
  const endRef = useRef<HTMLDivElement>(null);
  const whatsapp = whatsappHref(SUPPORT_PHONE, draft.trim() || "Hello Yangaa Support, I need help with my dashboard.");

  useEffect(() => {
    const thread = readThread();
    setMessages(thread[0]?.id === "hello" && !thread[0].at ? [{ ...thread[0], at: nowLabel() }, ...thread.slice(1)] : thread);
  }, []);

  useEffect(() => {
    function openSupport() {
      setOpen(true);
    }
    window.addEventListener("yangaa-support-open", openSupport);
    return () => window.removeEventListener("yangaa-support-open", openSupport);
  }, []);

  useEffect(() => {
    if (!open) return;
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages, open]);

  function save(next: ChatMessage[]) {
    setMessages(next);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }

  function send(text: string) {
    const body = text.trim();
    if (!body) return;
    const mine: ChatMessage = { id: messageId("me"), from: "me", text: body, at: nowLabel() };
    const next = [...messages, mine];
    save(next);
    setDraft("");
    window.setTimeout(() => {
      const reply: ChatMessage = { id: messageId("support"), from: "support", text: replyFor(body), at: nowLabel() };
      setMessages((current) => {
        const updated = [...current, reply];
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        return updated;
      });
    }, 500);
  }

  return (
    <div className="pointer-events-none fixed right-3 bottom-[calc(5.4rem+env(safe-area-inset-bottom,0px))] z-[60] flex flex-col items-end gap-3 md:right-5 md:bottom-5">
      {open ? (
        <section
          className="pointer-events-auto flex h-[min(32rem,calc(100svh-9.5rem))] w-[min(22.5rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl bg-white shadow-[0_12px_40px_rgba(16,24,40,.28)] md:h-[min(34rem,calc(100svh-6.5rem))]"
          aria-label="Yangaa Support"
        >
          <header className="flex items-center gap-3 bg-[#008069] px-3 py-3 text-white">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/15 text-[15px] font-semibold">Y</span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold leading-tight">Yangaa Support</span>
              <span className="block text-[12px] text-white/85">Typically replies in a few minutes</span>
            </span>
            <button
              type="button"
              className="grid size-9 place-items-center rounded-full text-white hover:bg-white/10"
              aria-label="Close support chat"
              onClick={() => setOpen(false)}
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </header>
          <div className="min-h-0 flex-1 space-y-2 overflow-y-auto bg-[#efeae2] px-3 py-3">
            <p className="mx-auto w-fit rounded-md bg-[#fff5c4] px-2 py-1 text-center text-[11px] text-[#54656f]">
              Messages stay on this device
            </p>
            {messages.map((message) => (
              <div key={message.id} className={`flex ${message.from === "me" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] rounded-lg px-2.5 py-1.5 text-[13.5px] leading-snug shadow-[0_1px_0.5px_rgba(11,20,26,.13)] ${
                    message.from === "me" ? "rounded-tr-none bg-[#d9fdd3] text-[#111b21]" : "rounded-tl-none bg-white text-[#111b21]"
                  }`}
                >
                  <p>{message.text}</p>
                  <p className="mt-0.5 text-right text-[10px] text-[#667781]">{message.at}</p>
                </div>
              </div>
            ))}
            <div ref={endRef} />
          </div>
          <div className="flex flex-wrap gap-1.5 border-t border-[#e9edef] bg-[#f0f2f5] px-3 py-2">
            {TOPICS.map((topic) => (
              <button
                key={topic.label}
                type="button"
                className="rounded-full bg-white px-2.5 py-1 text-[12px] font-medium text-[#008069] shadow-[0_1px_1px_rgba(11,20,26,.08)]"
                onClick={() => send(topic.text)}
              >
                {topic.label}
              </button>
            ))}
          </div>
          <form
            className="flex items-end gap-2 bg-[#f0f2f5] px-2 py-2"
            onSubmit={(event) => {
              event.preventDefault();
              send(draft);
            }}
          >
            <label className="sr-only" htmlFor="yangaa-support-message">
              Message
            </label>
            <textarea
              id="yangaa-support-message"
              rows={1}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  send(draft);
                }
              }}
              placeholder="Type a message"
              className="max-h-24 min-h-11 flex-1 resize-none rounded-3xl border-0 bg-white px-4 py-2.5 text-[15px] text-[#111b21] outline-none"
            />
            <button
              type="submit"
              className="grid size-11 shrink-0 place-items-center rounded-full bg-[#008069] text-white disabled:opacity-50"
              aria-label="Send message"
              disabled={!draft.trim()}
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden>
                <path d="M3.4 20.6 21 12 3.4 3.4 3.4 10l12.6 2-12.6 2z" />
              </svg>
            </button>
          </form>
          {whatsapp ? (
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 items-center justify-center gap-2 bg-[#25D366] px-3 text-[14px] font-semibold text-[#052e16]"
            >
              Continue on WhatsApp
            </a>
          ) : null}
        </section>
      ) : null}
      <button
        type="button"
        className="pointer-events-auto grid size-14 place-items-center rounded-full bg-[#25D366] text-white shadow-[0_8px_20px_rgba(37,211,102,.45)]"
        aria-label={open ? "Close support chat" : "Open support chat"}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? (
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" className="h-7 w-7 fill-current" aria-hidden>
            <path d="M12.04 2C6.58 2 2.15 6.4 2.15 11.83c0 1.74.46 3.45 1.35 4.95L2 22l5.38-1.4a10.1 10.1 0 0 0 4.66 1.12h.01c5.46 0 9.89-4.4 9.89-9.84C21.94 6.4 17.5 2 12.04 2Zm5.75 14.16c-.24.68-1.4 1.3-1.94 1.38-.5.07-1.12.1-1.81-.11-.42-.13-.95-.31-1.64-.61-2.89-1.25-4.77-4.16-4.92-4.35-.14-.2-1.18-1.57-1.18-3 0-1.42.75-2.12 1.01-2.41.27-.29.58-.36.78-.36h.56c.18 0 .42-.07.66.5.24.58.82 2 .89 2.15.07.14.12.31.02.5-.1.2-.14.31-.28.48-.14.16-.3.36-.42.49-.14.14-.29.29-.12.56.16.27.73 1.2 1.56 1.95 1.08.96 1.98 1.26 2.26 1.4.27.14.43.12.59-.07.16-.2.68-.79.86-1.06.18-.27.36-.22.61-.13.24.09 1.54.73 1.8.86.27.14.44.2.51.31.07.1.07.62-.17 1.3Z" />
          </svg>
        )}
      </button>
    </div>
  );
}
