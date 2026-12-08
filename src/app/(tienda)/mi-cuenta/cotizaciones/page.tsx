import { QuotesList } from "@/features/quotes-client/quotes-list";

export const metadata = { title: "Mis cotizaciones", description: "Revisa presupuestos, aprueba alternativas y paga abonos." };

export default function QuotesPage() {
  return <QuotesList />;
}
