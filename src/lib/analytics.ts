type Event = "photo_upload" | "sketch_ready" | "email_confirmed" | "model_ready" | "begin_checkout" | "purchase" | "inquiry";
/** Udalosti z návrhu merania. GA4 a Meta Pixel sa pripájajú až po súhlase s cookies. */
export function track(event: Event, data: Record<string, unknown> = {}) {
  if (typeof window === "undefined") return;
  const w = window as unknown as { dataLayer?: unknown[] };
  (w.dataLayer ??= []).push({ event, ...data });
}
