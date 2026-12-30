import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import type { PlayerReport } from "@/lib/reports";
import { formatDateIST, formatTimeIST } from "@/lib/utils";

/** What players reported, or blocked someone for. */
export function PlayerReports({ reports, busy, onSetStatus }: { reports: PlayerReport[]; busy: boolean; onSetStatus: (id: string, status: PlayerReport["status"]) => void }) {
  const open = reports.filter((r) => r.status === "OPEN").length;
  return (
    <Card>
      <CardHeader>
        <h2 className="text-base font-bold text-black">Player reports</h2>
        <p className="mt-0.5 text-sm text-zinc-600">{open === 0 ? "Nothing waiting for you." : `${open} waiting for you.`}</p>
      </CardHeader>
      <CardContent>
        {reports.length === 0 ? (
          <p className="text-sm text-zinc-600">When a player reports or blocks someone, their reason shows here.</p>
        ) : (
          <ul className="divide-y divide-black/5">
            {reports.map((r) => (
              <li key={r.id} className={`flex flex-wrap items-start justify-between gap-3 py-4 first:pt-1 last:pb-0 ${r.status === "DONE" ? "opacity-60" : ""}`}>
                <div className="min-w-0 flex-1 basis-60 text-sm">
                  <p className="font-semibold text-black [overflow-wrap:anywhere]">
                    <Badge variant={r.kind === "REPORT" ? "danger" : "default"} className="mr-2">
                      {r.kind === "REPORT" ? "Reported" : "Blocked"}
                    </Badge>
                    {r.target_name}
                  </p>
                  <p className="mt-1 text-black">{r.reason}</p>
                  {r.details && <p className="mt-0.5 text-zinc-700 [overflow-wrap:anywhere]">{r.details}</p>}
                  <p className="mt-1 text-xs text-zinc-600">
                    By {r.reporter_name} · {formatDateIST(r.created_at)}, {formatTimeIST(r.created_at)}
                  </p>
                </div>
                <Button type="button" variant="outline" disabled={busy} onClick={() => onSetStatus(r.id, r.status === "OPEN" ? "DONE" : "OPEN")}>
                  {r.status === "OPEN" ? "Mark as done" : "Open again"}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
