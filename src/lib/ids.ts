/** Identificadores para entidades creadas en el cliente. */
export function uid(prefix = "id"): string {
  const rand =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${rand}`;
}

export function padNumber(n: number, size = 4): string {
  return String(n).padStart(size, "0");
}
