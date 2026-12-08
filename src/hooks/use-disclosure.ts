"use client";

import { useCallback, useLayoutEffect, useState } from "react";

/**
 * Estado abierto/cerrado para diálogos, cajones y menús. Se reinicia al
 * ocultarse la ruta (las rutas previas se conservan ocultas con <Activity>).
 */
export function useDisclosure(initial = false) {
  const [open, setOpen] = useState(initial);
  useLayoutEffect(() => () => setOpen(false), []);
  const onOpen = useCallback(() => setOpen(true), []);
  const onClose = useCallback(() => setOpen(false), []);
  const toggle = useCallback(() => setOpen((v) => !v), []);
  return { open, setOpen, onOpen, onClose, toggle };
}
