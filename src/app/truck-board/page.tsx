
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Truck = {
  id: string;
  city: string;
  destination: string;
  equipment: string;
  capacity: string;
  available: string;
  company: string;
  user_id: string;
};

const equipmentOptions = [
  "Dry Van",
  "Reefer",
  "Flatbed",
  "Step Deck",
  "Drop Deck",
  "Gooseneck",
  "Box Truck",
  "Roll Tite",
  "Conestoga",
  "Hazmat Flatbed",
];

export default function TruckBoard() {
  const supabase = createClient();

  const [trucks, setTrucks] = useState<Truck[]>([]);
  const [results, setResults] = useState<Truck[]>([]);
  const [origin, setOrigin] = useState("");
  const [equipment, setEquipment] = useState("All Equipment");

  const [userId, setUserId] = useState("");
  const [userRole, setUserRole] = useState("");
  const [company, setCompany] = useState("");

  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    city: "",
    destination: "",
    equipment: "Dry Van",
    capacity: "",
    available: "Available Now",
  });

  const loadTrucks = useCallback(async () => {
    setLoading(true);
    setError("");

    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError || !authData.user) {
      setError("Please log in to view available trucks.");
      setLoading(false);
      return;
    }

    const user = authData.user;
    setUserId(user.id);

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("user_role, company")
      .eq("user_id", user.id)
      .single();

    if (profileError) {
      setError("Unable to load your account profile.");
      setLoading(false);
      return;
    }

    setUserRole(profile.user_role || "");
    setCompany(profile.company || user.user_metadata?.company || "");

    const { data, error: truckError } = await supabase
      .from("trucks")
      .select(
        "id, user_id, city, destination, equipment, capacity, available, company"
      )
      .eq("status", "Available")
      .order("created_at", { ascending: false });

    if (truckError) {
      setError(truckError.message);
      setLoading(false);
      return;
    }

    const truckData = (data || []) as Truck[];
    setTrucks(truckData);
    setResults(truckData);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    loadTrucks();
  }, [loadTrucks]);

  function searchTrucks() {
    const filtered = trucks.filter((truck) => {
      const matchesOrigin = truck.city
        .toLowerCase()
        .includes(origin.toLowerCase());

      const matchesEquipment =
        equipment === "All Equipment" ||
        truck.equipment === equipment;

      return matchesOrigin && matchesEquipment;
    });

    setResults(filtered);
  }

  function resetSearch() {
    setOrigin("");
    setEquipment("All Equipment");
    setResults(trucks);
  }

  async function postTruck(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setMessage("");
    setError("");

    if (userRole !== "carrier") {
      setError("Only Carrier accounts can post trucks.");
      return;
    }

    if (!company.trim()) {
      setError("Please add your company name in your profile settings.");
      return;
    }

    setSubmitting(true);

    const truckId = `TRK-${Date.now()}`;

    const { error: insertError } = await supabase
      .from("trucks")
      .insert({
        id: truckId,
        user_id: userId,
        city: form.city.trim(),
        destination: form.destination.trim(),
        equipment: form.equipment,
        capacity: form.capacity.trim(),
        available: form.available,
        company: company.trim(),
        status: "Available",
      });

    if (insertError) {
      setError(insertError.message);
      setSubmitting(false);
      return;
    }

    setMessage("Truck posted successfully!");

    setForm({
      city: "",
      destination: "",
      equipment: "Dry Van",
      capacity: "",
      available: "Available Now",
    });

    setShowForm(false);
    await loadTrucks();
    setSubmitting(false);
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

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-[#142D4E]">
              Truck Board
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Find available trucks and connect with carriers across Canada.
            </p>
          </div>

          {userRole === "carrier" && (
            <button
              onClick={() => {
                setShowForm(!showForm);
                setMessage("");
                setError("");
              }}
              className="rounded-lg bg-[#315F89] px-6 py-3 text-sm font-semibold text-white hover:bg-[#142D4E]"
            >
              {showForm ? "Close Form" : "+ Post a Truck"}
            </button>
          )}
        </div>

        {message && (
          <div className="mt-5 rounded-lg border border-green-200 bg-green-50 p-4 text-sm font-medium text-green-700">
            {message}
          </div>
        )}

        {error && (
          <div className="mt-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {showForm && userRole === "carrier" && (
          <form
            onSubmit={postTruck}
            className="mt-8 rounded-xl border bg-white p-6 shadow-sm"
          >
            <h2 className="mb-5 text-lg font-bold text-[#142D4E]">
              Post Available Truck
            </h2>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Current Location
                </label>
                <input
                  required
                  value={form.city}
                  onChange={(e) =>
                    setForm({ ...form, city: e.target.value })
                  }
                  placeholder="e.g. Toronto, ON"
                  className="w-full rounded-lg border border-slate-300 p-3 text-sm text-slate-800"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Destination
                </label>
                <input
                  required
                  value={form.destination}
                  onChange={(e) =>
                    setForm({ ...form, destination: e.target.value })
                  }
                  placeholder="e.g. Montreal, QC"
                  className="w-full rounded-lg border border-slate-300 p-3 text-sm text-slate-800"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Equipment
                </label>
                <select
                  value={form.equipment}
                  onChange={(e) =>
                    setForm({ ...form, equipment: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 p-3 text-sm text-slate-800"
                >
                  {equipmentOptions.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Capacity
                </label>
                <input
                  required
                  value={form.capacity}
                  onChange={(e) =>
                    setForm({ ...form, capacity: e.target.value })
                  }
                  placeholder="e.g. 45,000 lbs"
                  className="w-full rounded-lg border border-slate-300 p-3 text-sm text-slate-800"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Availability
                </label>
                <select
                  value={form.available}
                  onChange={(e) =>
                    setForm({ ...form, available: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 p-3 text-sm text-slate-800"
                >
                  <option>Available Now</option>
                  <option>Available Tomorrow</option>
                  <option>Available in 2 Days</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-6 rounded-lg bg-[#315F89] px-7 py-3 text-sm font-semibold text-white hover:bg-[#244c72] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Posting Truck..." : "Submit Truck"}
            </button>
          </form>
        )}

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Total Trucks</p>
            <h2 className="mt-2 text-3xl font-bold text-[#142D4E]">
              {trucks.length}
            </h2>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Available Now</p>
            <h2 className="mt-2 text-3xl font-bold text-green-600">
              {trucks.filter(
                (truck) => truck.available === "Available Now"
              ).length}
            </h2>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Equipment Types</p>
            <h2 className="mt-2 text-3xl font-bold text-[#142D4E]">
              {new Set(trucks.map((truck) => truck.equipment)).size}
            </h2>
          </div>
        </div>

        <div className="mt-8 rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="mb-5 font-bold text-[#142D4E]">
            Search Available Trucks
          </h2>

          <div className="grid gap-4 md:grid-cols-2">
            <input
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              placeholder="Enter city e.g. Toronto"
              className="rounded-lg border border-slate-300 p-3 text-sm text-slate-800"
            />

            <select
              value={equipment}
              onChange={(e) => setEquipment(e.target.value)}
              className="rounded-lg border border-slate-300 p-3 text-sm text-slate-800"
            >
              <option>All Equipment</option>
              {equipmentOptions.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              onClick={searchTrucks}
              className="rounded-lg bg-[#315F89] px-7 py-3 text-sm font-semibold text-white hover:bg-[#244c72]"
            >
              Search Trucks
            </button>

            <button
              onClick={resetSearch}
              className="rounded-lg border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-600"
            >
              Reset
            </button>
          </div>
        </div>

        <div className="mt-8 overflow-x-auto rounded-xl border bg-white shadow-sm">
          <div className="border-b p-5">
            <h2 className="font-bold text-[#142D4E]">
              Available Truck Listings
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {loading ? "Loading trucks..." : `${results.length} trucks found`}
            </p>
          </div>

          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="p-4">Truck ID</th>
                <th className="p-4">Location</th>
                <th className="p-4">Destination</th>
                <th className="p-4">Equipment</th>
                <th className="p-4">Capacity</th>
                <th className="p-4">Availability</th>
                <th className="p-4">Carrier</th>
              </tr>
            </thead>

            <tbody>
              {!loading &&
                results.map((truck) => (
                  <tr key={truck.id} className="border-t hover:bg-slate-50">
                    <td className="p-4 font-semibold text-[#315F89]">
                      {truck.id}
                    </td>
                    <td className="p-4">{truck.city}</td>
                    <td className="p-4">{truck.destination}</td>
                    <td className="p-4">{truck.equipment}</td>
                    <td className="p-4">{truck.capacity}</td>
                    <td className="p-4">
                      <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                        {truck.available}
                      </span>
                    </td>
                    <td className="p-4 font-medium">{truck.company}</td>
                  </tr>
                ))}

              {!loading && results.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-10 text-center text-slate-500">
                    No trucks found. Try different filters.
                  </td>
                </tr>
              )}

              {loading && (
                <tr>
                  <td colSpan={7} className="p-10 text-center text-slate-500">
                    Loading available trucks...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-xs text-slate-400">
          Canadian Freight Board · Truck listings are stored in the database.
        </p>
      </div>
    </main>
  );
}
