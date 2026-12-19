import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["pt", "en"],
  defaultLocale: "pt",
  localePrefix: "as-needed",
  // Portuguese always, unless the visitor picks English (the /en address). The browser language is ignored.
  localeDetection: false,
});
