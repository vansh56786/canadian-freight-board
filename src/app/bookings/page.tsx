
"use client";

import { useState } from "react";

type Booking = {
  id: string;
  loadId: string;
  broker: string;
  carrier: string;
  origin: string;
  destination: string;
  equipment: string;
  rate: number;
  date: string;
  status: "Pending" | "Confirmed" | "Rejected";
};

const initialBookings: Booking[] = [
  {
    id: "BKG-1001",
    loadId: "CFB-1001",
    broker: "Maple Star Logistics",
    carrier: "Northern Carrier Co.",
    origin: "Toronto, ON",
    destination: "Montreal, QC",
    equipment: "Dry Van",
    rate: 2450,
    date: "Dec 18, 2026",
    status: "Pending",
  },
  {
    id: "BKG-1002",
    loadId: "CFB-1002",
    broker: "Pacific Freight Group",
    carrier: "Pacific Freight Lines",
    origin: "Vancouver, BC",
    destination: "Calgary, AB",
    equipment: "Reefer",
    rate: 3200,
    date: "Dec 18, 2026",
    status: "Confirmed",
  },
  {
    id: "BKG-1003",
    loadId: "CFB-1003",
    broker: "Northern Logistics",
    carrier: "Alberta Express Logistics",
    origin: "Winnipeg, MB",
    destination: "Toronto, ON",
    equipment: "Flatbed",
    rate: 2850,
    date: "Dec 17, 2026",
    status: "Rejected",
  },
  {
    id: "BKG-1004",
    loadId: "CFB-1004",
    broker: "Capital Freight",
    carrier: "Capital Trucking",
    origin: "Ottawa, ON",
    destination: "Quebec City, QC",
    equipment: "Dry Van",
    rate: 1650,
    date: "Dec 16, 2026",
    status: "Pending",
  },
];

export default function BookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>(initialBookings);
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");

  function updateStatus(
    id: string,
    status: "Confirmed" | "Rejected"
  ) {
    setBookings((current) =>
      current.map((booking) =>
        booking.id === id ? { ...booking, status } : booking
      )
    );
  }

  const filteredBookings = bookings.filter((booking) => {
    const matchesFilter =
      filter === "All" || booking.status === filter;

    const matchesSearch =
      booking.id.toLowerCase().includes(search.toLowerCase()) ||
      booking.loadId.toLowerCase().includes(search.toLowerCase()) ||
      booking.broker.toLowerCase().includes(search.toLowerCase()) ||
      booking.carrier.toLowerCase().includes(search.toLowerCase()) ||
      booking.origin.toLowerCase().includes(search.toLowerCase()) ||
      booking.destination.toLowerCase().includes(search.toLowerCase());

    return matchesFilter && matchesSearch;
  });

  const pending = bookings.filter((b) => b.status === "Pending").length;
  const confirmed = bookings.filter((b) => b.status === "Confirmed").length;
  const rejected = bookings.filter((b) => b.status === "Rejected").length;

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

        <section className="overflow-hidden rounded-xl bg-white shadow-sm">
          <div className="border-b border-slate-100 p-6">
            <h2 className="text-xl font-bold text-[#142D4E]">
              Booking Requests
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {filteredBookings.length} bookings found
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
                {filteredBookings.map((booking) => (
                  <tr key={booking.id} className="border-t border-slate-100">
                    <td className="p-4 font-semibold text-[#315F89]">
                      {booking.id}
                    </td>
                    <td className="p-4">{booking.loadId}</td>
                    <td className="p-4">{booking.broker}</td>
                    <td className="p-4">{booking.carrier}</td>
                    <td className="p-4">
                      <div>{booking.origin}</div>
                      <div className="text-slate-400">↓ {booking.destination}</div>
                    </td>
                    <td className="p-4">{booking.equipment}</td>
                    <td className="p-4 font-bold">
                      ${booking.rate.toLocaleString("en-CA")}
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
                      {booking.status === "Pending" ? (
                        <div className="flex gap-2">
                          <button
                            onClick={() =>
                              updateStatus(booking.id, "Confirmed")
                            }
                            className="rounded-lg bg-green-600 px-3 py-2 text-xs font-semibold text-white hover:bg-green-700"
                          >
                            Accept
                          </button>
                          <button
                            onClick={() =>
                              updateStatus(booking.id, "Rejected")
                            }
                            className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700"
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

                {filteredBookings.length === 0 && (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-slate-500">
                      No bookings found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <p className="text-xs text-slate-400">
          Demo notice: These are fictional sample bookings. Status changes are
          temporary and will reset when the page is refreshed.
        </p>

      </div>
    </main>
  );
}
