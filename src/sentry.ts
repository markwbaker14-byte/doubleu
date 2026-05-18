import * as Sentry from "@sentry/react";

export function initSentry() {
  const dsn = import.meta.env.VITE_SENTRY_DSN;
  if (!dsn) return; // no-op in dev / preview
  Sentry.init({
    dsn,
    sendDefaultPii: false,
    tracesSampleRate: 0,
    beforeSend(event) {
      // PII scrub: strip user IPs (CF already strips IPs at the edge; belt + braces)
      if (event.user) delete event.user.ip_address;
      return event;
    },
  });
}
