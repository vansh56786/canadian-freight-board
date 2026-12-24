
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type AdminProfile = {
  user_id: string;
  full_name: string | null;
  company: string | null;
  phone: string | null;
  user_role: string;
};

const adminModules = [
  {
    title: "Customer Companies",
    description: "Manage company workspaces, customer accounts and members.",
    icon: "🏢",
    href: "/admin/companies",
    ready: true,
  },
  {
    title: "Subscriptions",
    description: "Manage company plans, subscriptions and billing status.",
    icon: "📋",
    href: "/admin/companies/subscriptions",
    ready: true,
  },
  {
    title: "Payments & Revenue",
    description: "Manage payments, invoices and subscription revenue.",
    icon: "💳",
    href: "",
    ready: false,
  },
  {
    title: "Platform Monitoring",
    description: "Monitor platform activity, errors and system health.",
    icon: "📊",
    href: "",
    ready: false,
  },
  {
    title: "Support Management",
    description: "Manage customer support requests and tickets.",
    icon: "🎧",
    href: "",
    ready: false,
  },
];

export default function AdminPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [usersLoading, setUsersLoading] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [userName, setUserName] = useState("Platform Owner");
  const [userEmail, setUserEmail] = useState("");
  const [users, setUsers] = useState<AdminProfile[]>([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [errorMessage, setErrorMessage] = useState("");

  const loadUsers = useCallback(async () => {
    setUsersLoading(true);
    setErrorMessage("");

    const supabase = createClient();

    const { data, error } = await supabase
      .from("profiles")
      .select("user_id, full_name, company, phone, user_role")
      .order("full_name", { ascending: true });

    if (error) {
      console.error("User loading error:", error);
      setErrorMessage(error.message);
      setUsers([]);
    } else {
      setUsers((data || []) as AdminProfile[]);
    }

    setUsersLoading(false);
  }, []);

  useEffect(() => {
    let active = true;

    async function verifyAdmin() {
      const supabase = createClient();

      try {
        const { data: authData, error: authError } =
          await supabase.auth.getUser();

        if (authError || !authData.user) {
          router.replace("/login");
          return;
        }

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("full_name, user_role")
          .eq("user_id", authData.user.id)
          .maybeSingle();

        if (profileError || profile?.user_role !== "admin") {
          router.replace("/");
          return;
        }

        if (!active) return;

        setUserName(
          profile.full_name ||
            authData.user.email?.split("@")[0] ||
            "Platform Owner"
        );

        setUserEmail(authData.user.email || "");

        await loadUsers();
      } catch (error) {
        console.error("Admin verification error:", error);
        router.replace("/");
      } finally {
        if (active) setLoading(false);
      }
    }

    verifyAdmin();

    return () => {
      active = false;
    };
  }, [router, loadUsers]);

  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.signOut({
        scope: "local",
      });

      if (error) {
        console.error("Logout error:", error);
        alert("Logout failed: " + error.message);
        setLoggingOut(false);
        return;
      }

      window.location.replace("/login");
    } catch (error) {
      console.error("Logout error:", error);
      alert("Logout failed. Please try again.");
      setLoggingOut(false);
    }
  }

  const brokerCount = users.filter(
    (user) => user.user_role === "broker"
  ).length;

  const carrierCount = users.filter(
    (user) => user.user_role === "carrier"
  ).length;

  const adminCount = users.filter(
    (user) => user.user_role === "admin"
  ).length;

  const filteredUsers = useMemo(() => {
    const term = search.toLowerCase().trim();

    return users.filter((user) => {
      const matchesRole =
        roleFilter === "all" || user.user_role === roleFilter;

      const matchesSearch =
        !term ||
        (user.full_name || "").toLowerCase().includes(term) ||
        (user.company || "").toLowerCase().includes(term) ||
        (user.phone || "").toLowerCase().includes(term) ||
        user.user_id.toLowerCase().includes(term);

      return matchesRole && matchesSearch;
    });
  }, [users, search, roleFilter]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F3F5F8]">
        <p className="text-sm font-semibold text-[#142D4E]">
          Verifying Admin access...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F3F5F8] text-slate-800">
      <div className="flex min-h-screen">
        <aside className="hidden w-64 shrink-0 flex-col bg-[#142D4E] p-6 text-white md:flex">
          <div className="mb-10">
            <h1 className="text-2xl font-extrabold">
              CFB<span className="text-blue-400">.</span>
            </h1>
            <p className="mt-1 text-xs text-slate-300">
              Platform Administration
            </p>
          </div>

          <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-slate-400">
            Owner Menu
          </p>

          <nav className="space-y-2">
            <Link
              href="/admin"
              className="block rounded-lg bg-[#315F89] px-4 py-3 text-sm font-semibold"
            >
              Admin Overview
            </Link>

            <Link
              href="/admin/companies"
              className="block rounded-lg px-4 py-3 text-sm text-slate-300 hover:bg-white/10"
            >
              Customer Companies
            </Link>

            <Link
              href="/admin/companies/subscriptions"
              className="block rounded-lg px-4 py-3 text-sm text-slate-300 hover:bg-white/10"
            >
              Subscriptions
            </Link>

            <Link
              href="/"
              className="block rounded-lg px-4 py-3 text-sm text-slate-300 hover:bg-white/10"
            >
              Main Dashboard
            </Link>

            <Link
              href="/settings"
              className="block rounded-lg px-4 py-3 text-sm text-slate-300 hover:bg-white/10"
            >
              Account Settings
            </Link>
          </nav>

          <div className="mt-auto border-t border-white/10 pt-5">
            <p className="text-sm font-semibold">{userName}</p>

            <p className="mt-1 break-all text-xs text-slate-400">
              {userEmail}
            </p>

            <p className="mt-3 inline-block rounded-full bg-green-500/20 px-3 py-1 text-xs font-semibold text-green-300">
              Platform Admin
            </p>

            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={loggingOut}
              className="mt-5 w-full rounded-lg border border-white/20 px-4 py-2.5 text-sm font-semibold hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loggingOut ? "Logging out..." : "Logout"}
            </button>
          </div>
        </aside>

        <section className="min-w-0 flex-1">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-5 md:px-8">
            <div>
              <p className="text-xs text-slate-500">
                Canadian Freight Board
              </p>
              <h2 className="mt-1 text-xl font-bold text-[#142D4E]">
                Platform Admin Panel
              </h2>
            </div>

            <span className="rounded-lg bg-blue-50 px-4 py-2 text-sm font-semibold text-[#315F89]">
              Owner Account
            </span>
          </header>

          <div className="p-4 md:p-8">
            <div className="mb-8">
              <h3 className="text-2xl font-bold text-[#142D4E]">
                Welcome, {userName}!
              </h3>
              <p className="mt-2 text-sm text-slate-500">
                Manage your Canadian Freight Board platform from one place.
              </p>
            </div>

            <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-sm text-slate-500">
                  Total Registered Users
                </p>
                <h3 className="mt-3 text-3xl font-extrabold text-[#142D4E]">
                  {users.length}
                </h3>
                <p className="mt-2 text-xs text-slate-400">
                  Database profiles
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-sm text-slate-500">Broker Accounts</p>
                <h3 className="mt-3 text-3xl font-extrabold text-blue-700">
                  {brokerCount}
                </h3>
                <p className="mt-2 text-xs text-slate-400">
                  Registered brokers
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-sm text-slate-500">Carrier Accounts</p>
                <h3 className="mt-3 text-3xl font-extrabold text-emerald-700">
                  {carrierCount}
                </h3>
                <p className="mt-2 text-xs text-slate-400">
                  Registered carriers
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-sm text-slate-500">Admin Accounts</p>
                <h3 className="mt-3 text-3xl font-extrabold text-purple-700">
                  {adminCount}
                </h3>
                <p className="mt-2 text-xs text-slate-400">
                  Platform administrators
                </p>
              </div>
            </div>

            <div className="mb-8 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-[#142D4E]">
                    User Management
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Registered Broker, Carrier and Admin profiles.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void loadUsers()}
                  disabled={usersLoading}
                  className="rounded-lg bg-[#315F89] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#142D4E] disabled:opacity-60"
                >
                  {usersLoading ? "Refreshing..." : "Refresh Users"}
                </button>
              </div>

              <div className="mt-5 grid gap-3 md:grid-cols-2">
                <input
                  type="text"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search name, company, phone or ID..."
                  className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />

                <select
                  value={roleFilter}
                  onChange={(event) => setRoleFilter(event.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
                >
                  <option value="all">All Account Roles</option>
                  <option value="broker">Broker</option>
                  <option value="carrier">Carrier</option>
                  <option value="admin">Admin</option>
                </select>
              </div>

              {errorMessage && (
                <div className="mt-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  <p className="font-semibold">Could not load users.</p>
                  <p className="mt-1 break-words">{errorMessage}</p>
                </div>
              )}

              <div className="mt-5 overflow-x-auto">
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                      <th className="px-4 py-3">User</th>
                      <th className="px-4 py-3">Company</th>
                      <th className="px-4 py-3">Phone</th>
                      <th className="px-4 py-3">Role</th>
                      <th className="px-4 py-3">User ID</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredUsers.map((user) => (
                      <tr
                        key={user.user_id}
                        className="border-b border-slate-100 hover:bg-slate-50"
                      >
                        <td className="px-4 py-4 font-semibold text-[#142D4E]">
                          {user.full_name || "Name not provided"}
                        </td>

                        <td className="px-4 py-4 text-slate-600">
                          {user.company || "Not provided"}
                        </td>

                        <td className="px-4 py-4 text-slate-600">
                          {user.phone || "Not provided"}
                        </td>

                        <td className="px-4 py-4">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              user.user_role === "admin"
                                ? "bg-purple-100 text-purple-700"
                                : user.user_role === "broker"
                                  ? "bg-blue-100 text-blue-700"
                                  : "bg-emerald-100 text-emerald-700"
                            }`}
                          >
                            {user.user_role}
                          </span>
                        </td>

                        <td className="px-4 py-4 font-mono text-xs text-slate-500">
                          {user.user_id.slice(0, 8)}...
                        </td>
                      </tr>
                    ))}

                    {!usersLoading && filteredUsers.length === 0 && (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-4 py-10 text-center text-slate-500"
                        >
                          {errorMessage
                            ? "Users could not be loaded."
                            : "No matching users found."}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <p className="mt-4 text-xs text-slate-400">
                Showing {filteredUsers.length} of {users.length} profiles.
                User email addresses are not included in this profile query.
              </p>
            </div>

            <div className="mb-5">
              <h3 className="text-lg font-bold text-[#142D4E]">
                Platform Management Modules
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Open and manage your available platform modules.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {adminModules.map((section) => (
                <div
                  key={section.title}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-xl">
                    {section.icon}
                  </div>

                  <h4 className="mt-4 font-bold text-[#142D4E]">
                    {section.title}
                  </h4>

                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    {section.description}
                  </p>

                  {section.ready ? (
                    <Link
                      href={section.href}
                      className="mt-4 inline-flex w-full items-center justify-center rounded-lg bg-[#315F89] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#142D4E]"
                    >
                      Open Module →
                    </Link>
                  ) : (
                    <p className="mt-4 border-t border-slate-100 pt-3 text-xs font-semibold text-amber-600">
                      Setup pending
                    </p>
                  )}
                </div>
              ))}
            </div>

            <footer className="mt-10 pb-4 text-center text-xs text-slate-400">
              © 2026 Canadian Freight Board. Platform Administration.
            </footer>
          </div>
        </section>
      </div>
    </main>
  );
}
