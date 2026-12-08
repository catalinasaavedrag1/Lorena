import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui/feedback";
import { BoardView } from "@/features/boards/board-view";
import { staticParams } from "@/data/seed/static-params";

export const generateStaticParams = staticParams.boards;
export const metadata = { title: "Tablero de inspiración" };

export default function Page(props: PageProps<"/tableros/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton rows={1} />}>
      <BoardView params={props.params} />
    </Suspense>
  );
}
