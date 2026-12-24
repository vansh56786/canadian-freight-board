
"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Booking = {
  id: string;
  load_id: string;
  broker_id: string;
  carrier_id: string;
  broker_company: string;
  carrier_company: string;
  origin: string;
  destination: string;
  equipment: string;
  rate: number;
  status: "Pending" | "Confirmed" | "Rejected";
  created_at: string;
};

export default function BookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [userId, setUserId] = useState("");
  const [userRole, setUserRole] = useState("");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");

    const supabase = createClient();

    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError || !authData.user) {
      window.location.href = "/login";
      return;
    }

    const user = authData.user;

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("user_role")
      .eq("user_id", user.id)
      .single();

    if (profileError || !profile) {
      setErrorMessage(
        profileError?.message || "Unable to load your profile."
      );
      setLoading(false);
      return;
    }

    setUserId(user.id);
    setUserRole(profile.user_role);

    let data;
    let error;

    if (profile.user_role === "broker") {
      const result = await supabase
        .from("bookings")
        .select("*")
        .eq("broker_id", user.id)
        .order("created_at", { ascending: false });

      data = result.data;
      error = result.error;
    } else if (profile.user_role === "carrier") {
      const result = await supabase
        .from("bookings")
        .select("*")
        .eq("carrier_id", user.id)
        .order("created_at", { ascending: false });

      data = result.data;
      error = result.error;
    } else {
      setErrorMessage("Your account role is not recognized.");
      setBookings([]);
      setLoading(false);
      return;
    }

    if (error) {
      setErrorMessage(error.message);
      setBookings([]);
    } else {
      setBookings((data || []) as Booking[]);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  async function updateStatus(
    id: string,
    status: "Confirmed" | "Rejected"
  ) {
    setUpdatingId(id);
    setErrorMessage("");

    const supabase = createClient();

    const { error } = await supabase
      .from("bookings")
      .update({ status })
      .eq("id", id)
      .eq("broker_id", userId)
      .eq("status", "Pending");

    if (error) {
      setErrorMessage(error.message);
    } else {
      await fetchBookings();
    }

    setUpdatingId("");
  }

  const filteredBookings = bookings.filter((booking) => {
    const matchesFilter =
      filter === "All" || booking.status === filter;

    const searchText = search.toLowerCase();

    const matchesSearch =
      booking.id.toLowerCase().includes(searchText) ||
      booking.load_id.toLowerCase().includes(searchText) ||
      booking.broker_company.toLowerCase().includes(searchText) ||
      booking.carrier_company.toLowerCase().includes(searchText) ||
      booking.origin.toLowerCase().includes(searchText) ||
      booking.destination.toLowerCase().includes(searchText);

    return matchesFilter && matchesSearch;
  });

  const pending = bookings.filter(
    (booking) => booking.status === "Pending"
  ).length;

  const confirmed = bookings.filter(
    (booking) => booking.status === "Confirmed"
  ).length;

  const rejected = bookings.filter(
    (booking) => booking.status === "Rejected"
  ).length;

  return (
    <main className="min-h-screen bg-[#F3F5F8] p-6 md:p-10">
      <div className="mx-auto max-w-7xl space-y-8">

        <div>
          <a
            href="/"
            className="mb-5 inline-flex items-center gap-2 rounded-lg bg-[#142D4E] px-5 py-3 text-sm font-semibold text-white hover:bg-[#315F89]"
          >
            ← Back to Dashboard
          </a>

          <p className="text-sm font-semibold text-[#315F89]">
            CANADIAN FREIGHT BOARD
          </p>

          <h1 className="mt-2 text-3xl font-bold text-[#142D4E]">
            Bookings Management
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Manage carrier booking requests and load confirmations.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Total Bookings</p>
            <h2 className="mt-2 text-3xl font-bold text-[#142D4E]">
              {bookings.length}
            </h2>
          </div>

          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Pending Requests</p>
            <h2 className="mt-2 text-3xl font-bold text-amber-600">
              {pending}
            </h2>
          </div>

          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Confirmed Bookings</p>
            <h2 className="mt-2 text-3xl font-bold text-green-600">
              {confirmed}
            </h2>
          </div>

          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Rejected Bookings</p>
            <h2 className="mt-2 text-3xl font-bold text-red-600">
              {rejected}
            </h2>
          </div>
        </div>

        <section className="rounded-xl bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-[#142D4E]">
            Search Bookings
          </h2>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search booking, load, broker or carrier..."
              className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#315F89]"
            />

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm outline-none"
            >
              <option value="All">All Bookings</option>
              <option value="Pending">Pending</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>
        </section>

        {errorMessage && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {errorMessage}
          </div>
        )}

        <section className="overflow-hidden rounded-xl bg-white shadow-sm">
          <div className="border-b border-slate-100 p-6">
            <h2 className="text-xl font-bold text-[#142D4E]">
              Booking Requests
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {loading
                ? "Loading bookings..."
                : `${filteredBookings.length} bookings found`}
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="p-4">Booking ID</th>
                  <th className="p-4">Load ID</th>
                  <th className="p-4">Broker</th>
                  <th className="p-4">Carrier</th>
                  <th className="p-4">Route</th>
                  <th className="p-4">Equipment</th>
                  <th className="p-4">Rate (CAD)</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Actions</th>
                </tr>
              </thead>

              <tbody>
                {!loading &&
                  filteredBookings.map((booking) => (
                    <tr
                      key={booking.id}
                      className="border-t border-slate-100"
                    >
                      <td className="p-4 font-semibold text-[#315F89]">
                        {booking.id}
                      </td>

                      <td className="p-4">{booking.load_id}</td>
                      <td className="p-4">{booking.broker_company}</td>
                      <td className="p-4">{booking.carrier_company}</td>

                      <td className="p-4">
                        <div>{booking.origin}</div>
                        <div className="text-slate-400">
                          ↓ {booking.destination}
                        </div>
                      </td>

                      <td className="p-4">{booking.equipment}</td>

                      <td className="p-4 font-bold">
                        ${Number(booking.rate).toLocaleString("en-CA")}
                      </td>

                      <td className="p-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            booking.status === "Pending"
                              ? "bg-amber-100 text-amber-700"
                              : booking.status === "Confirmed"
                                ? "bg-green-100 text-green-700"
                                : "bg-red-100 text-red-700"
                          }`}
                        >
                          {booking.status}
                        </span>
                      </td>

                      <td className="p-4">
                        {userRole === "broker" &&
                        booking.broker_id === userId &&
                        booking.status === "Pending" ? (
                          <div className="flex gap-2">
                            <button
                              disabled={updatingId === booking.id}
                              onClick={() =>
                                updateStatus(booking.id, "Confirmed")
                              }
                              className="rounded-lg bg-green-600 px-3 py-2 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                            >
                              Accept
                            </button>

                            <button
                              disabled={updatingId === booking.id}
                              onClick={() =>
                                updateStatus(booking.id, "Rejected")
                              }
                              className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">
                            No actions
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}

                {!loading && filteredBookings.length === 0 && (
                  <tr>
                    <td
                      colSpan={9}
                      className="p-10 text-center text-slate-500"
                    >
                      No bookings found.
                    </td>
                  </tr>
                )}

                {loading && (
                  <tr>
                    <td
                      colSpan={9}
                      className="p-10 text-center text-slate-500"
                    >
                      Loading bookings...
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <p className="text-xs text-slate-400">
          Booking records are loaded from your CFB database.
        </p>
      </div>
    </main>
  );
}
