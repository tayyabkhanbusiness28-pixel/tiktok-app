"use client";

import { useEffect, useState } from "react";
import { Flag, Lock } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import { toast } from "sonner";

export default function AdminReportsPage() {
  const [reports, setReports] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch("/api/admin/reports")
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok) throw new Error(json.error || "Forbidden");
        return json;
      })
      .then((json) => setReports(json.reports || []))
      .catch((err) => setError(err.message));
  }, []);

  async function updateStatus(reportId, status) {
    const res = await fetch("/api/admin/reports", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reportId, status }),
    });
    if (res.ok) {
      setReports((prev) => prev.map((r) => (r._id === reportId ? { ...r, status } : r)));
      toast.success(`Report marked ${status}`);
    }
  }

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto space-y-5">
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Flag className="h-6 w-6 text-[#FE2C55]" /> Moderation Reports
        </h1>
        {error ? (
          <div className="rounded-2xl bg-[#111111] border border-white/10 p-10 text-center text-zinc-400">
            <Lock className="h-8 w-8 text-[#FE2C55] mx-auto mb-2" />
            {error}
          </div>
        ) : reports.length === 0 ? (
          <div className="rounded-2xl bg-[#111111] border border-white/10 p-10 text-center text-zinc-400 text-sm">
            No open moderation reports.
          </div>
        ) : (
          <div className="space-y-3">
            {reports.map((r) => (
              <div key={r._id} className="rounded-2xl bg-[#111111] border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-bold text-white">
                    {r.reason} <span className="text-xs font-normal text-zinc-400">({r.targetType})</span>
                  </p>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Reported by @{r.reporter?.username || "user"} • Status: {r.status}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => updateStatus(r._id, "resolved")}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 text-xs font-semibold cursor-pointer"
                  >
                    Resolve
                  </button>
                  <button
                    onClick={() => updateStatus(r._id, "dismissed")}
                    className="px-3 py-1.5 rounded-lg bg-white/10 text-zinc-300 text-xs font-semibold cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
