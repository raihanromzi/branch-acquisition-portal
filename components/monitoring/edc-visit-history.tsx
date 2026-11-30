import type { EdcVisitRecord } from "@/src/types/edc"

const ROOT_CAUSE_LABELS: Record<string, string> = {
  PAPER_OUT: "Kertas thermal habis",
  SIM_SIGNAL_DEAD: "SIM / sinyal mati",
  CASHIER_UNTRAINED: "Kasir belum terlatih",
  COMPETITOR_PROMO: "Promo kompetitor",
  STORE_CLOSED: "Toko tutup / pindah",
  OTHER: "Lainnya",
}

export function EdcVisitHistory({ visits }: { visits: EdcVisitRecord[] }) {
  if (visits.length === 0) {
    return <p className="py-6 text-center text-xs text-muted-foreground">Belum ada riwayat kunjungan.</p>
  }

  return (
    <ol className="space-y-3 border-l border-border pl-4">
      {visits.map((visit) => (
        <li
          key={visit.id}
          className="relative text-xs text-muted-foreground before:absolute before:-left-[21px] before:top-1.5 before:size-2 before:rounded-full before:bg-primary"
        >
          <p className="font-semibold text-foreground">
            {ROOT_CAUSE_LABELS[visit.rootCause] ?? visit.rootCause}
          </p>
          <p className="mt-0.5 text-[11px] tabular-nums text-muted-foreground">
            {new Date(visit.visitDate).toLocaleString("id-ID")} · {visit.visitorName}
          </p>
          <p className="mt-1 leading-relaxed text-foreground">{visit.actionTaken}</p>
          {visit.notes ? <p className="mt-0.5 italic text-muted-foreground">{visit.notes}</p> : null}
        </li>
      ))}
    </ol>
  )
}
