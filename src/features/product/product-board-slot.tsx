"use client";

import type { Product } from "@/domain";
import { AddToBoardButton } from "@/features/boards/add-to-board-button";

/** Acceso a "Guardar en tablero" desde la ficha de producto. */
export function ProductBoardSlot({ product, variantId }: { product: Product; variantId?: string }) {
  return (
    <div className="-mt-2">
      <AddToBoardButton item={{ kind: "product", refId: product.id, variantId, label: product.name }} variant="inline" />
    </div>
  );
}
