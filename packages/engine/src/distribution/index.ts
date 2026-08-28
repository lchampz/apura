import type { Edition } from "../types/index.js";

/** Distribution channels export — WhatsApp text and widget feed stub. */
export function buildDistributionPayload(edition: Edition): {
  whatsappText: string;
  widgetFeed: { title: string; acts: number };
} {
  const title = `Apura — ${edition.territory_id} ${edition.date}`;
  return {
    whatsappText: `${title}: ${edition.atos.length} act(s) under review.`,
    widgetFeed: { title, acts: edition.atos.length },
  };
}
