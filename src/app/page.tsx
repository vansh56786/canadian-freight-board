
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Load = {
  id: string;
  origin: string;
  destination: string;
  equipment: string;
  rate: number | string;
  status: string;
};

const fallbackLoads: Load[] = [
  { id: "CFB-1001", origin: "Toronto, ON", destination: "Montreal, QC", equipment: "Dry Van", rate: 2450, status: "Available" },
  { id: "CFB-1002", origin: "Vancouver, BC", destination: "Calgary, AB", equipment: "Reefer", rate: 3200, status: "Available" },
  { id: "CFB-1003", origin: "Winnipeg, MB", destination: "Toronto, ON", equipment: "Flatbed", rate: 2850, status: "Booked" },
  { id: "CFB-1004", origin: "Ottawa, ON", destination: "Quebec City, QC", equipment: "Dry Van", rate: 1650, status: "Available" },
];

const stats = [
  { label: "Active Loads", value: "248", change: "+12.5%" },
  { label: "Available Trucks", value: "186", change: "+8.2%" },
  { label: "Total Brokers", value: "64", change: "+5.4%" },
  { label: "Loads Booked", value: "132", change: "+18.7%" },
];

const lanes = [
  { route: "Toronto → Montreal", distance: "542 km", rate: "$2.10/km" },
  { route: "Vancouver → Calgary", distance: "971 km", rate: "$2.35/km" },
  { route: "Toronto → Ottawa", distance: "450 km", rate: "$1.95/km" },
  { route: "Calgary → Edmonton", distance: "300 km", rate: "$2.05/km" },
];

const navigation = [
  { name: "Dashboard", href: "/" },
  { name: "Find Loads", href: "/find-loads" },
  { name: "Post a Load", href: "/post-load" },
  { name: "Truck Board", href: "/truck-board" },
  { name: "Carrier Directory", href: "/carrier-directory" },
  { name: "Lane Rates", href: "/lane-rates" },
  { name: "Bookings", href: "/bookings" },
  { name: "Documents", href: "/documents" },
  { name: "Subscription", href: "/subscription" },
  { name: "Settings", href: "/settings" },
];

function formatCAD(rate: number | string) {
  const amount = Number(rate);

  if (!Number.isFinite(amount)) {
    return String(rate);
  }

  return new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency: "CAD",
    maximumFractionDigits: 2,
  }).format(amount);
}

export default function Home() {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const [loads, setLoads] = useState<Load[]>(fallbackLoads);
  const [loadsLoading, setLoadsLoading] = useState(true);
  const [loadsError, setLoadsError] = useState("");

  const [userName, setUserName] = useState("User");
  const [userEmail, setUserEmail] = useState("");
  const [userRole, setUserRole] = useState("Account");
  const [userInitial, setUserInitial] = useState("U");

  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut();

      if (error) throw error;

      router.replace("/login");
      router.refresh();
    } catch (error) {
      console.error("Logout error:", error);
      alert(
        error instanceof Error
          ? error.message
          : "Unable to log out. Please try again."
      );
      setLoggingOut(false);
    }
  }

  // Fetch user information from Supabase profiles table
  useEffect(() => {
    let active = true;

    async function fetchUser() {
      try {
        const supabase = createClient();

        const { data: authData, error: authError } =
          await supabase.auth.getUser();

        if (authError) throw authError;

        if (!authData.user || !active) return;

        const user = authData.user;

        const { data: profile, error: profileError } =
          await supabase
            .from("profiles")
            .select("full_name, user_role")
            .eq("user_id", user.id)
            .maybeSingle();

        if (profileError) throw profileError;

        if (!active) return;

        const name =
          profile?.full_name ||
          user.email?.split("@")[0] ||
          "User";

        const role = profile?.user_role || "account";

        setUserName(name);
        setUserEmail(user.email || "");
        setUserRole(
          role.charAt(0).toUpperCase() + role.slice(1)
        );
        setUserInitial(
          name.trim().charAt(0).toUpperCase() || "U"
        );
      } catch (error) {
        console.error("Supabase profile fetch error:", error);
      }
    }

    fetchUser();

    return () => {
      active = false;
    };
  }, []);

  // Fetch recent loads
  useEffect(() => {
    let active = true;

    async function fetchLoads() {
      try {
        const supabase = createClient();

        const { data, error } = await supabase
          .from("loads")
          .select("id, origin, destination, equipment, rate, status")
          .order("created_at", { ascending: false })
          .limit(4);

        if (error) throw error;

        if (active && data) {
          setLoads(data as Load[]);
          setLoadsError("");
        }
      } catch (error) {
        console.error("Supabase loads fetch error:", error);

        if (active) {
          setLoadsError(
            "Unable to load live data. Showing sample loads."
          );
        }
      } finally {
        if (active) {
          setLoadsLoading(false);
        }
      }
    }

    fetchLoads();

    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="min-h-screen bg-[#F3F5F8] text-slate-800">
      <div className="flex min-h-screen">

        {/* Desktop Sidebar */}
        <aside className="hidden min-h-screen w-64 shrink-0 flex-col bg-[#142D4E] p-6 text-white md:flex">
          <div className="mb-10">
            <h1 className="text-2xl font-extrabold tracking-tight">
              CFB<span className="text-blue-400">.</span>
            </h1>
            <p className="mt-1 text-xs text-slate-300">
              Canadian Freight Board
            </p>
          </div>

          <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-slate-400">
            Main Menu
          </p>

          <nav className="space-y-2">
            {navigation.map((item) => (
              <a
                key={item.name}
                href={item.href}
                className={`block rounded-lg px-4 py-3 text-sm transition ${
                  item.name === "Dashboard"
                    ? "bg-[#315F89] font-semibold text-white"
                    : item.name === "Subscription"
                    ? "border border-blue-400/30 text-blue-200 hover:bg-white/10 hover:text-white"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                {item.name}
              </a>
            ))}
          </nav>

          <div className="mt-12 rounded-xl border border-white/10 bg-white/5 p-4">
            <p className="text-sm font-semibold">Need assistance?</p>
            <p className="mt-2 text-xs leading-5 text-slate-300">
              Contact the Canadian Freight Board support team.
            </p>
            <button className="mt-4 w-full rounded-lg bg-white px-3 py-2 text-sm font-semibold text-[#142D4E]">
              Get Support
            </button>
          </div>

          <div className="mt-auto border-t border-white/10 pt-5">
            <p className="text-sm font-semibold">{userName}</p>
            <p className="mt-1 break-all text-xs text-slate-400">
              {userEmail}
            </p>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="mt-5 w-full rounded-lg border border-white/20 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loggingOut ? "Logging out..." : "Logout"}
            </button>
          </div>
        </aside>

        {/* Mobile Sidebar */}
        {menuOpen && (
          <div className="fixed inset-0 z-50 md:hidden">
            <button
              type="button"
              aria-label="Close menu"
              onClick={() => setMenuOpen(false)}
              className="absolute inset-0 h-full w-full bg-black/50"
            />

            <aside className="relative z-10 flex h-full w-[280px] max-w-[85vw] flex-col overflow-y-auto bg-[#142D4E] p-6 text-white shadow-2xl">
              <div className="mb-10 flex items-center justify-between">
                <div>
                  <h1 className="text-2xl font-extrabold tracking-tight">
                    CFB<span className="text-blue-400">.</span>
                  </h1>
                  <p className="mt-1 text-xs text-slate-300">
                    Canadian Freight Board
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close navigation"
                  className="rounded-lg px-3 py-2 text-2xl text-white hover:bg-white/10"
                >
                  ×
                </button>
              </div>

              <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-slate-400">
                Main Menu
              </p>

              <nav className="space-y-2">
                {navigation.map((item) => (
                  <a
                    key={item.name}
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className={`block rounded-lg px-4 py-3 text-sm transition ${
                      item.name === "Dashboard"
                        ? "bg-[#315F89] font-semibold text-white"
                        : item.name === "Subscription"
                        ? "border border-blue-400/30 text-blue-200 hover:bg-white/10 hover:text-white"
                        : "text-slate-300 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    {item.name}
                  </a>
                ))}
              </nav>

              <div className="mt-10 rounded-xl border border-white/10 bg-white/5 p-4">
                <p className="text-sm font-semibold">Need assistance?</p>
                <p className="mt-2 text-xs leading-5 text-slate-300">
                  Contact the Canadian Freight Board support team.
                </p>
                <button className="mt-4 w-full rounded-lg bg-white px-3 py-2 text-sm font-semibold text-[#142D4E]">
                  Get Support
                </button>
              </div>

              <div className="mt-auto border-t border-white/10 pt-5">
                <p className="text-sm font-semibold">{userName}</p>
                <p className="mt-1 break-all text-xs text-slate-400">
                  {userEmail}
                </p>

                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="mt-5 w-full rounded-lg border border-white/20 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loggingOut ? "Logging out..." : "Logout"}
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* Main Content */}
        <section className="min-w-0 flex-1">

          {/* Header */}
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-4 md:gap-4 md:px-8 md:py-5">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                aria-label="Open navigation menu"
                aria-expanded={menuOpen}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-xl text-[#142D4E] transition hover:bg-slate-100 md:hidden"
              >
                ☰
              </button>

              <div>
                <p className="text-xs text-slate-500 md:text-sm">
                  Canadian Freight Board
                </p>
                <h2 className="mt-1 text-lg font-bold text-[#142D4E] md:text-xl">
                  {userRole} Dashboard
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2 md:gap-3">
              <button className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium md:px-4 md:text-sm">
                Notifications
              </button>

              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#315F89] text-sm font-bold text-white md:h-10 md:w-10 md:text-base">
                {userInitial}
              </div>
            </div>
          </header>

          <div className="p-4 md:p-8">

            {/* Welcome */}
            <div className="mb-6 flex flex-col items-start gap-4 md:mb-7 md:flex-row md:items-center md:justify-between">
              <div>
                <h3 className="text-xl font-bold text-[#142D4E] md:text-2xl">
                  Welcome back, {userName}!
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Here is what is happening with your freight business today.
                </p>
              </div>

              <a
                href="/post-load"
                className="w-full rounded-lg bg-[#315F89] px-5 py-3 text-center text-sm font-semibold text-white shadow-sm transition hover:bg-[#142D4E] md:w-auto"
              >
                + Post New Load
              </a>
            </div>

            {/* Statistics */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm md:p-5"
                >
                  <p className="text-xs text-slate-500 md:text-sm">
                    {stat.label}
                  </p>

                  <div className="mt-2 flex flex-wrap items-end justify-between gap-1 md:mt-3">
                    <h4 className="text-2xl font-bold text-[#142D4E] md:text-3xl">
                      {stat.value}
                    </h4>
                    <span className="text-xs font-semibold text-green-600 md:text-sm">
                      {stat.change}
                    </span>
                  </div>

                  <p className="mt-2 text-[10px] text-slate-400 md:mt-3 md:text-xs">
                    Compared to last month
                  </p>
                </div>
              ))}
            </div>

            {/* Recent Loads */}
            <div className="mt-6 rounded-xl border border-slate-200 bg-white shadow-sm md:mt-8">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4 md:p-5">
                <div>
                  <h4 className="font-bold text-[#142D4E]">
                    Recent Loads
                  </h4>
                  <p className="mt-1 text-xs text-slate-500">
                    Latest freight listings
                  </p>
                </div>

                <a
                  href="/find-loads"
                  className="text-sm font-semibold text-[#315F89]"
                >
                  View All →
                </a>
              </div>

              {loadsLoading && (
                <p className="px-5 py-3 text-xs text-slate-500">
                  Loading latest loads...
                </p>
              )}

              {loadsError && (
                <p className="px-5 py-3 text-xs text-amber-600">
                  {loadsError}
                </p>
              )}

              <div className="overflow-x-auto">
                <table className="w-full min-w-[650px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-4">Load ID</th>
                      <th className="px-5 py-4">Origin</th>
                      <th className="px-5 py-4">Destination</th>
                      <th className="px-5 py-4">Equipment</th>
                      <th className="px-5 py-4">Rate</th>
                      <th className="px-5 py-4">Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {loads.map((load) => (
                      <tr
                        key={load.id}
                        className="border-t border-slate-100"
                      >
                        <td className="px-5 py-4 font-semibold text-[#315F89]">
                          {load.id}
                        </td>
                        <td className="px-5 py-4">{load.origin}</td>
                        <td className="px-5 py-4">{load.destination}</td>
                        <td className="px-5 py-4">{load.equipment}</td>
                        <td className="px-5 py-4 font-semibold">
                          {formatCAD(load.rate)}
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              load.status === "Available"
                                ? "bg-green-100 text-green-700"
                                : "bg-blue-100 text-blue-700"
                            }`}
                          >
                            {load.status}
                          </span>
                        </td>
                      </tr>
                    ))}

                    {!loadsLoading && loads.length === 0 && (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-5 py-8 text-center text-sm text-slate-500"
                        >
                          No loads found in the database.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Lane Rates */}
            <div className="mt-6 rounded-xl border border-slate-200 bg-white shadow-sm md:mt-8">
              <div className="border-b border-slate-100 p-4 md:p-5">
                <h4 className="font-bold text-[#142D4E]">
                  Current Lane Rates
                </h4>
                <p className="mt-1 text-xs text-slate-500">
                  Illustrative demo rates in Canadian dollars
                </p>
              </div>

              <div className="divide-y divide-slate-100">
                {lanes.map((lane) => (
                  <div
                    key={lane.route}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-5 md:py-4"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        {lane.route}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Distance: {lane.distance}
                      </p>
                    </div>
                    <p className="text-sm font-bold text-[#315F89]">
                      {lane.rate}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer */}
            <footer className="mt-8 pb-4 text-center text-xs text-slate-400">
              © 2026 Canadian Freight Board. Demo version.
              <br />
              All loads and lane rates shown are fictional sample data.
            </footer>

          </div>
        </section>
      </div>
    </main>
  );
}
