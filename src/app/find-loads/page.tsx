
"use client";

import { useState, useEffect } from "react";

const allLoads = [
  { id: "CFB-1001", origin: "Toronto, ON", destination: "Montreal, QC", equipment: "Dry Van", rate: "$2,450", distance: "542 km" },
  { id: "CFB-1002", origin: "Vancouver, BC", destination: "Calgary, AB", equipment: "Reefer", rate: "$3,200", distance: "971 km" },
  { id: "CFB-1003", origin: "Winnipeg, MB", destination: "Toronto, ON", equipment: "Flatbed", rate: "$2,850", distance: "2,225 km" },
  { id: "CFB-1004", origin: "Ottawa, ON", destination: "Quebec City, QC", equipment: "Dry Van", rate: "$1,650", distance: "450 km" },
  { id: "CFB-1005", origin: "Toronto, ON", destination: "Ottawa, ON", equipment: "Reefer", rate: "$1,900", distance: "450 km" },
];

export default function FindLoads() {
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [equipment, setEquipment] = useState("All Equipment");
  const [results, setResults] = useState(allLoads);
  const [searched, setSearched] = useState(false);

  function searchLoads() {
    const filtered = allLoads.filter((load) => {
      const matchesOrigin =
        load.origin.toLowerCase().includes(origin.toLowerCase());

      const matchesDestination =
        load.destination.toLowerCase().includes(destination.toLowerCase());

      const matchesEquipment =
        equipment === "All Equipment" || load.equipment === equipment;

      return matchesOrigin && matchesDestination && matchesEquipment;
    });

    setResults(filtered);
    setSearched(true);
  }

  function resetSearch() {
    setOrigin("");
    setDestination("");
    setEquipment("All Equipment");
    setResults(allLoads);
    setSearched(false);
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
          <h1 className="text-3xl font-bold text-[#142D4E]">Find Loads</h1>
          <p className="mt-2 text-sm text-slate-500">
            Search available freight loads across Canada.
          </p>
        </div>

        <div className="mt-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 font-bold text-[#142D4E]">Search Freight</h2>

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

        <div className="mt-8 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b p-5">
            <h2 className="font-bold text-[#142D4E]">Available Loads</h2>
            <p className="mt-1 text-sm text-slate-500">
              {results.length} matching loads found
            </p>
          </div>

          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="p-4">Load ID</th>
                <th className="p-4">Origin</th>
                <th className="p-4">Destination</th>
                <th className="p-4">Equipment</th>
                <th className="p-4">Distance</th>
                <th className="p-4">Rate (CAD)</th>
              </tr>
            </thead>

            <tbody>
              {results.map((load) => (
                <tr key={load.id} className="border-t hover:bg-slate-50">
                  <td className="p-4 font-semibold text-[#315F89]">{load.id}</td>
                  <td className="p-4">{load.origin}</td>
                  <td className="p-4">{load.destination}</td>
                  <td className="p-4">{load.equipment}</td>
                  <td className="p-4">{load.distance}</td>
                  <td className="p-4 font-bold">{load.rate}</td>
                </tr>
              ))}

              {results.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-10 text-center text-slate-500">
                    No loads found. Try different search filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-xs text-slate-400">
          Demo data only. All displayed loads and rates are fictional.
        </p>
      </div>
    </main>
  );
}
