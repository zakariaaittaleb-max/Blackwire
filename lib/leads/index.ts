/**
 * Transmission d'un lead à l'Edge Function Supabase « blackwire-lead », qui l'enregistre,
 * l'envoie par e-mail et crée la piste Odoo (voir supabase/functions/blackwire-lead).
 * Le site ne détient aucun secret : seule la clé publique (publishable) est utilisée.
 */
import type { LeadPayload } from "../../supabase/functions/blackwire-lead/render.ts";

export type { LeadPayload, RadarSummary } from "../../supabase/functions/blackwire-lead/render.ts";

export interface LeadOutcome {
  stored: boolean;
  delivered: boolean;
  crm: boolean;
  /** Au moins un canal a reçu le lead. */
  received: boolean;
}

// Valeurs publiques par conception (clé « publishable ») ; surchargeables par l'environnement.
const SUPABASE_URL = "https://mzqleykmqbotbmwbgfpb.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_P_7no3R1V7BmqgBPZYbRag_EpUTwAHy";

const NOT_RECEIVED: LeadOutcome = { stored: false, delivered: false, crm: false, received: false };

/** Adresse et clé publique Supabase, surchargeables par l'environnement. */
export function supabaseConfig() {
  return {
    url: (process.env.SUPABASE_URL || SUPABASE_URL).replace(/\/+$/, ""),
    key: process.env.SUPABASE_PUBLISHABLE_KEY || SUPABASE_PUBLISHABLE_KEY,
  };
}

export async function processLead(payload: LeadPayload): Promise<LeadOutcome> {
  const { url, key } = supabaseConfig();
  try {
    const res = await fetch(`${url}/functions/v1/blackwire-lead`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: key },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(25000),
      cache: "no-store",
    });
    const data = (await res.json().catch(() => null)) as Partial<LeadOutcome> | null;
    if (!res.ok || !data) {
      console.error(`[leads] blackwire-lead : HTTP ${res.status}`, data);
      return NOT_RECEIVED;
    }
    return {
      stored: data.stored === true,
      delivered: data.delivered === true,
      crm: data.crm === true,
      received: data.received === true,
    };
  } catch (e) {
    console.error("[leads] blackwire-lead injoignable :", e instanceof Error ? e.message : e);
    return NOT_RECEIVED;
  }
}
