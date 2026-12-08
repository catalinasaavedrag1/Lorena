import type { ConfiguratorSchema } from "@/domain";
import { cortinas } from "./cortinas";
import { manteles } from "./manteles";
import { sabanas } from "./sabanas";
import { fundas } from "./fundas";
import { cojines } from "./cojines";
import { tapiceria } from "./tapiceria";

export function buildConfigurators(updatedAt: string): ConfiguratorSchema[] {
  return [cortinas, manteles, sabanas, fundas, cojines, tapiceria].map((s) => ({ ...structuredClone(s), updatedAt }));
}
