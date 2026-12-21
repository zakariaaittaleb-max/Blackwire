"use client";

import { useState } from "react";
import { NO_NOTIFICATIONS, notificationError, type NotificationSettings } from "@/lib/admin/data";
import { Notice, ghostButton, input, primaryButton } from "./ui";
import type { AdminActions } from "./AdminApp";

/** Rubrique aléatoire et difficile à deviner : c'est elle qui protège le push (ntfy est public). */
function randomTopic(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return "blackwire-" + Array.from(bytes, (b) => b.toString(36).padStart(2, "0")).join("").slice(0, 20);
}

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative shrink-0 w-12 h-7 rounded-full transition-colors ${checked ? "bg-[#16171A]" : "bg-[#D0CCC0]"}`}
    >
      <span className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white transition-transform ${checked ? "translate-x-5" : ""}`} />
    </button>
  );
}

/**
 * Alertes à chaque nouveau lead : push sur le téléphone (application ntfy) et/ou e-mail d'alerte.
 * Les réglages sont lus par l'Edge Function blackwire-lead au moment de chaque envoi.
 */
export default function NotificationsView({ saved, actions }: { saved: NotificationSettings | null; actions: AdminActions }) {
  const current = saved ?? NO_NOTIFICATIONS;
  const [draft, setDraft] = useState<NotificationSettings>(current);
  const [busy, setBusy] = useState<"save" | "test" | null>(null);

  if (!saved) {
    return (
      <Notice tone="error">
        Les réglages d&apos;alerte ne sont pas disponibles pour le moment. Rechargez la page ; s&apos;ils restent indisponibles, la migration Supabase des alertes n&apos;est
        probablement pas encore appliquée.
      </Notice>
    );
  }

  const dirty = JSON.stringify(draft) !== JSON.stringify(current);
  const problem = notificationError(draft);
  const anyOn = current.push_enabled || current.email_enabled;
  const set = (patch: Partial<NotificationSettings>) => setDraft((d) => ({ ...d, ...patch }));

  const save = async () => {
    setBusy("save");
    const next = await actions.saveNotifications(draft);
    if (next) setDraft(next);
    setBusy(null);
  };
  const test = async () => {
    setBusy("test");
    await actions.testNotifications();
    setBusy(null);
  };

  return (
    <section aria-labelledby="alerts-title" className="max-w-3xl space-y-5">
      <div className="rounded-2xl border border-[#E4E0D6] bg-white p-5 sm:p-6">
        <h2 id="alerts-title" className="text-lg font-bold">
          Alertes de nouveau lead
        </h2>
        <p className="mt-2 text-[14px] text-[#5B5E66]">
          À chaque Radar rempli ou message de contact, vous êtes prévenu immédiatement. Le e-mail complet continue d&apos;être envoyé à l&apos;équipe : ces alertes s&apos;y ajoutent et ne
          contiennent ni téléphone ni e-mail du prospect.
        </p>
      </div>

      <div className="rounded-2xl border border-[#E4E0D6] bg-white p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="font-semibold">Notification sur le téléphone</h3>
            <p className="mt-1 text-[14px] text-[#5B5E66]">Un push sur l&apos;écran verrouillé, via l&apos;application gratuite ntfy (iPhone et Android).</p>
          </div>
          <Switch checked={draft.push_enabled} onChange={(v) => set({ push_enabled: v, push_topic: v && !draft.push_topic ? randomTopic() : draft.push_topic })} label="Notification sur le téléphone" />
        </div>
        {draft.push_enabled && (
          <div className="mt-4 space-y-3">
            <label className="block text-[13px] text-[#5B5E66]">
              <span className="block mb-1">Rubrique ntfy (gardez-la secrète)</span>
              <div className="flex flex-wrap gap-2">
                <input
                  value={draft.push_topic}
                  onChange={(e) => set({ push_topic: e.target.value.trim() })}
                  spellCheck={false}
                  autoCapitalize="none"
                  autoCorrect="off"
                  maxLength={64}
                  className={`${input} flex-1 min-w-[220px] font-mono`}
                />
                <button type="button" onClick={() => set({ push_topic: randomTopic() })} className={ghostButton}>
                  Générer
                </button>
              </div>
            </label>
            <ol className="list-decimal pl-5 text-[14px] text-[#16171A] space-y-1">
              <li>Installez l&apos;application <strong>ntfy</strong> sur votre téléphone.</li>
              <li>Appuyez sur « + » et abonnez-vous à la rubrique ci-dessus (serveur ntfy.sh par défaut).</li>
              <li>Enregistrez ici, puis envoyez une alerte de test.</li>
            </ol>
            <p className="text-[13px] text-[#5B5E66]">Toute personne qui connaît la rubrique peut lire les alertes : ne la partagez pas. Changez-la ici si elle fuite.</p>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-[#E4E0D6] bg-white p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="font-semibold">E-mail d&apos;alerte</h3>
            <p className="mt-1 text-[14px] text-[#5B5E66]">Un court message avec le nom, le score et un lien vers l&apos;admin, à l&apos;adresse de votre choix.</p>
          </div>
          <Switch checked={draft.email_enabled} onChange={(v) => set({ email_enabled: v })} label="E-mail d'alerte" />
        </div>
        {draft.email_enabled && (
          <label className="block mt-4 text-[13px] text-[#5B5E66]">
            <span className="block mb-1">Adresse qui reçoit l&apos;alerte</span>
            <input type="email" value={draft.email_to} onChange={(e) => set({ email_to: e.target.value })} maxLength={120} autoComplete="email" className={input} />
          </label>
        )}
      </div>

      {dirty && problem && <Notice tone="error">{problem}</Notice>}

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={save} disabled={!dirty || !!problem || busy !== null} className={`${primaryButton} disabled:opacity-50 disabled:cursor-not-allowed`}>
          {busy === "save" ? "Enregistrement…" : "Enregistrer"}
        </button>
        <button type="button" onClick={test} disabled={dirty || !anyOn || busy !== null} className={`${ghostButton} disabled:opacity-50 disabled:cursor-not-allowed`}>
          {busy === "test" ? "Envoi…" : "Envoyer une alerte de test"}
        </button>
        {dirty ? (
          <span className="text-[13px] text-[#5B5E66]">Modifications non enregistrées</span>
        ) : (
          <span className="text-[13px] text-[#5B5E66]">{anyOn ? "Alertes actives." : "Aucune alerte active."}</span>
        )}
      </div>
    </section>
  );
}
