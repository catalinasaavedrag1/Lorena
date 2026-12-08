"use client";

import { useCallback, useMemo, useState } from "react";
import type { ConfigValues, ConfiguratorSchema } from "@/domain";
import { useDb } from "@/hooks/use-store";
import { applyChange, effectiveValues, stepVisible } from "@/services/configurator/schema";
import { validateStep } from "@/services/configurator/validation";
import { priceSingle } from "@/services/pricing/engine";
import type { ConfiguratorInit } from "../lib/init";

/** Contexto de validación y datos de precio memorizados a partir de la base. */
export function usePricingContext() {
  const db = useDb();
  const ctx = useMemo(() => ({ fabrics: db.fabrics, applications: db.fabricApplications }), [db.fabrics, db.fabricApplications]);
  const data = useMemo(() => ({ fabrics: db.fabrics, pricing: db.pricing, applications: db.fabricApplications }), [db.fabrics, db.pricing, db.fabricApplications]);
  return { db, ctx, data };
}

/** Estado de un configurador de un ítem: valores, paso actual, validación y precio en vivo. */
export function useConfiguratorState(schema: ConfiguratorSchema, init: ConfiguratorInit) {
  const { db, ctx, data } = usePricingContext();
  const firstId = schema.steps[0]?.id ?? "";
  const [values, setValues] = useState<ConfigValues>(init.values);
  const [stepId, setStepId] = useState(init.stepId && schema.steps.some((s) => s.id === init.stepId) ? init.stepId : firstId);
  const [visited, setVisited] = useState<string[]>(() => [...new Set([firstId, ...init.visited, ...(init.stepId ? [init.stepId] : [])])]);
  const [attempted, setAttempted] = useState<Record<string, boolean>>({});

  const steps = useMemo(() => schema.steps.filter((s) => stepVisible(s, values)), [schema, values]);
  const index = Math.max(0, steps.findIndex((s) => s.id === stepId));
  const current = steps[index]!;
  const validation = useMemo(() => validateStep(schema, current, values, ctx), [schema, current, values, ctx]);
  const effective = useMemo(() => effectiveValues(schema, values), [schema, values]);
  // Precio memorizado: sólo se recalcula cuando cambian los valores efectivos o los datos de precio.
  const price = useMemo(() => priceSingle(schema, effective, data), [schema, effective, data]);

  const change = useCallback((fieldId: string, value: unknown) => setValues((v) => applyChange(schema, v, fieldId, value)), [schema]);
  const replaceValues = useCallback((patch: ConfigValues) => setValues((v) => Object.entries(patch).reduce((acc, [k, val]) => applyChange(schema, acc, k, val), v)), [schema]);

  return { db, ctx, data, values, setValues, change, replaceValues, steps, index, current, stepId, setStepId, visited, setVisited, attempted, setAttempted, validation, effective, price };
}

export type ConfiguratorState = ReturnType<typeof useConfiguratorState>;
