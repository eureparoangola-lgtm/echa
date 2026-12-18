import { BUSINESS } from "./business.ts";

/** Link that opens a WhatsApp chat with E.CHABANGO, with the text pre-filled. */
export function whatsappLink(text: string): string {
  return whatsappTo(BUSINESS.whatsapp, text);
}

/** Link that opens a WhatsApp chat with any number (digits only, with country code). */
export function whatsappTo(phone: string, text: string): string {
  return `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
}
