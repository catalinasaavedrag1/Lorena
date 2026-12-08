import type { SceneLayout } from "@/domain";

/**
 * Elementos interactivos de cada composición de ambiente (posición en % sobre la imagen).
 * Compartido entre el arte procedural y los datos de ambientes.
 */
export const SCENE_SLOTS: Record<SceneLayout, Record<string, { x: number; y: number; label: string }>> = {
  bedroom: {
    curtain: { x: 11, y: 44, label: "Cortinas" },
    headboard: { x: 61, y: 37, label: "Respaldo" },
    pillows: { x: 49, y: 49, label: "Fundas de almohada" },
    cushion: { x: 61, y: 53, label: "Cojines" },
    duvet: { x: 46, y: 69, label: "Ropa de cama" },
    throw: { x: 79, y: 71, label: "Manta" },
  },
  living: {
    curtain: { x: 88, y: 40, label: "Cortinas" },
    sofa: { x: 30, y: 72, label: "Funda de sofá" },
    cushion: { x: 21, y: 57, label: "Cojín" },
    cushion2: { x: 44, y: 57, label: "Cojín" },
    throw: { x: 57, y: 69, label: "Manta" },
    armchair: { x: 77, y: 71, label: "Sillón" },
  },
  dining: {
    curtain: { x: 15, y: 38, label: "Cortinas" },
    runner: { x: 50, y: 60, label: "Camino de mesa" },
    tablecloth: { x: 44, y: 79, label: "Mantel" },
    napkin: { x: 66, y: 61, label: "Servilletas" },
    chair: { x: 86, y: 74, label: "Funda de silla" },
  },
  terrace: {
    curtain: { x: 9, y: 42, label: "Cortinas exteriores" },
    sofa: { x: 46, y: 74, label: "Tapiz exterior" },
    cushion: { x: 37, y: 60, label: "Cojín exterior" },
    cushion2: { x: 57, y: 60, label: "Cojín exterior" },
    throw: { x: 76, y: 69, label: "Manta" },
  },
  kids: {
    curtain: { x: 84, y: 40, label: "Cortinas" },
    duvet: { x: 40, y: 72, label: "Ropa de cama" },
    cushion: { x: 28, y: 57, label: "Cojín" },
    throw: { x: 58, y: 78, label: "Manta" },
  },
  commercial: {
    curtain: { x: 9, y: 38, label: "Cortinas" },
    tablecloth: { x: 33, y: 80, label: "Mantelería" },
    napkin: { x: 36, y: 66, label: "Servilletas" },
    chair: { x: 57, y: 78, label: "Tapizado de sillas" },
    sofa: { x: 84, y: 68, label: "Banqueta tapizada" },
  },
};
