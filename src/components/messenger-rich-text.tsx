import { parseMessengerBold } from "@/lib/bot-message-format";

/** Render Messenger-style *bold* the same way the chat thread would. */
export function MessengerRichText({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const parts = parseMessengerBold(text);
  return (
    <p className={className ?? "whitespace-pre-wrap"}>
      {parts.map((part, i) =>
        part.type === "bold" ? (
          <strong key={i} className="font-semibold">
            {part.value}
          </strong>
        ) : (
          <span key={i}>{part.value}</span>
        ),
      )}
    </p>
  );
}
