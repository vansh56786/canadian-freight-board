
"use client";

import { useState } from "react";

const sampleTrucks = [
  {
    id: "TRK-1001",
    city: "Toronto, ON",
    destination: "Montreal, QC",
    equipment: "Dry Van",
    capacity: "45,000 lbs",
    available: "Available Now",
    company: "Maple Star Transport",
  },
  {
    id: "TRK-1002",
    city: "Vancouver, BC",
    destination: "Calgary, AB",
    equipment: "Reefer",
    capacity: "40,000 lbs",
    available: "Dec 22, 2026",
    company: "Pacific Freight Lines",
  },
  {
    id: "TRK-1003",
    city: "Winnipeg, MB",
    destination: "Toronto, ON",
    equipment: "Flatbed",
    capacity: "48,000 lbs",
    available: "Available Now",
    company: "Northern Carrier Co.",
  },
  {
    id: "TRK-1004",
    city: "Ottawa, ON",
    destination: "Quebec City, QC",
    equipment: "Dry Van",
    capacity: "42,000 lbs",
    available: "Dec 23, 2026",
    company: "Capital Trucking",
  },
];

type Truck = (typeof sampleTrucks)[number];

export default function TruckBoard() {
  const [trucks, setTrucks] = useState<Truck[]>(sampleTrucks);
  const [origin, setOrigin] = useState("");
  const [equipment, setEquipment] = useState("All Equipment");
  const [results, setResults] = useState<Truck[]>(sampleTrucks);

  function searchTrucks() {
    const filtered = trucks.filter((truck) => {
      const matchesOrigin = truck.city
        .toLowerCase()
        .includes(origin.toLowerCase());

      const matchesEquipment =
        equipment === "All Equipment" || truck.equipment === equipment;

      return matchesOrigin && matchesEquipment;
    });

    setResults(filtered);
  }

  function resetSearch() {
    setOrigin("");
    setEquipment("All Equipment");
    setResults(trucks);
  }

  return (
    <main className="min-h-screen bg-[#F3F5F8] p-6 md:p-10">
      <div className="mx-auto max-w-7xl">

        <a
          href="/"
          className="inline-flex items-center gap-2 rounded-lg bg-[#315F89] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#142D4E]"
        >
          ← Back to Dashboard
        </a>

        <div className="mt-6">
          <h1 className="text-3xl font-bold text-[#142D4E]">
            Truck Board
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Find available trucks and connect with carriers across Canada.
          </p>
        </div>

        {/* Summary */}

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
              {trucks.filter((truck) => truck.available === "Available Now").length}
            </h2>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Equipment Types</p>
            <h2 className="mt-2 text-3xl font-bold text-[#142D4E]">
              {new Set(trucks.map((truck) => truck.equipment)).size}
            </h2>
          </div>
        </div>

        {/* Search */}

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
              <option>Dry Van</option>
              <option>Reefer</option>
              <option>Flatbed</option>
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

        {/* Truck Listings */}

        <div className="mt-8 overflow-x-auto rounded-xl border bg-white shadow-sm">
          <div className="border-b p-5">
            <h2 className="font-bold text-[#142D4E]">
              Available Truck Listings
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {results.length} trucks found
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
              {results.map((truck) => (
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

              {results.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-10 text-center text-slate-500">
                    No trucks found. Try different filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-xs text-slate-400">
          Canadian Freight Board · Demo Version · Sample truck data is fictional.
        </p>

      </div>
    </main>
  );
}
