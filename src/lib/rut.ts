/** Utilidades para RUT chileno (validación de formato y dígito verificador). */
export function cleanRut(rut: string): string {
  return rut.replace(/[^0-9kK]/g, "").toUpperCase();
}

export function rutCheckDigit(body: string): string {
  let sum = 0;
  let mul = 2;
  for (let i = body.length - 1; i >= 0; i--) {
    sum += Number(body[i]) * mul;
    mul = mul === 7 ? 2 : mul + 1;
  }
  const res = 11 - (sum % 11);
  return res === 11 ? "0" : res === 10 ? "K" : String(res);
}

export function isValidRut(rut: string): boolean {
  const c = cleanRut(rut);
  if (c.length < 8) return false;
  const body = c.slice(0, -1);
  const dv = c.slice(-1);
  return /^\d+$/.test(body) && rutCheckDigit(body) === dv;
}

export function formatRut(rut: string): string {
  const c = cleanRut(rut);
  if (c.length < 2) return c;
  const body = c.slice(0, -1).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${body}-${c.slice(-1)}`;
}

/** Genera un RUT ficticio válido a partir de un número base (datos demostrativos). */
export function demoRut(base: number): string {
  const body = String(base);
  return formatRut(body + rutCheckDigit(body));
}
