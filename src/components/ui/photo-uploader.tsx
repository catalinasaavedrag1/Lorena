"use client";

import { Camera, ImagePlus, Trash2, Upload } from "lucide-react";
import { useId, useRef, useState } from "react";
import type { PhotoRef, PhotoSlot } from "@/domain";
import { cn } from "@/lib/cn";
import { deleteMedia, downscaleImage, putMedia } from "@/lib/idb";
import { uid } from "@/lib/ids";
import { MediaImage } from "@/components/art/media-image";

const MAX_MB = 12;

/**
 * Carga de fotografías por espacios (frontal, lateral…): arrastrar y soltar,
 * selector de archivos o cámara del teléfono. Las imágenes se guardan en
 * IndexedDB del navegador. No se analiza el contenido de las fotos.
 */
export function PhotoUploader({ value, onChange, slots, maxExtra = 4, label = "Fotografías", error }: { value: PhotoRef[]; onChange: (v: PhotoRef[]) => void; slots?: PhotoSlot[]; maxExtra?: number; label?: string; error?: string }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const baseId = useId();
  const allSlots: PhotoSlot[] = slots?.length ? slots : [{ id: "foto", label: "Fotografía" }];

  const add = async (slot: string, files: FileList | File[] | null) => {
    const list = Array.from(files ?? []).filter((f) => f.type.startsWith("image/"));
    if (!list.length) {
      setProblem("Selecciona un archivo de imagen (JPG, PNG o HEIC convertido).");
      return;
    }
    setProblem(null);
    setBusy(slot);
    try {
      const added: PhotoRef[] = [];
      for (const file of list.slice(0, slot === "extra" ? maxExtra : 1)) {
        if (file.size > MAX_MB * 1024 * 1024) {
          setProblem(`La imagen ${file.name} supera ${MAX_MB} MB.`);
          continue;
        }
        const blob = await downscaleImage(file);
        const mediaId = await putMedia(blob, file.name);
        added.push({ id: uid("ph"), slot, mediaId, name: file.name });
      }
      const replaced = slot === "extra" ? [] : value.filter((p) => p.slot === slot);
      for (const p of replaced) void deleteMedia(p.mediaId).catch(() => undefined);
      onChange([...value.filter((p) => slot === "extra" || p.slot !== slot), ...added]);
    } catch {
      setProblem("No pudimos guardar la imagen en este navegador. Intenta con otra o revisa el espacio disponible.");
    } finally {
      setBusy(null);
    }
  };

  const remove = (photo: PhotoRef) => {
    onChange(value.filter((p) => p.id !== photo.id));
    if (photo.mediaId.startsWith("idb:")) void deleteMedia(photo.mediaId).catch(() => undefined);
  };

  return (
    <fieldset>
      <legend className="sr-only">{label}</legend>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {allSlots.map((slot) => {
          const photo = value.find((p) => p.slot === slot.id);
          const inputId = `${baseId}-${slot.id}`;
          return (
            <div key={slot.id}>
              <SlotDrop
                inputId={inputId}
                busy={busy === slot.id}
                onFiles={(f) => add(slot.id, f)}
                filled={!!photo}
                label={slot.label}
                required={slot.required}
              >
                {photo ? (
                  <MediaImage mediaRef={photo.mediaId} alt={`${slot.label}: ${photo.name}`} className="absolute inset-0 h-full w-full" />
                ) : (
                  <span className="flex flex-col items-center gap-1.5 px-2 text-center text-ink-soft">
                    <ImagePlus className="size-5" aria-hidden />
                    <span className="text-[13px] font-medium text-ink">
                      {slot.label}
                      {slot.required && <span className="text-terracotta-deep"> *</span>}
                    </span>
                    {slot.hint && <span className="text-[11.5px] leading-tight">{slot.hint}</span>}
                  </span>
                )}
              </SlotDrop>
              {photo && (
                <div className="mt-1 flex items-center justify-between gap-2 text-[12px] text-ink-soft">
                  <span className="truncate">{slot.label}</span>
                  <button type="button" className="inline-flex cursor-pointer items-center gap-1 text-danger hover:underline" onClick={() => remove(photo)}>
                    <Trash2 className="size-3.5" aria-hidden /> Quitar
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {maxExtra > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-sm border border-line-strong bg-white px-3 text-[13px] hover:border-ink">
            <Upload className="size-4" aria-hidden /> Agregar más fotos
            <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => void add("extra", e.target.files)} />
          </label>
          <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-sm border border-line-strong bg-white px-3 text-[13px] hover:border-ink sm:hidden">
            <Camera className="size-4" aria-hidden /> Usar cámara
            <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => void add("extra", e.target.files)} />
          </label>
          {value.filter((p) => p.slot === "extra").map((p) => (
            <span key={p.id} className="relative size-14 overflow-hidden rounded-sm border border-line">
              <MediaImage mediaRef={p.mediaId} alt={p.name} className="h-full w-full" />
              <button type="button" onClick={() => remove(p)} className="absolute top-0.5 right-0.5 cursor-pointer rounded-full bg-white/90 p-0.5" aria-label={`Quitar ${p.name}`}>
                <Trash2 className="size-3 text-danger" />
              </button>
            </span>
          ))}
        </div>
      )}
      {(problem || error) && (
        <p role="alert" className="mt-2 text-[13px] text-danger">
          {problem ?? error}
        </p>
      )}
      <p className="mt-2 text-[12px] text-ink-faint">Las fotos se guardan solo en este navegador. Formatos de imagen hasta {MAX_MB} MB.</p>
    </fieldset>
  );
}

function SlotDrop({ inputId, busy, onFiles, filled, label, required, children }: { inputId: string; busy: boolean; onFiles: (f: FileList | null) => void; filled: boolean; label: string; required?: boolean; children: React.ReactNode }) {
  const [over, setOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <label
      htmlFor={inputId}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        onFiles(e.dataTransfer.files);
      }}
      className={cn(
        "relative flex aspect-[4/3] cursor-pointer items-center justify-center overflow-hidden rounded-md border border-dashed transition-colors",
        filled ? "border-transparent" : "border-line-strong bg-white hover:border-ink",
        over && "border-olive-deep bg-olive-soft/40",
      )}
    >
      <input ref={inputRef} id={inputId} type="file" accept="image/*" className="sr-only" aria-label={`${filled ? "Reemplazar" : "Subir"} foto: ${label}${required ? " (obligatoria)" : ""}`} onChange={(e) => onFiles(e.target.files)} />
      {children}
      {busy && (
        <span className="absolute inset-0 flex items-center justify-center bg-white/70">
          <span className="size-5 animate-spin rounded-full border-2 border-line-strong border-r-ink" aria-hidden />
        </span>
      )}
    </label>
  );
}
