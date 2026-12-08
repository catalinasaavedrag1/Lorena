import type { ID, ISODateTime, MediaRef } from "./common";
import type { ConfiguratorId } from "./configurator";
import type { FabricChoice } from "./fabric";
import type { RoomType } from "./content";

export interface AdvisorContext {
  room?: RoomType;
  budget?: "hasta-100" | "100-300" | "300-600" | "600-mas";
  styles: string[];
  colors: string[];
}

export interface AdvisorRecommendation {
  title: string;
  productIds: ID[];
  fabrics: FabricChoice[];
  palettes: Array<{ name: string; colors: string[] }>;
  configuratorIds: ConfiguratorId[];
  tips: string[];
}

export interface AdvisorMessage {
  id: ID;
  role: "user" | "assistant";
  text: string;
  at: ISODateTime;
  attachments?: Array<{ mediaId: MediaRef; name: string }>;
  recommendation?: AdvisorRecommendation;
  /** Toda respuesta del asistente es demostrativa (sin IA real). */
  demo: boolean;
}

export interface AdvisorConversation {
  id: ID;
  customerId?: ID;
  title: string;
  context: AdvisorContext;
  messages: AdvisorMessage[];
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

/**
 * Contrato para una futura integración con un servicio de asesoría real.
 * La implementación actual (services/advisor.service.ts) es una simulación basada en reglas.
 */
export interface AdvisorEngine {
  reply(input: {
    conversation: AdvisorConversation;
    message: AdvisorMessage;
  }): Promise<AdvisorMessage>;
}
