import { z } from "zod";
import { isValidRut } from "@/lib/rut";

export const emailSchema = z.string().trim().min(1, "Ingresa tu correo.").email("Revisa el formato del correo.");
export const phoneSchema = z
  .string()
  .trim()
  .min(1, "Ingresa un teléfono de contacto.")
  .refine((v) => /^\+?[\d\s()-]{8,16}$/.test(v) && v.replace(/\D/g, "").length >= 8, "Ingresa un teléfono válido, por ejemplo +56 9 1234 5678.");
export const optionalRutSchema = z
  .string()
  .trim()
  .optional()
  .refine((v) => !v || isValidRut(v), "El RUT no es válido (revisa el dígito verificador).");
export const requiredRutSchema = z.string().trim().min(1, "Ingresa el RUT.").refine((v) => isValidRut(v), "El RUT no es válido (revisa el dígito verificador).");
export const nameSchema = z.string().trim().min(2, "Ingresa tu nombre.").max(80, "Máximo 80 caracteres.");
