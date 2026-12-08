"use client";

import { ArrowLeft, ArrowRight, ChevronUp, Pencil, Plus, Send } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { ConfigValues, ConfiguratorField, ConfiguratorSchema, FieldOption, MeasurementProfile, Quote, QuoteContact } from "@/domain";
import { MediaImage } from "@/components/art/media-image";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, Sheet } from "@/components/ui/dialog";
import { Notice } from "@/components/ui/feedback";
import { Field, Input, Textarea } from "@/components/ui/field";
import { Segmented } from "@/components/ui/choice";
import { StepProgress } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import { useCurrentCustomer } from "@/hooks/use-store";
import { formatCLP } from "@/lib/format";
import { applyChange, effectiveValues, list, requestSteps, visibleFields } from "@/services/configurator/schema";
import { asPhotos, validateStep } from "@/services/configurator/validation";
import { measurementToValues, measurementsOf } from "@/services/customers";
import { priceConfiguration } from "@/services/pricing/engine";
import { ruleReader } from "@/services/pricing/rules";
import { createQuoteRequest } from "@/services/quotes";
import { ContactFields, contactFromCustomer, validateContact, type ContactErrors } from "@/features/configurator/engine/contact-fields";
import { PriceAmount, PriceBreakdownView, PriceHeadline } from "@/features/configurator/engine/price-panel";
import { focusFirstError, StepFields } from "@/features/configurator/engine/step-fields";
import { usePricingContext } from "@/features/configurator/engine/use-configurator";
import { clearDraft, writeDraft } from "@/features/configurator/lib/drafts";
import { ConfiguratorPreview } from "@/features/configurator/previews/configurator-preview";
import { ItemCard, ItemEditor, RangeText, visibleItemSteps } from "./item-editor";
import {
  ITEMS_STAGE,
  TIME_BANDS,
  addressRequired,
  buildRequestItems,
  dateProblems,
  draftPayload,
  furnitureValues,
  isPristine,
  itemEffective,
  itemProblems,
  itemSummary,
  itemTitle,
  localToday,
  logisticsLabel,
  newItemValues,
  preferencesText,
  type UpholsteryExtra,
  type UpholsteryInit,
  type UpholsteryItem,
} from "./lib/quote";
import { QuoteAside, QuoteConfirmation } from "./quote-summary";

const PLACE_KEYS: Array<keyof QuoteContact> = ["region", "comuna", "address"];
const PERSON_KEYS: Array<keyof QuoteContact> = ["name", "email", "phone"];
const CONTACT_LABEL: Record<keyof QuoteContact, string> = { name: "Nombre y apellido", email: "Correo electrónico", phone: "Teléfono", region: "Región", comuna: "Comuna", address: "Dirección" };

interface Issue {
  key: string;
  label: string;
  message: string;
  focus: () => void;
}

/** Lista accesible de errores con acceso directo a cada campo. */
function IssueList({ issues }: { issues: Issue[] }) {
  if (!issues.length) return null;
  return (
    <Notice tone="danger" title={issues.length === 1 ? "Revisa este dato para continuar" : `Revisa estos ${issues.length} datos para continuar`}>
      <ul className="mt-1 space-y-0.5">
        {issues.map((i) => (
          <li key={i.key}>
            <button type="button" onClick={i.focus} className="cursor-pointer text-left underline decoration-current/40 underline-offset-2 hover:decoration-current">
              {i.label}: {i.message}
            </button>
          </li>
        ))}
      </ul>
    </Notice>
  );
}

const focusById = (id: string) => () => document.getElementById(id)?.focus();

/**
 * Cotizador de tapicería multi-ítem guiado por el esquema "tapiceria":
 * los pasos de ítem se repiten por mueble y los pasos de solicitud
 * (logística, datos, resumen) se completan una vez.
 */
export function UpholsteryQuote({ schema, init, onRestart }: { schema: ConfiguratorSchema; init: UpholsteryInit; onRestart: () => void }) {
  const { db, ctx, data } = usePricingContext();
  const customer = useCurrentCustomer();
  const [items, setItems] = useState<UpholsteryItem[]>(init.items);
  const [shared, setShared] = useState<ConfigValues>(init.shared);
  const [stage, setStage] = useState(init.stage);
  const [editing, setEditing] = useState(init.editing);
  const [extra, setExtra] = useState<UpholsteryExtra>(init.extra);
  const [contact, setContact] = useState<QuoteContact>(() => contactFromCustomer(customer));
  const [attempted, setAttempted] = useState<Record<string, boolean>>({});
  const [today, setToday] = useState<string | null>(null);
  const [visitedStages, setVisitedStages] = useState<string[]>([ITEMS_STAGE, init.stage]);
  const [notices, setNotices] = useState(init.notices);
  const [announce, setAnnounce] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ quote: Quote; signedIn: boolean } | null>(null);
  const [removeKey, setRemoveKey] = useState<string | null>(null);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const nextKey = useRef(init.nextKey);
  const editorRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // ——— Pasos derivados del esquema
  const rSteps = useMemo(() => requestSteps(schema), [schema]);
  const stages = useMemo(() => [{ id: ITEMS_STAGE, label: "Muebles", title: "Tus muebles" }, ...rSteps.map((s) => ({ id: s.id, label: s.shortTitle, title: s.title }))], [rSteps]);
  const stageIndex = Math.max(0, stages.findIndex((s) => s.id === stage));
  const contactStageId = rSteps.find((s) => s.component === "contact")?.id;
  const summaryStageId = rSteps.find((s) => s.component === "summary")?.id;
  const placeStageId = rSteps.find((s) => !s.component && s.fields.some((f) => f.id === "logistics"))?.id ?? contactStageId;
  const firstItemStep = visibleItemSteps(schema, newItemValues(schema))[0]?.id ?? "";

  // ——— Precio referencial memorizado (total y por mueble)
  const effItems = useMemo(() => items.map((i) => itemEffective(schema, i.values)), [schema, items]);
  const effShared = useMemo(() => effectiveValues(schema, shared, rSteps), [schema, shared, rSteps]);
  const price = useMemo(() => priceConfiguration(schema, effItems, effShared, data), [schema, effItems, effShared, data]);
  const itemPrices = useMemo(() => effItems.map((v) => priceConfiguration(schema, [v], {}, data)), [schema, effItems, data]);
  const problems = useMemo(() => itemProblems(schema, items, ctx), [schema, items, ctx]);
  const needAddress = addressRequired(effShared);
  const rules = useMemo(() => ruleReader(db.pricing, schema.id), [db.pricing, schema.id]);
  const savedMeasures = useMemo(() => (customer ? measurementsOf(db, customer.id, schema.measurementKind ?? "furniture") : []), [db, customer, schema.measurementKind]);

  // ——— Borrador local
  useEffect(() => {
    if (result) return;
    const t = setTimeout(() => {
      if (isPristine(schema, items, shared, extra)) clearDraft(schema.id);
      else writeDraft(schema.id, draftPayload(items, shared, stage, editing, extra));
    }, 400);
    return () => clearTimeout(t);
  }, [schema, items, shared, stage, editing, extra, result]);

  const say = useCallback((msg: string) => setAnnounce((prev) => (prev === msg ? `${msg} ` : msg)), []);
  const focusLater = useCallback((id: string) => {
    requestAnimationFrame(() => {
      const el = document.getElementById(id);
      if (!el) return;
      el.focus({ preventScroll: true });
      el.scrollIntoView?.({ block: "start", behavior: "smooth" });
    });
  }, []);

  // ——— Muebles
  const changeItem = useCallback((key: string, fieldId: string, value: unknown) => setItems((all) => all.map((i) => (i.key === key ? { ...i, values: applyChange(schema, i.values, fieldId, value) } : i))), [schema]);

  const openEditor = (key: string, stepId?: string) => {
    const item = items.find((i) => i.key === key);
    if (!item) return;
    const steps = visibleItemSteps(schema, item.values);
    setStage(ITEMS_STAGE);
    setEditing({ key, stepId: stepId && steps.some((s) => s.id === stepId) ? stepId : (steps[0]?.id ?? firstItemStep) });
    focusLater(`uph-${key}-title`);
  };

  const addItem = () => {
    const key = `m${nextKey.current++}`;
    setItems((all) => [...all, { key, values: newItemValues(schema) }]);
    setStage(ITEMS_STAGE);
    setEditing({ key, stepId: firstItemStep });
    say(`Agregaste el mueble ${items.length + 1}. Completa sus datos.`);
    focusLater(`uph-${key}-title`);
  };

  const duplicateItem = (key: string) => {
    const source = items.find((i) => i.key === key);
    if (!source) return;
    const copyKey = `m${nextKey.current++}`;
    const label = String(source.values.label ?? "").trim();
    const copy: UpholsteryItem = { key: copyKey, productId: source.productId, values: { ...source.values, photos: [], label: label ? `${label} (copia)` : "" } };
    setItems((all) => {
      const at = all.findIndex((i) => i.key === key);
      return [...all.slice(0, at + 1), copy, ...all.slice(at + 1)];
    });
    const photoStep = visibleItemSteps(schema, copy.values).find((s) => s.fields.some((f) => f.kind === "photos"));
    setEditing({ key: copyKey, stepId: photoStep?.id ?? firstItemStep });
    say(`Duplicamos ${itemTitle(source.values)}. Agrega las fotografías del nuevo mueble.`);
    focusLater(`uph-${copyKey}-title`);
  };

  const removeItem = (key: string) => {
    if (items.length <= 1) return;
    const index = items.findIndex((i) => i.key === key);
    const removed = items[index];
    const rest = items.filter((i) => i.key !== key);
    setItems(rest);
    if (editing?.key === key) setEditing(null);
    say(`Eliminamos ${removed ? itemTitle(removed.values) : "el mueble"}. Quedan ${rest.length}.`);
    const neighbor = rest[Math.min(index, rest.length - 1)];
    if (neighbor) focusLater(`uph-${neighbor.key}-title`);
  };

  const applyMeasure = (key: string, profile: MeasurementProfile) => {
    const { furniture, ...rest } = measurementToValues(profile);
    const ids = new Set(visibleItemSteps(schema, newItemValues(schema)).flatMap((s) => s.fields.map((f) => f.id)));
    const patch: ConfigValues = { ...furnitureValues(String(furniture ?? "")), ...Object.fromEntries(Object.entries(rest).filter(([k]) => ids.has(k))) };
    setItems((all) => all.map((i) => (i.key === key ? { ...i, values: Object.entries(patch).reduce((acc, [k, v]) => applyChange(schema, acc, k, v), i.values) } : i)));
    say(`Cargamos las medidas ${profile.name}.`);
  };

  /** Valida el paso actual del mueble en edición y avanza (o lo guarda si es el último). */
  const editorNext = (): boolean => {
    if (!editing) return true;
    const item = items.find((i) => i.key === editing.key);
    if (!item) return true;
    const steps = visibleItemSteps(schema, item.values);
    const idx = Math.max(0, steps.findIndex((s) => s.id === editing.stepId));
    const step = steps[idx]!;
    const res = validateStep(schema, step, item.values, ctx);
    if (!res.valid) {
      setAttempted((a) => ({ ...a, [`${item.key}:${step.id}`]: true }));
      const n = Object.keys(res.errors).length;
      say(n === 1 ? "Revisa 1 dato para continuar." : `Revisa ${n} datos para continuar.`);
      requestAnimationFrame(() => focusFirstError(editorRef.current, step, item.values, res.errors, `${item.key}-`));
      return false;
    }
    if (idx < steps.length - 1) {
      const next = steps[idx + 1]!;
      setEditing({ key: item.key, stepId: next.id });
      say(`${itemTitle(item.values)}: paso ${idx + 2} de ${steps.length}, ${next.title}.`);
      focusLater(`uph-${item.key}-step`);
      return true;
    }
    return finishItem(item.key);
  };

  /** Cierra el editor si el mueble está completo; si no, lleva al primer paso con errores. */
  const finishItem = (key: string): boolean => {
    const item = items.find((i) => i.key === key);
    if (!item) return true;
    const problem = problems.find((p) => p.key === key);
    if (problem) {
      setEditing({ key, stepId: problem.stepId });
      setAttempted((a) => ({ ...a, [`${key}:${problem.stepId}`]: true }));
      say(`Falta completar ${itemTitle(item.values)}.`);
      const step = schema.steps.find((s) => s.id === problem.stepId)!;
      requestAnimationFrame(() => focusFirstError(editorRef.current, step, item.values, problem.errors, `${key}-`));
      return false;
    }
    setEditing(null);
    say(`Guardamos ${itemTitle(item.values)}. Puedes agregar otro mueble o continuar.`);
    focusLater(`uph-${key}-title`);
    return true;
  };

  const editorBack = () => {
    if (!editing) return;
    const item = items.find((i) => i.key === editing.key);
    if (!item) return;
    const steps = visibleItemSteps(schema, item.values);
    const idx = steps.findIndex((s) => s.id === editing.stepId);
    if (idx <= 0) return;
    setEditing({ key: item.key, stepId: steps[idx - 1]!.id });
    focusLater(`uph-${item.key}-step`);
  };

  // ——— Etapas de la solicitud
  const contactKeysFor = (stageId: string): Array<keyof QuoteContact> => [...(stageId === contactStageId ? PERSON_KEYS : []), ...(stageId === placeStageId ? PLACE_KEYS : [])];

  const stageErrors = (stageId: string, todayStr: string | null) => {
    const step = rSteps.find((s) => s.id === stageId);
    const fields = step && !step.component ? validateStep(schema, step, shared, ctx).errors : {};
    const keys = contactKeysFor(stageId);
    const all: ContactErrors = keys.length ? validateContact(contact) : {};
    if (needAddress && !contact.address?.trim()) all.address = "Ingresa la dirección para el retiro, la visita o el despacho.";
    const contactErrs = Object.fromEntries(Object.entries(all).filter(([k]) => keys.includes(k as keyof QuoteContact))) as ContactErrors;
    const dates = stageId === placeStageId ? dateProblems(extra.dates, todayStr) : {};
    return { step, fields, contact: contactErrs, dates, count: Object.keys(fields).length + Object.keys(contactErrs).length + Object.keys(dates).length };
  };

  const issuesFor = (errs: ReturnType<typeof stageErrors>): Issue[] => {
    const out: Issue[] = [];
    if (errs.step) {
      const fields = visibleFields(errs.step, shared);
      for (const [fieldId, message] of Object.entries(errs.fields)) {
        out.push({
          key: `f-${fieldId}`,
          label: fields.find((f) => f.id === fieldId)?.label ?? fieldId,
          message,
          focus: () => document.getElementById("uph-panel")?.querySelector<HTMLElement>(`[data-field="req-${fieldId}"]`)?.querySelector<HTMLElement>("input, button, select, textarea")?.focus(),
        });
      }
    }
    for (const [k, message] of Object.entries(errs.contact)) out.push({ key: `c-${k}`, label: CONTACT_LABEL[k as keyof QuoteContact], message: message!, focus: focusById(`uph-contact-${k}`) });
    for (const [i, message] of Object.entries(errs.dates)) out.push({ key: `d-${i}`, label: i === "0" ? "Fecha preferida" : "Fecha alternativa", message, focus: focusById(`uph-date-${i}`) });
    return out;
  };

  const goStage = (id: string) => {
    setStage(id);
    setVisitedStages((v) => (v.includes(id) ? v : [...v, id]));
    if (id !== ITEMS_STAGE) setEditing(null);
    const s = stages.find((x) => x.id === id);
    say(`Paso ${stages.findIndex((x) => x.id === id) + 1} de ${stages.length}: ${s?.title ?? ""}.`);
    focusLater(`stage-${id}-title`);
  };

  /** Valida la etapa indicada; si hay errores los muestra y enfoca el primero. */
  const checkStage = (stageId: string, todayStr: string): boolean => {
    if (stageId === ITEMS_STAGE) {
      if (editing && !finishItem(editing.key)) return false;
      const problem = problems[0];
      if (problem) {
        const item = items.find((i) => i.key === problem.key)!;
        setStage(ITEMS_STAGE);
        setEditing({ key: problem.key, stepId: problem.stepId });
        setAttempted((a) => ({ ...a, [`${problem.key}:${problem.stepId}`]: true }));
        say(`Falta completar ${itemTitle(item.values)}.`);
        const step = schema.steps.find((s) => s.id === problem.stepId)!;
        requestAnimationFrame(() => focusFirstError(editorRef.current, step, item.values, problem.errors, `${problem.key}-`));
        return false;
      }
      return true;
    }
    const errs = stageErrors(stageId, todayStr);
    if (!errs.count) return true;
    setAttempted((a) => ({ ...a, [stageId]: true }));
    if (stage !== stageId) {
      setStage(stageId);
      setEditing(null);
    }
    say(errs.count === 1 ? "Revisa 1 dato para continuar." : `Revisa ${errs.count} datos para continuar.`);
    requestAnimationFrame(() => {
      if (errs.step && Object.keys(errs.fields).length) focusFirstError(panelRef.current, errs.step, shared, errs.fields, "req-");
      else issuesFor(errs)[0]?.focus();
    });
    return false;
  };

  const continueStage = (target?: number) => {
    const todayStr = localToday();
    setToday(todayStr);
    if (!checkStage(stage, todayStr)) return;
    const next = stages[target ?? stageIndex + 1];
    if (next) goStage(next.id);
  };

  const backStage = () => {
    if (stage === ITEMS_STAGE && editing) return editorBack();
    const prev = stages[stageIndex - 1];
    if (prev) goStage(prev.id);
  };

  const submit = async () => {
    const todayStr = localToday();
    setToday(todayStr);
    for (const s of stages) {
      if (s.id === summaryStageId) continue;
      if (!checkStage(s.id, todayStr)) return;
    }
    setSubmitting(true);
    try {
      const signedIn = !customer;
      const quote = await createQuoteRequest({
        kind: "tapiceria",
        items: buildRequestItems(db, schema, items, itemPrices),
        contact: { ...contact, name: contact.name.trim(), email: contact.email.trim(), phone: contact.phone.trim(), address: contact.address?.trim() },
        logistics: list(effShared.logistics),
        comments: extra.comments.trim(),
        preferences: preferencesText(extra),
        customerId: customer?.id,
      });
      clearDraft(schema.id);
      setResult({ quote, signedIn });
      say(`Solicitud ${quote.number} enviada.`);
      window.scrollTo?.({ top: 0 });
      focusLater("uph-confirm-title");
    } catch {
      toast.error("No pudimos enviar la solicitud", "Inténtalo nuevamente en unos segundos.");
    } finally {
      setSubmitting(false);
    }
  };

  if (result)
    return (
      <>
        <p className="sr-only" aria-live="polite" aria-atomic="true">
          {announce}
        </p>
        <QuoteConfirmation quote={result.quote} signedIn={result.signedIn} email={result.quote.request.contact.email} price={price} onNew={onRestart} />
      </>
    );

  // ——— Render
  const taxRate = db.settings.taxRate;
  const logisticsCost: Record<string, number> = {
    "retiro-domicilio": rules("logistics.pickup", 22000),
    "despacho-regreso": rules("logistics.return", 22000),
    "visita-tecnica": rules("logistics.visit", 14990),
    "entrega-taller": 0,
  };
  const optionAside = (field: ConfiguratorField, option: FieldOption): ReactNode => {
    if (field.id !== "logistics" || !(option.value in logisticsCost)) return null;
    const cost = logisticsCost[option.value]!;
    return cost ? `+${formatCLP(cost * (1 + taxRate))} referencial` : "Sin costo";
  };

  const shownErrors = attempted[stage] ? stageErrors(stage, today) : null;
  const editingItem = editing ? items.find((i) => i.key === editing.key) : undefined;
  const editingSteps = editingItem ? visibleItemSteps(schema, editingItem.values) : [];
  const editingIndex = editingItem ? Math.max(0, editingSteps.findIndex((s) => s.id === editing!.stepId)) : 0;
  const maxVisited = Math.max(...visitedStages.map((id) => stages.findIndex((s) => s.id === id)));
  const nextStage = stages[stageIndex + 1];

  const stageHeading = (title: string, text?: ReactNode) => (
    <div className="mb-6">
      <h2 id={`stage-${stage}-title`} tabIndex={-1} className="scroll-mt-32 text-title focus:outline-none lg:scroll-mt-48">
        {title}
      </h2>
      {text && <p className="mt-1.5 text-ink-soft">{text}</p>}
    </div>
  );

  const stageNav = (primary: ReactNode) => (
    <div className="mt-8 hidden items-center justify-between gap-3 border-t border-line pt-5 lg:flex">
      {stageIndex > 0 ? (
        <Button variant="ghost" onClick={() => goStage(stages[stageIndex - 1]!.id)}>
          <ArrowLeft aria-hidden /> {stages[stageIndex - 1]!.label}
        </Button>
      ) : (
        <span />
      )}
      {primary}
    </div>
  );

  let panel: ReactNode;
  const currentStep = rSteps.find((s) => s.id === stage);
  if (stage === ITEMS_STAGE) {
    panel = (
      <>
        {stageHeading("Tus muebles", "Agrega cada mueble por separado con sus medidas y fotos. Si tienes varias piezas iguales (por ejemplo, sillas de comedor), indica la cantidad.")}
        <ol className="space-y-4">
          {items.map((item, i) =>
            editing?.key === item.key ? (
              <ItemEditor
                key={item.key}
                schema={schema}
                ctx={ctx}
                item={item}
                index={i}
                total={items.length}
                stepId={editing.stepId}
                attempted={!!attempted[`${item.key}:${editing.stepId}`]}
                onChange={(fieldId, value) => changeItem(item.key, fieldId, value)}
                onStep={(stepId) => {
                  setEditing({ key: item.key, stepId });
                  focusLater(`uph-${item.key}-step`);
                }}
                onNext={editorNext}
                onBack={editorBack}
                bodyRef={editorRef}
                savedMeasures={savedMeasures}
                onUseMeasure={(m) => applyMeasure(item.key, m)}
              />
            ) : (
              <ItemCard
                key={item.key}
                db={db}
                schema={schema}
                item={item}
                index={i}
                total={items.length}
                price={itemPrices[i] as NonNullable<(typeof itemPrices)[number]>}
                problem={problems.find((p) => p.key === item.key)}
                onEdit={(stepId) => openEditor(item.key, stepId)}
                onDuplicate={() => duplicateItem(item.key)}
                onRemove={() => setRemoveKey(item.key)}
              />
            ),
          )}
        </ol>
        <div className="mt-4">
          <Button variant="secondary" onClick={addItem}>
            <Plus aria-hidden /> Agregar otro mueble
          </Button>
        </div>
        {stageNav(
          <Button onClick={() => continueStage()}>
            Continuar: {nextStage?.label.toLowerCase()} <ArrowRight aria-hidden />
          </Button>,
        )}
      </>
    );
  } else if (currentStep?.component === "summary") {
    const place = [contact.address, contact.comuna, contact.region].filter(Boolean).join(", ");
    const prefs = preferencesText(extra);
    panel = (
      <>
        {stageHeading(currentStep.title, "Revisa los datos antes de enviar. No se realiza ningún cobro: recibirás un presupuesto con alternativas.")}
        <Notice tone="info" title="Precio referencial, no final">
          El rango se calcula con valores promedio del taller. El presupuesto final depende de la evaluación del mueble (estructura, espumas y consumo real de tela).
        </Notice>
        <ol className="mt-6 space-y-4">
          {items.map((item, i) => {
            const values = effItems[i]!;
            const photos = asPhotos(values.photos);
            return (
              <li key={item.key} className="rounded-md border border-line bg-surface p-4">
                <div className="flex gap-4">
                  <div className="w-20 shrink-0">
                    <ConfiguratorPreview schema={schema} values={values} caption={false} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <h3 className="font-serif text-lg text-ink">
                        <span className="mr-1.5 text-ink-faint tabular-nums">{i + 1}.</span>
                        {itemTitle(values)}
                      </h3>
                      <RangeText price={itemPrices[i] as NonNullable<(typeof itemPrices)[number]>} className="text-[13px] text-ink-soft" />
                    </div>
                    <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[13px]">
                      {itemSummary(db, schema, values, itemPrices[i]).map((r) => (
                        <div key={r.label} className="min-w-0">
                          <dt className="text-ink-faint">{r.label}</dt>
                          <dd className="text-ink">{r.value}</dd>
                        </div>
                      ))}
                    </dl>
                    {photos.length > 0 && (
                      <ul className="mt-3 flex flex-wrap gap-1.5" aria-label={`Fotografías de ${itemTitle(values)}`}>
                        {photos.map((p) => (
                          <li key={p.id}>
                            <MediaImage mediaRef={p.mediaId} alt={`${itemTitle(values)}: ${p.slot}`} className="size-14 rounded-sm" />
                          </li>
                        ))}
                      </ul>
                    )}
                    <button type="button" onClick={() => openEditor(item.key)} aria-label={`Editar ${itemTitle(values)}`} className="mt-3 inline-flex cursor-pointer items-center gap-1 text-[13px] text-olive-deep underline decoration-line-strong underline-offset-4 hover:decoration-olive-deep">
                      <Pencil className="size-3.5" aria-hidden /> Editar
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
        <dl className="mt-6 grid gap-4 rounded-md border border-line bg-surface p-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-[12.5px] text-ink-faint">Logística</dt>
            <dd className="text-ink">{list(effShared.logistics).map(logisticsLabel).join(", ") || "—"}</dd>
            {place && <dd className="text-ink-soft">{place}</dd>}
            {prefs && <dd className="text-ink-soft">{prefs}</dd>}
            {placeStageId && (
              <dd>
                <button type="button" onClick={() => goStage(placeStageId)} className="mt-1 cursor-pointer text-[13px] text-olive-deep underline decoration-line-strong underline-offset-4">
                  Editar logística
                </button>
              </dd>
            )}
          </div>
          <div>
            <dt className="text-[12.5px] text-ink-faint">Contacto</dt>
            <dd className="text-ink">{contact.name || "—"}</dd>
            <dd className="text-ink-soft">{[contact.email, contact.phone].filter(Boolean).join(" · ")}</dd>
            {extra.comments.trim() && <dd className="mt-1 text-ink-soft">“{extra.comments.trim()}”</dd>}
            {contactStageId && (
              <dd>
                <button type="button" onClick={() => goStage(contactStageId)} className="mt-1 cursor-pointer text-[13px] text-olive-deep underline decoration-line-strong underline-offset-4">
                  Editar datos
                </button>
              </dd>
            )}
          </div>
        </dl>
        <div className="mt-6 space-y-4 lg:hidden">
          <PriceHeadline price={price} />
          <PriceBreakdownView price={price} />
        </div>
        <p className="mt-6 text-[12.5px] text-ink-faint">Al enviar recibirás un número de solicitud. Una persona del taller revisa las fotos y medidas; no hay análisis automático de imágenes.</p>
        {stageNav(
          <Button onClick={submit} loading={submitting}>
            <Send aria-hidden /> Enviar solicitud de cotización
          </Button>,
        )}
      </>
    );
  } else if (currentStep?.component === "contact") {
    const issues = shownErrors ? issuesFor(shownErrors) : [];
    panel = (
      <>
        {stageHeading(currentStep.title, customer ? "Revisa tus datos de contacto." : "Los usamos sólo para responder esta solicitud. Si no tienes cuenta, crearemos un acceso simulado con tu correo para que sigas la cotización.")}
        {issues.length > 0 && (
          <div className="mb-5">
            <IssueList issues={issues} />
          </div>
        )}
        <ContactFields value={contact} onChange={setContact} errors={shownErrors?.contact} idPrefix="uph-contact" only={contactKeysFor(stage)} addressRequired={needAddress} />
        <Field label="Comentarios" optional id="uph-comments" className="mt-5" help="Ej.: acceso al edificio, piso sin ascensor, urgencia o referencias de estilo.">
          {(p) => <Textarea {...p} rows={4} maxLength={1000} value={extra.comments} onChange={(e) => setExtra((x) => ({ ...x, comments: e.target.value }))} />}
        </Field>
        {stageNav(
          <Button onClick={() => continueStage()}>
            Continuar: {nextStage?.label.toLowerCase()} <ArrowRight aria-hidden />
          </Button>,
        )}
      </>
    );
  } else if (currentStep) {
    const issues = shownErrors ? issuesFor(shownErrors) : [];
    panel = (
      <>
        {stageHeading(currentStep.title, currentStep.description ?? (stage === placeStageId ? "Elige cómo coordinamos el traslado o la evaluación. Los costos son referenciales y dependen de la comuna." : undefined))}
        {issues.length > 0 && (
          <div className="mb-5">
            <IssueList issues={issues} />
          </div>
        )}
        <StepFields schema={schema} step={currentStep} values={shared} onChange={(id, v) => setShared((s) => applyChange(schema, s, id, v))} errors={shownErrors?.fields ?? {}} prefix="req-" optionAside={optionAside} />
        {stage === placeStageId && (
          <>
            <section aria-labelledby="uph-place-title" className="mt-8 border-t border-line pt-6">
              <h3 id="uph-place-title" className="text-[15px] font-medium text-ink">
                ¿Dónde está el mueble?
              </h3>
              <p className="mt-0.5 mb-4 text-[13px] text-ink-soft">{needAddress ? "Necesitamos la dirección para el retiro, la visita o el despacho." : "Indica tu comuna para estimar el traslado."}</p>
              <ContactFields value={contact} onChange={setContact} errors={shownErrors?.contact} idPrefix="uph-contact" only={PLACE_KEYS} addressRequired={needAddress} />
            </section>
            <section aria-labelledby="uph-dates-title" className="mt-8 border-t border-line pt-6">
              <h3 id="uph-dates-title" className="text-[15px] font-medium text-ink">
                Fechas preferidas <span className="font-normal text-ink-faint">(opcional)</span>
              </h3>
              <p className="mt-0.5 mb-4 text-[13px] text-ink-soft">Las usamos como referencia para coordinar; te confirmaremos la fecha.</p>
              <div className="grid gap-4 sm:grid-cols-2">
                {[0, 1].map((i) => (
                  <Field key={i} label={i === 0 ? "Fecha preferida" : "Fecha alternativa"} optional id={`uph-date-${i}`} error={shownErrors?.dates[i]}>
                    {(p) => (
                      <Input
                        {...p}
                        type="date"
                        value={extra.dates[i] ?? ""}
                        onFocus={(e) => {
                          e.currentTarget.min = localToday();
                        }}
                        onChange={(e) =>
                          setExtra((x) => {
                            const dates = [...x.dates];
                            dates[i] = e.target.value;
                            return { ...x, dates };
                          })
                        }
                      />
                    )}
                  </Field>
                ))}
              </div>
              <div className="mt-4">
                <p className="mb-1.5 text-[13px] font-medium text-ink" aria-hidden>
                  Horario
                </p>
                <Segmented label="Horario preferido" className="max-w-full flex-wrap" value={extra.timeBand} onChange={(v) => setExtra((x) => ({ ...x, timeBand: v }))} options={TIME_BANDS.map((b) => ({ value: b.value, label: b.label }))} />
              </div>
            </section>
          </>
        )}
        {stageNav(
          <Button onClick={() => continueStage()}>
            Continuar: {nextStage?.label.toLowerCase()} <ArrowRight aria-hidden />
          </Button>,
        )}
      </>
    );
  }

  // Acción principal de la barra inferior (móvil)
  let primaryLabel = "Continuar";
  let primaryAction: () => unknown = () => continueStage();
  if (stage === ITEMS_STAGE && editingItem) {
    primaryLabel = editingIndex === editingSteps.length - 1 ? "Guardar mueble" : "Siguiente";
    primaryAction = editorNext;
  } else if (stage === summaryStageId) {
    primaryLabel = "Enviar solicitud";
    primaryAction = submit;
  }
  const canGoBack = (stage === ITEMS_STAGE && !!editingItem && editingIndex > 0) || stageIndex > 0;

  return (
    <div className="pb-32 lg:pb-16">
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announce}
      </p>
      {notices.length > 0 && (
        <div className="mb-6 space-y-2">
          {notices.map((n) => (
            <Notice
              key={n.id}
              tone={n.tone}
              title={n.title}
              action={
                n.canRestart ? (
                  <Button size="sm" variant="secondary" onClick={onRestart}>
                    Empezar de nuevo
                  </Button>
                ) : (
                  <button type="button" onClick={() => setNotices((all) => all.filter((x) => x.id !== n.id))} className="cursor-pointer text-[13px] text-ink-soft underline underline-offset-4 hover:text-ink">
                    Ocultar
                  </button>
                )
              }
            >
              {n.text}
            </Notice>
          ))}
        </div>
      )}

      <nav aria-label="Pasos de la solicitud" className="mb-8">
        <p className="mb-2 text-[13px] text-ink-soft md:hidden">
          Paso {stageIndex + 1} de {stages.length} · <span className="font-medium text-ink">{stages[stageIndex]?.label}</span>
        </p>
        <StepProgress
          steps={stages.map((s, i) => ({ id: s.id, label: s.label, disabled: i > maxVisited }))}
          current={stageIndex}
          onStep={(i) => {
            if (i < stageIndex) goStage(stages[i]!.id);
            else if (i > stageIndex) continueStage(i);
          }}
        />
      </nav>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:gap-12 xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <section ref={panelRef} id="uph-panel" aria-labelledby={`stage-${stage}-title`} className="min-w-0">
          {panel}
        </section>
        <aside aria-label="Resumen de la solicitud" className="hidden lg:sticky lg:top-[10.5rem] lg:block lg:self-start">
          {editingItem && stage === ITEMS_STAGE && (
            <ConfiguratorPreview schema={schema} values={editingItem.values} className="mx-auto mb-5 max-w-[15rem]" />
          )}
          <QuoteAside items={items} itemPrices={itemPrices} price={price} problems={problems} taxRate={taxRate} onEdit={(key) => openEditor(key)} />
        </aside>
      </div>

      {/* Barra inferior fija (móvil) */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-lift backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-3">
          {canGoBack && (
            <button type="button" onClick={backStage} aria-label="Paso anterior" className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-sm border border-line-strong text-ink">
              <ArrowLeft className="size-4" aria-hidden />
            </button>
          )}
          <button type="button" onClick={() => setSummaryOpen(true)} className="min-w-0 flex-1 cursor-pointer text-left" aria-haspopup="dialog">
            <span className="flex items-center gap-1 text-[11.5px] text-ink-soft">
              Referencial · {items.length} {items.length === 1 ? "mueble" : "muebles"} <ChevronUp className="size-3" aria-hidden />
            </span>
            <PriceAmount price={price} size="md" className="truncate text-[15px] leading-tight" />
            <span className="sr-only">Ver resumen de la solicitud</span>
          </button>
          <Button onClick={() => void primaryAction()} loading={submitting} className="shrink-0">
            {primaryLabel}
          </Button>
        </div>
      </div>

      <Sheet open={summaryOpen} onOpenChange={setSummaryOpen} side="bottom" title="Resumen de tu solicitud">
        <div className="px-5 py-4">
          <QuoteAside
            items={items}
            itemPrices={itemPrices}
            price={price}
            problems={problems}
            taxRate={taxRate}
            onEdit={(key) => {
              setSummaryOpen(false);
              openEditor(key);
            }}
          />
        </div>
      </Sheet>

      <ConfirmDialog
        open={!!removeKey}
        onOpenChange={(o) => !o && setRemoveKey(null)}
        title="¿Eliminar este mueble de la solicitud?"
        description={removeKey ? `${itemTitle(items.find((i) => i.key === removeKey)?.values ?? {})}: se quitarán sus medidas y fotografías de esta solicitud.` : undefined}
        confirmLabel="Eliminar"
        tone="danger"
        onConfirm={() => {
          if (removeKey) removeItem(removeKey);
          setRemoveKey(null);
        }}
      />
    </div>
  );
}
