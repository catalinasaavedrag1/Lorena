import { APP } from "@/config/app";

export type Latency = keyof typeof APP.latency;

/** Simula latencia de red en los servicios mock. Desactivada en pruebas. */
export function simulateLatency(kind: Latency = "normal"): Promise<void> {
  const ms = process.env.NODE_ENV === "test" ? 0 : APP.latency[kind];
  return new Promise((resolve) => setTimeout(resolve, ms));
}
