"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/utils";

const FAQS = [
  {
    question: "Have you built your Facebook reputation?",
    answer:
      "Keep the Page and Messenger trust you already earned. Connect an AI assistant that answers guests from your rates, terms, and FAQ, then books into your own resort on this platform.",
  },
  {
    question: "Is Umaykan a guest marketplace?",
    answer:
      "No. Guests do not shop across other properties here. Each client gets a public page under their own slug, with rates, terms, payment QR, and confirmation links.",
  },
  {
    question: "Who is this for?",
    answer:
      "Philippine home resort and private-pool owners (for now) who already sell stays on Facebook and need ops for boards, deposits, pricelists, and guest confirmation.",
  },
  {
    question: "Can I use the platform when I am just starting?",
    answer: "Yes, we help you streamline your operations.",
  },
  {
    question: "What does my public page include?",
    answer:
      "Stay photos and carousels, weekday and weekend rates, house terms, your payment QR, and a book flow that waits until you confirm the deposit.",
  },
  {
    question: "How does the AI assistant fit in?",
    answer:
      "You set voice on how you want to approach and talk to customers. Provide knowledge that you want your assistant to know about your operations. The assistant stays on booking topics using your live rates and FAQ. Make-ready APIs and webhooks connect Messenger when you are ready to go live.",
  },
  {
    question: "When is a stay actually reserved?",
    answer:
      "After the guest accepts your terms and pays via your QR, the hold sits in Inquiry until you confirm the deposit. Then Umaykan issues the confirmation link and ledger line.",
  },
] as const;

export function HomeFaq() {
  const baseId = useId();
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className="mt-8 divide-y divide-border/70 rounded-2xl border border-border/70 bg-card">
      {FAQS.map((item, index) => {
        const panelId = `${baseId}-panel-${index}`;
        const buttonId = `${baseId}-button-${index}`;
        const isOpen = open === index;
        return (
          <div key={item.question} className="px-5 sm:px-6">
            <h3>
              <button
                id={buttonId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                className="flex w-full items-start justify-between gap-4 py-5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-umay-lagoon focus-visible:ring-offset-2"
                onClick={() => setOpen(isOpen ? null : index)}
              >
                <span className="font-heading text-lg text-accent-foreground sm:text-xl">
                  {item.question}
                </span>
                <span
                  aria-hidden
                  className={cn(
                    "mt-1 inline-flex size-7 shrink-0 items-center justify-center rounded-full border border-border/80 text-sm text-muted-foreground transition",
                    isOpen && "bg-umay-lagoon-deep text-white border-umay-lagoon-deep",
                  )}
                >
                  {isOpen ? "−" : "+"}
                </span>
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              hidden={!isOpen}
              className="pb-5"
            >
              <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                {item.answer}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
