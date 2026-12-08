/** Regiones y comunas de Chile (subconjunto representativo para la demostración). */
export interface Region {
  id: string;
  name: string;
  comunas: string[];
}

export const REGIONS: Region[] = [
  { id: "RM", name: "Región Metropolitana", comunas: [
    "Santiago", "Providencia", "Las Condes", "Vitacura", "Lo Barnechea", "Ñuñoa", "La Reina", "Peñalolén",
    "Macul", "La Florida", "Puente Alto", "San Miguel", "Estación Central", "Maipú", "Pudahuel", "Quilicura",
    "Huechuraba", "Recoleta", "Independencia", "Colina", "Chicureo", "San Bernardo", "Buin", "Talagante", "Peñaflor",
  ] },
  { id: "V", name: "Valparaíso", comunas: ["Valparaíso", "Viña del Mar", "Concón", "Quilpué", "Villa Alemana", "Los Andes", "San Antonio", "Zapallar", "Papudo"] },
  { id: "VI", name: "O'Higgins", comunas: ["Rancagua", "Machalí", "San Fernando", "Santa Cruz", "Pichilemu"] },
  { id: "VII", name: "Maule", comunas: ["Talca", "Curicó", "Linares", "Constitución"] },
  { id: "VIII", name: "Biobío", comunas: ["Concepción", "Talcahuano", "San Pedro de la Paz", "Chiguayante", "Los Ángeles"] },
  { id: "XVI", name: "Ñuble", comunas: ["Chillán", "Chillán Viejo", "San Carlos"] },
  { id: "IX", name: "La Araucanía", comunas: ["Temuco", "Pucón", "Villarrica", "Angol"] },
  { id: "XIV", name: "Los Ríos", comunas: ["Valdivia", "La Unión", "Panguipulli"] },
  { id: "X", name: "Los Lagos", comunas: ["Puerto Montt", "Puerto Varas", "Osorno", "Castro", "Frutillar"] },
  { id: "IV", name: "Coquimbo", comunas: ["La Serena", "Coquimbo", "Ovalle", "Vicuña"] },
  { id: "III", name: "Atacama", comunas: ["Copiapó", "Vallenar", "Caldera"] },
  { id: "II", name: "Antofagasta", comunas: ["Antofagasta", "Calama", "Mejillones"] },
  { id: "I", name: "Tarapacá", comunas: ["Iquique", "Alto Hospicio"] },
  { id: "XV", name: "Arica y Parinacota", comunas: ["Arica"] },
  { id: "XI", name: "Aysén", comunas: ["Coyhaique", "Puerto Aysén"] },
  { id: "XII", name: "Magallanes", comunas: ["Punta Arenas", "Puerto Natales"] },
];

export function comunasOf(regionName: string): string[] {
  return REGIONS.find((r) => r.name === regionName)?.comunas ?? [];
}
