import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui/feedback";
import { RoomView } from "@/features/rooms/room-view";

export const metadata = { title: "Ambiente", description: "Compra el look completo de un ambiente decorado con textiles a medida." };

export default function RoomPage(props: PageProps<"/ambientes/[slug]">) {
  return (
    <Suspense fallback={<PageSkeleton rows={1} />}>
      <RoomView params={props.params} />
    </Suspense>
  );
}
