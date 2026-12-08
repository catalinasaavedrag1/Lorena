"use client";

import { History, ImagePlus, MessageSquarePlus, Send, SlidersHorizontal, Store } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { AdvisorContext, AdvisorConversation, AdvisorMessage, PhotoRef } from "@/domain";
import { MediaImage } from "@/components/art/media-image";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/dialog";
import { Badge, Notice, Skeleton } from "@/components/ui/feedback";
import { Textarea } from "@/components/ui/field";
import { PhotoUploader } from "@/components/ui/photo-uploader";
import { toast } from "@/components/ui/toast";
import { ROOM_TYPE_LABELS } from "@/data/vocabulary";
import { useCurrentCustomer, useHydrated, useQuery } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { formatDateTime, plural } from "@/lib/format";
import { BUDGET_LABELS, sendAdvisorMessage, startConversation, updateAdvisorContext } from "@/services/advisor";
import { ADVISOR_NOTICE, EMPTY_CONTEXT, SUGGESTED_PROMPTS, composeAdvisorMessage, conversationsFor, extraTips, splitAdvisorMessage, type HomeFlags } from "./advisor-rules";
import { ContextPanel } from "./context-panel";
import { RecommendationView } from "./recommendation-view";

const GREETING = "Hola. Cuéntame qué espacio quieres renovar, qué te gustaría lograr y si tienes mascotas o niños. Responderé con sugerencias del catálogo.";

function contextSummary(c: AdvisorContext, flags: HomeFlags): string[] {
  return [
    c.room && ROOM_TYPE_LABELS[c.room],
    ...c.styles,
    ...c.colors,
    c.budget && BUDGET_LABELS[c.budget],
    flags.pets && "Mascotas",
    flags.kids && "Niños",
  ].filter((x): x is string => !!x);
}

/** Asesor de decoración DEMOSTRATIVO: reglas sobre el catálogo, sin IA ni análisis de fotos. */
export function AdvisorPage() {
  const hydrated = useHydrated();
  const customer = useCurrentCustomer();
  const customerId = customer?.id;
  const conversations = useQuery((db) => (hydrated ? conversationsFor(db, customerId) : []), [hydrated, customerId]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const active = conversations.find((c) => c.id === activeId) ?? null;
  const [draft, setDraft] = useState<AdvisorContext>(EMPTY_CONTEXT);
  const [flags, setFlags] = useState<HomeFlags>({ pets: false, kids: false });
  const [sheet, setSheet] = useState<"context" | "history" | null>(null);
  const context = active?.context ?? draft;

  const setContext = (c: AdvisorContext) => {
    if (active) updateAdvisorContext(active.id, c);
    else setDraft(c);
  };

  const openConversation = (id: string | null) => {
    if (id === null && active) setDraft(active.context);
    setActiveId(id);
    setSheet(null);
  };

  const summary = contextSummary(context, flags);
  const panel = (prefix: string) => <ContextPanel idPrefix={prefix} context={context} onChange={setContext} flags={flags} onFlags={setFlags} preferences={customer?.preferences} />;
  const history = <ConversationList conversations={conversations} activeId={active?.id ?? null} hydrated={hydrated} onOpen={openConversation} signedIn={!!customerId} />;

  return (
    <div className="container-page pb-16">
      <PageHeader
        eyebrow="Asesoría (demo)"
        title="Asesor de decoración"
        breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Asesor" }]}
        description="Cuéntale qué espacio quieres renovar y recibe ideas del catálogo: productos, telas, paletas y confecciones a medida."
      />
      <Notice tone="demo" title="Asesor demostrativo" className="mb-8">
        {ADVISOR_NOTICE}
      </Notice>

      <div className="grid gap-10 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <aside className="hidden space-y-10 lg:block" aria-label="Contexto y conversaciones">
          <section aria-labelledby="adv-history">
            <h2 id="adv-history" className="eyebrow mb-3">
              Conversaciones
            </h2>
            {history}
          </section>
          <section aria-labelledby="adv-context">
            <h2 id="adv-context" className="eyebrow mb-3">
              Tu espacio
            </h2>
            {panel("ctx-desktop")}
          </section>
        </aside>

        <div className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center gap-2 lg:hidden">
            <Button variant="secondary" size="sm" onClick={() => setSheet("context")}>
              <SlidersHorizontal aria-hidden /> Tu espacio{summary.length > 0 && ` (${summary.length})`}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setSheet("history")}>
              <History aria-hidden /> Conversaciones{hydrated && conversations.length > 0 && ` (${conversations.length})`}
            </Button>
          </div>
          <Chat conversation={active} context={context} flags={flags} summary={summary} customerId={customerId} hydrated={hydrated} onStarted={setActiveId} onNew={() => openConversation(null)} />
        </div>
      </div>

      <Sheet open={sheet === "context"} onOpenChange={(o) => !o && setSheet(null)} title="Tu espacio" description="Afina las sugerencias del asesor." side="bottom">
        {panel("ctx-mobile")}
      </Sheet>
      <Sheet open={sheet === "history"} onOpenChange={(o) => !o && setSheet(null)} title="Conversaciones" side="bottom">
        {history}
      </Sheet>
    </div>
  );
}

function ConversationList({ conversations, activeId, hydrated, onOpen, signedIn }: { conversations: AdvisorConversation[]; activeId: string | null; hydrated: boolean; onOpen: (id: string | null) => void; signedIn: boolean }) {
  if (!hydrated)
    return (
      <div className="space-y-2" aria-busy="true">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  return (
    <div className="space-y-3">
      <Button variant="secondary" size="sm" block onClick={() => onOpen(null)} disabled={activeId === null}>
        <MessageSquarePlus aria-hidden /> Nueva conversación
      </Button>
      {conversations.length === 0 ? (
        <p className="text-[13px] text-ink-soft">{signedIn ? "Aún no tienes conversaciones guardadas." : "Tus conversaciones se guardan en este navegador."}</p>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {conversations.map((c) => {
            const lastUser = [...c.messages].reverse().find((m) => m.role === "user");
            return (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => onOpen(c.id)}
                  aria-current={c.id === activeId ? "true" : undefined}
                  className={cn("block w-full cursor-pointer py-2.5 text-left transition-colors hover:text-olive-deep", c.id === activeId && "text-olive-deep")}
                >
                  <span className="block text-sm font-medium">{c.title}</span>
                  {lastUser && <span className="block truncate text-[12.5px] text-ink-soft">{splitAdvisorMessage(lastUser.text).body}</span>}
                  <span className="block text-[12px] text-ink-faint">
                    {formatDateTime(c.updatedAt)} · {plural(c.messages.length, "mensaje")}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Chat({
  conversation,
  context,
  flags,
  summary,
  customerId,
  hydrated,
  onStarted,
  onNew,
}: {
  conversation: AdvisorConversation | null;
  context: AdvisorContext;
  flags: HomeFlags;
  summary: string[];
  customerId?: string;
  hydrated: boolean;
  onStarted: (id: string) => void;
  onNew: () => void;
}) {
  const [text, setText] = useState("");
  const [photos, setPhotos] = useState<PhotoRef[]>([]);
  const [showPhotos, setShowPhotos] = useState(false);
  // Conversación que espera respuesta (el indicador solo se muestra en ella).
  const [pendingId, setPendingId] = useState<string | null>(null);
  const logRef = useRef<HTMLOListElement>(null);
  const messages = conversation?.messages ?? [];
  const count = messages.length;
  const convId = conversation?.id ?? null;
  const pending = pendingId !== null && pendingId === convId;
  const seen = useRef<{ id: string | null; count: number }>({ id: convId, count });
  const started = useRef<string | null>(null);

  // Lleva a la vista el último mensaje cuando llega uno nuevo (no al abrir otra conversación).
  useEffect(() => {
    const prev = seen.current;
    if (count > prev.count && (prev.id === convId || started.current === convId)) {
      const last = logRef.current?.lastElementChild as HTMLElement | null;
      last?.scrollIntoView?.({ behavior: "smooth", block: "start" });
    }
    seen.current = { id: convId, count };
  }, [convId, count]);

  async function send(raw: string) {
    if (pendingId) return;
    const body = composeAdvisorMessage(raw, flags, photos.length > 0);
    if (!body) return;
    let id = conversation?.id;
    if (!id) {
      id = startConversation(context, customerId).id;
      started.current = id;
      onStarted(id);
    }
    const attachments = photos.map((p) => ({ mediaId: p.mediaId, name: p.name }));
    setText("");
    setPhotos([]);
    setShowPhotos(false);
    setPendingId(id);
    try {
      await sendAdvisorMessage(id, body, attachments);
    } catch {
      toast.error("No pudimos enviar tu mensaje", "Inténtalo nuevamente.");
    } finally {
      setPendingId(null);
    }
  }

  const userCount = messages.filter((m) => m.role === "user").length;
  const shown: AdvisorMessage[] = conversation ? messages : [{ id: "greeting", role: "assistant", text: GREETING, at: "", demo: true }];

  return (
    <section aria-label="Conversación con el asesor" className="flex flex-col">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-line pb-4">
        <div>
          <h2 className="text-heading font-serif">{conversation?.title ?? "Nueva asesoría"}</h2>
          <p className="mt-1 text-[13px] text-ink-soft">{summary.length ? `Contexto: ${summary.join(" · ")}` : "Sin contexto definido: puedes ajustarlo en «Tu espacio»."}</p>
        </div>
        {conversation && (
          <Button variant="ghost" size="sm" onClick={onNew}>
            <MessageSquarePlus aria-hidden /> Nueva conversación
          </Button>
        )}
      </div>

      <div role="log" aria-live="polite" aria-label="Mensajes">
        <ol ref={logRef} className="space-y-8">
          {shown.map((m, i) => (
            <MessageItem key={m.id} message={m} previous={shown[i - 1]} />
          ))}
        </ol>
      </div>
      {pending && (
        <p role="status" className="mt-6 flex items-center gap-2 text-sm text-ink-soft">
          <span className="flex gap-1" aria-hidden>
            <span className="size-1.5 animate-bounce rounded-full bg-ink-soft [animation-delay:-0.2s]" />
            <span className="size-1.5 animate-bounce rounded-full bg-ink-soft [animation-delay:-0.1s]" />
            <span className="size-1.5 animate-bounce rounded-full bg-ink-soft" />
          </span>
          El asesor está escribiendo…
        </p>
      )}

      {userCount === 0 && !pending && (
        <div className="mt-6">
          <p className="mb-2 text-[13px] text-ink-soft">Para empezar, prueba con:</p>
          <ul className="flex flex-wrap gap-2">
            {SUGGESTED_PROMPTS.map((p) => (
              <li key={p}>
                <button type="button" disabled={!hydrated || !!pendingId} onClick={() => send(p)} className="cursor-pointer rounded-full border border-line-strong bg-surface px-3 py-1.5 text-left text-[13px] text-ink transition-colors hover:border-ink disabled:cursor-wait disabled:opacity-60">
                  {p}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <form
        className="sticky bottom-0 z-10 mt-8 border-t border-line bg-canvas/95 pt-4 pb-4 backdrop-blur"
        onSubmit={(e) => {
          e.preventDefault();
          void send(text);
        }}
      >
        {showPhotos && (
          <div className="mb-3 max-w-lg">
            <PhotoUploader value={photos} onChange={setPhotos} maxExtra={3} label="Fotos de tu espacio (opcional)" />
            <p className="mt-2 text-[12.5px] text-ink-soft">Importante: el asesor demostrativo no analiza las fotos; solo quedan adjuntas a la conversación.</p>
          </div>
        )}
        <label htmlFor="advisor-input" className="sr-only">
          Escribe tu mensaje
        </label>
        <div className="flex items-end gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-expanded={showPhotos}
            className="h-11 shrink-0 px-2.5"
            onClick={() => setShowPhotos((v) => !v)}
            aria-label={showPhotos ? "Ocultar fotos" : "Adjuntar fotos"}
          >
            <ImagePlus aria-hidden />
            {photos.length > 0 && <span className="tabular-nums">{photos.length}</span>}
          </Button>
          <Textarea
            id="advisor-input"
            rows={2}
            value={text}
            maxLength={600}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void send(text);
              }
            }}
            placeholder="Ej.: Quiero renovar el living con tonos tierra; tengo un gato."
            className="min-h-11 flex-1 resize-none"
          />
          <Button type="submit" className="h-11 shrink-0" loading={pending} disabled={!hydrated || !!pendingId || (!text.trim() && photos.length === 0)}>
            <Send aria-hidden />
            <span className="max-sm:sr-only">Enviar</span>
          </Button>
        </div>
        <p className="mt-2 text-[12px] text-ink-faint max-sm:hidden">Enter para enviar · Shift + Enter para nueva línea. Las sugerencias son demostrativas y se basan en reglas sobre el catálogo.</p>
      </form>
    </section>
  );
}

function MessageItem({ message, previous }: { message: AdvisorMessage; previous?: AdvisorMessage }) {
  if (message.role === "user") {
    const { body, context } = splitAdvisorMessage(message.text);
    return (
      <li className="flex scroll-mt-40 justify-end">
        <div className="max-w-[85%] space-y-2 sm:max-w-[70%]">
          <div className="rounded-lg rounded-br-sm bg-olive-soft px-4 py-3 text-sm leading-relaxed whitespace-pre-line text-ink">
            <span className="sr-only">Tú: </span>
            {body}
            {context && <span className="mt-1.5 block text-[12.5px] text-ink-soft">Contexto: {context}</span>}
          </div>
          {message.attachments && message.attachments.length > 0 && (
            <ul className="flex flex-wrap justify-end gap-2" aria-label="Fotos adjuntas (no analizadas)">
              {message.attachments.map((a) => (
                <li key={a.mediaId} className="size-16 overflow-hidden rounded-sm bg-linen">
                  <MediaImage mediaRef={a.mediaId} alt={a.name} className="h-full w-full" />
                </li>
              ))}
            </ul>
          )}
          {message.at && <p className="text-right text-[11.5px] text-ink-faint">{formatDateTime(message.at)}</p>}
        </div>
      </li>
    );
  }
  const tips = message.recommendation && previous?.role === "user" ? extraTips(previous.text) : [];
  return (
    <li className="scroll-mt-40 space-y-5">
      <div className="flex gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sand text-ink" aria-hidden>
          <Store className="size-4" />
        </span>
        <div className="min-w-0 space-y-1.5">
          <p className="flex flex-wrap items-center gap-2 text-[13px] text-ink-soft">
            <span className="font-medium text-ink">Asesor</span>
            {message.demo && <Badge tone="neutral">Respuesta demostrativa</Badge>}
            {message.at && <span className="text-[11.5px] text-ink-faint">{formatDateTime(message.at)}</span>}
          </p>
          <p className="text-sm leading-relaxed text-ink">{message.text}</p>
        </div>
      </div>
      {message.recommendation && <RecommendationView rec={message.recommendation} extraTips={tips} />}
    </li>
  );
}
