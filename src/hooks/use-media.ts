"use client";

import { useEffect, useState } from "react";
import { getMedia, isMediaRef } from "@/lib/idb";

/** URL de objeto para una imagen guardada en IndexedDB (`idb:<id>`). */
export function useMediaUrl(ref: string | undefined) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!isMediaRef(ref)) return;
    let active = true;
    let objectUrl: string | null = null;
    getMedia(ref).then((m) => {
      if (!active || !m) return;
      objectUrl = URL.createObjectURL(m.blob);
      setUrl(objectUrl);
    });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      setUrl(null);
    };
  }, [ref]);
  return url;
}
