"use client";

import { useEffect, useState } from "react";
import { Shield, Lock } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import { toast } from "sonner";

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch("/api/admin/users")
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok) throw new Error(json.error || "Forbidden");
        return json;
      })
      .then((json) => setUsers(json.users || []))
      .catch((err) => setError(err.message));
  }, []);

  async function toggleBan(u) {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: u._id, isBanned: !u.isBanned }),
    });
    if (res.ok) {
      setUsers((prev) => prev.map((item) => (item._id === u._id ? { ...item, isBanned: !u.isBanned } : item)));
      toast.success("User status updated");
    } else {
      toast.error("Admin role required");
    }
  }

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto space-y-5">
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Shield className="h-6 w-6 text-[#25F4EE]" /> Manage Users
        </h1>

        {error ? (
          <div className="rounded-2xl bg-[#111111] border border-white/10 p-10 text-center text-zinc-400">
            <Lock className="h-8 w-8 text-[#FE2C55] mx-auto mb-2" />
            {error}
          </div>
        ) : (
          <div className="rounded-2xl bg-[#111111] border border-white/10 overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#191919] text-zinc-400 text-xs uppercase">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-white/5">
                    <td className="px-4 py-3 font-semibold text-white">@{u.username}</td>
                    <td className="px-4 py-3 text-zinc-400">{u.email}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded bg-white/10 text-xs text-zinc-200">{u.role}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={u.isBanned ? "text-[#FE2C55] text-xs font-semibold" : "text-emerald-400 text-xs font-semibold"}>
                        {u.isBanned ? "Suspended" : "Active"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => toggleBan(u)}
                        className="px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs text-white cursor-pointer"
                      >
                        {u.isBanned ? "Unban" : "Ban"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppShell>
  );
}
