/** o desenho de uma tela carregando: cabeçalho, cinco números e dois painéis, no lugar de uma página branca */
import { Skeleton } from "@/components/ui/skeleton";

const PanelSkeleton = ({ lines }: { lines: number }) => (
  <div className="overflow-hidden rounded-lg border border-primary/30 bg-card">
    <div className="flex items-center gap-2 border-b-2 border-primary/40 px-3 py-2">
      <Skeleton className="h-6 w-6 rounded-md" />
      <Skeleton className="h-4 w-36" />
    </div>
    <div className="divide-y divide-primary/15">
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} className="flex items-center gap-3 px-3 py-2">
          <Skeleton className="h-4 w-4 rounded-full" />
          <Skeleton className="h-3.5 flex-1" style={{ maxWidth: `${70 - (i % 3) * 12}%` }} />
          <Skeleton className="h-3.5 w-12" />
        </div>
      ))}
    </div>
  </div>
);

const PageSkeleton = () => (
  <div className="space-y-3" aria-busy="true" aria-label="Carregando a tela">
    <div className="border-b-2 border-primary/40 pb-2.5">
      <Skeleton className="h-7 w-64 max-w-full" />
      <Skeleton className="mt-1.5 h-4 w-96 max-w-full" />
    </div>
    <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className="rounded-lg border border-primary/30 bg-card px-3 py-2">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="mt-1.5 h-6 w-20" />
          <Skeleton className="mt-1 h-3 w-24" />
        </div>
      ))}
    </div>
    <div className="grid gap-3 lg:grid-cols-[1fr_21rem]">
      <PanelSkeleton lines={5} />
      <PanelSkeleton lines={4} />
    </div>
  </div>
);

export default PageSkeleton;
