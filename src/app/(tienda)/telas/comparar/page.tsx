import { FabricCompareView } from "@/features/fabrics/fabric-compare";

export const metadata = {
  title: "Comparar telas",
  description: "Compara hasta cuatro telas: precio por metro, composición, resistencia, gramaje, transparencia y usos.",
};

export default function FabricComparePage() {
  return <FabricCompareView />;
}
