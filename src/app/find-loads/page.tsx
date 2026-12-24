
"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Load = {
  id: string;
  origin: string;
  destination: string;
  equipment: string;
  rate: number;
  user_id: string;
  company: string | null;
};

export default function FindLoads() {
  const supabase = createClient();

  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [equipment, setEquipment] = useState("All Equipment");
  const [loads, setLoads] = useState<Load[]>([]);
  const [searched, setSearched] = useState(false);

  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState("");
  const [userId, setUserId] = useState("");
  const [carrierCompany, setCarrierCompany] = useState("");

  const [bookingLoadId, setBookingLoadId] = useState("");
  const [requestedLoadIds, setRequestedLoadIds] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      setErrorMessage("");

      const { data: authData } = await supabase.auth.getUser();

      if (authData.user) {
        setUserId(authData.user.id);

        const { data: profile } = await supabase
          .from("profiles")
          .select("user_role, company")
          .eq("user_id", authData.user.id)
          .single();

        if (profile) {
          setUserRole(profile.user_role);
          setCarrierCompany(
            profile.company || authData.user.email || "Carrier"
          );

          if (profile.user_role === "carrier") {
            const { data: existingBookings } = await supabase
              .from("bookings")
              .select("load_id")
              .eq("carrier_id", authData.user.id)
              .in("status", ["Pending", "Confirmed"]);

            if (existingBookings) {
              setRequestedLoadIds(
                existingBookings.map((booking) => booking.load_id)
              );
            }
          }
        }
      }

      const { data, error } = await supabase
        .from("loads")
        .select(
          "id, origin, destination, equipment, rate, user_id, company"
        )
        .eq("status", "Available")
        .order("created_at", { ascending: false });

      if (error) {
        setErrorMessage(error.message);
      } else {
        setLoads((data || []) as Load[]);
      }

      setLoading(false);
    }

    loadData();
  }, []);

  const results = loads.filter((load) => {
    const matchesOrigin = load.origin
      .toLowerCase()
      .includes(origin.toLowerCase());

    const matchesDestination = load.destination
      .toLowerCase()
      .includes(destination.toLowerCase());

    const matchesEquipment =
      equipment === "All Equipment" || load.equipment === equipment;

    return matchesOrigin && matchesDestination && matchesEquipment;
  });

  function searchLoads() {
    setSearched(true);
  }

  function resetSearch() {
    setOrigin("");
    setDestination("");
    setEquipment("All Equipment");
    setSearched(false);
  }

  async function requestBooking(load: Load) {
    setErrorMessage("");
    setSuccessMessage("");

    if (!userId) {
      window.location.href = "/login";
      return;
    }

    if (userRole !== "carrier") {
      setErrorMessage("Only registered carriers can request bookings.");
      return;
    }

    if (load.user_id === userId) {
      setErrorMessage("You cannot book your own load.");
      return;
    }

    if (requestedLoadIds.includes(load.id)) {
      setErrorMessage("You have already requested this load.");
      return;
    }

    setBookingLoadId(load.id);

    const { data: existing, error: existingError } = await supabase
      .from("bookings")
      .select("id")
      .eq("load_id", load.id)
      .eq("carrier_id", userId)
      .in("status", ["Pending", "Confirmed"])
      .limit(1);

    if (existingError) {
      setErrorMessage(existingError.message);
      setBookingLoadId("");
      return;
    }

    if (existing && existing.length > 0) {
      setRequestedLoadIds((previous) => [...previous, load.id]);
      setErrorMessage("You have already requested this load.");
      setBookingLoadId("");
      return;
    }

    const bookingId = `BKG-${Date.now()}`;

    const { error } = await supabase.from("bookings").insert({
      id: bookingId,
      load_id: load.id,
      broker_id: load.user_id,
      carrier_id: userId,
      broker_company: load.company || "Broker",
      carrier_company: carrierCompany,
      origin: load.origin,
      destination: load.destination,
      equipment: load.equipment,
      rate: load.rate,
      status: "Pending",
    });

    if (error) {
      setErrorMessage(error.message);
    } else {
      setRequestedLoadIds((previous) => [...previous, load.id]);
      setSuccessMessage(
        `Booking request sent successfully for ${load.id}.`
      );
    }

    setBookingLoadId("");
  }

  return (
    <main className="min-h-screen bg-[#F3F5F8] p-6 md:p-10">
      <div className="mx-auto max-w-7xl">

        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-lg bg-[#315F89] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#142D4E]"
        >
          ← Back to Dashboard
        </Link>

        <div className="mt-6">
          <h1 className="text-3xl font-bold text-[#142D4E]">
            Find Loads
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Search available freight loads across Canada.
          </p>
        </div>

        <div className="mt-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 font-bold text-[#142D4E]">
            Search Freight
          </h2>

          <div className="grid gap-4 md:grid-cols-3">
            <input
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              placeholder="Origin city e.g. Toronto"
              className="rounded-lg border border-slate-300 p-3 text-sm text-slate-800"
            />

            <input
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="Destination city e.g. Montreal"
              className="rounded-lg border border-slate-300 p-3 text-sm text-slate-800"
            />

            <select
              value={equipment}
              onChange={(e) => setEquipment(e.target.value)}
              className="rounded-lg border border-slate-300 p-3 text-sm text-slate-800"
            >
              <option>All Equipment</option>
              <option>Flatbed</option>
              <option>Step Deck</option>
              <option>Drop Deck</option>
              <option>Gooseneck</option>
              <option>Box Truck</option>
              <option>Reefer</option>
              <option>Roll Tite</option>
              <option>Conestoga</option>
              <option>Hazmat Flatbed</option>
              <option>Dry Van</option>
            </select>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              onClick={searchLoads}
              className="rounded-lg bg-[#315F89] px-7 py-3 text-sm font-semibold text-white hover:bg-[#244c72]"
            >
              Search Loads
            </button>

            <button
              onClick={resetSearch}
              className="rounded-lg border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-600"
            >
              Reset
            </button>
          </div>
        </div>

        {errorMessage && (
          <div className="mt-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {errorMessage}
          </div>
        )}

        {successMessage && (
          <div className="mt-5 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            {successMessage}
            <Link
              href="/bookings"
              className="ml-2 font-semibold underline"
            >
              View Bookings
            </Link>
          </div>
        )}

        <div className="mt-8 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b p-5">
            <h2 className="font-bold text-[#142D4E]">
              Available Loads
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {loading
                ? "Loading loads..."
                : `${results.length} matching loads found`}
            </p>
          </div>

          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="p-4">Load ID</th>
                <th className="p-4">Origin</th>
                <th className="p-4">Destination</th>
                <th className="p-4">Equipment</th>
                <th className="p-4">Rate (CAD)</th>
                <th className="p-4">Action</th>
              </tr>
            </thead>

            <tbody>
              {!loading &&
                results.map((load) => (
                  <tr key={load.id} className="border-t hover:bg-slate-50">
                    <td className="p-4 font-semibold text-[#315F89]">
                      {load.id}
                    </td>
                    <td className="p-4">{load.origin}</td>
                    <td className="p-4">{load.destination}</td>
                    <td className="p-4">{load.equipment}</td>
                    <td className="p-4 font-bold">
                      ${Number(load.rate).toLocaleString("en-CA")}
                    </td>
                    <td className="p-4">
                      {userRole === "carrier" ? (
                        <button
                          onClick={() => requestBooking(load)}
                          disabled={
                            bookingLoadId === load.id ||
                            requestedLoadIds.includes(load.id)
                          }
                          className="whitespace-nowrap rounded-lg bg-[#315F89] px-4 py-2 text-xs font-semibold text-white hover:bg-[#244c72] disabled:cursor-not-allowed disabled:bg-slate-400"
                        >
                          {bookingLoadId === load.id
                            ? "Sending..."
                            : requestedLoadIds.includes(load.id)
                              ? "Requested"
                              : "Request Booking"}
                        </button>
                      ) : userRole === "broker" ? (
                        <span className="text-xs text-slate-400">
                          Your broker account
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">
                          Login as carrier to book
                        </span>
                      )}
                    </td>
                  </tr>
                ))}

              {!loading && results.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-10 text-center text-slate-500">
                    No loads found. Try different search filters.
                  </td>
                </tr>
              )}

              {loading && (
                <tr>
                  <td colSpan={6} className="p-10 text-center text-slate-500">
                    Loading available loads...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-xs text-slate-400">
          Loads are retrieved from the Canadian Freight Board database.
        </p>
      </div>
    </main>
  );
}
