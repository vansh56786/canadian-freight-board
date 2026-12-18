
"use client";

import { useState } from "react";

const laneRates = [
  {
    id: "LANE-001",
    origin: "Toronto, ON",
    destination: "Montreal, QC",
    equipment: "Dry Van",
    distance: 542,
    rate: 2450,
    date: "Dec 18, 2026",
  },
  {
    id: "LANE-002",
    origin: "Vancouver, BC",
    destination: "Calgary, AB",
    equipment: "Reefer",
    distance: 971,
    rate: 3200,
    date: "Dec 18, 2026",
  },
  {
    id: "LANE-003",
    origin: "Winnipeg, MB",
    destination: "Toronto, ON",
    equipment: "Flatbed",
    distance: 2225,
    rate: 2850,
    date: "Dec 17, 2026",
  },
  {
    id: "LANE-004",
    origin: "Ottawa, ON",
    destination: "Quebec City, QC",
    equipment: "Dry Van",
    distance: 450,
    rate: 1650,
    date: "Dec 16, 2026",
  },
  {
    id: "LANE-005",
    origin: "Toronto, ON",
    destination: "Ottawa, ON",
    equipment: "Reefer",
    distance: 450,
    rate: 1900,
    date: "Dec 15, 2026",
  },
];

const historicalRates = [
  { lane: "Toronto → Montreal", month: "October 2026", rate: 2250 },
  { lane: "Toronto → Montreal", month: "November 2026", rate: 2350 },
  { lane: "Toronto → Montreal", month: "December 2026", rate: 2450 },
  { lane: "Vancouver → Calgary", month: "October 2026", rate: 2950 },
  { lane: "Vancouver → Calgary", month: "November 2026", rate: 3100 },
  { lane: "Vancouver → Calgary", month: "December 2026", rate: 3200 },
];

export default function LaneRates() {
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [equipment, setEquipment] = useState("All Equipment");

  const filteredRates = laneRates.filter((lane) => {
    return (
      lane.origin.toLowerCase().includes(origin.toLowerCase()) &&
      lane.destination.toLowerCase().includes(destination.toLowerCase()) &&
      (equipment === "All Equipment" || lane.equipment === equipment)
    );
  });

  const averageRate =
    laneRates.reduce((total, lane) => total + lane.rate, 0) /
    laneRates.length;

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
            Lane Rates
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Explore freight pricing and historical lane rate information.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Average Demo Rate</p>
            <h2 className="mt-2 text-3xl font-bold text-[#142D4E]">
              ${Math.round(averageRate).toLocaleString("en-CA")}
            </h2>
            <p className="mt-2 text-xs text-slate-400">CAD per load</p>
          </div>

          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Available Lanes</p>
            <h2 className="mt-2 text-3xl font-bold text-[#142D4E]">
              {laneRates.length}
            </h2>
            <p className="mt-2 text-xs text-slate-400">Sample lane records</p>
          </div>

          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Equipment Types</p>
            <h2 className="mt-2 text-3xl font-bold text-[#142D4E]">
              3
            </h2>
            <p className="mt-2 text-xs text-slate-400">
              Dry Van, Reefer, Flatbed
            </p>
          </div>
        </div>

        <section className="rounded-xl bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-[#142D4E]">
            Search Lane Rates
          </h2>

          <div className="mt-5 grid gap-4 md:grid-cols-3">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-600">
                Origin City
              </label>
              <input
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                placeholder="e.g. Toronto, ON"
                className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#315F89]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-600">
                Destination City
              </label>
              <input
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="e.g. Montreal, QC"
                className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#315F89]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-600">
                Equipment Type
              </label>
              <select
                value={equipment}
                onChange={(e) => setEquipment(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#315F89]"
              >
                <option>All Equipment</option>
                <option>Dry Van</option>
                <option>Reefer</option>
                <option>Flatbed</option>
              </select>
            </div>
          </div>

          <button
            onClick={() => {
              setOrigin("");
              setDestination("");
              setEquipment("All Equipment");
            }}
            className="mt-4 rounded-lg bg-[#142D4E] px-5 py-3 text-sm font-semibold text-white hover:bg-[#315F89]"
          >
            Reset Filters
          </button>
        </section>

        <section className="overflow-hidden rounded-xl bg-white shadow-sm">
          <div className="border-b border-slate-100 p-6">
            <h2 className="text-xl font-bold text-[#142D4E]">
              Current Lane Rates
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {filteredRates.length} lanes found
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="p-4">Lane ID</th>
                  <th className="p-4">Origin</th>
                  <th className="p-4">Destination</th>
                  <th className="p-4">Equipment</th>
                  <th className="p-4">Distance</th>
                  <th className="p-4">Rate (CAD)</th>
                  <th className="p-4">Rate / KM</th>
                </tr>
              </thead>

              <tbody>
                {filteredRates.map((lane) => (
                  <tr key={lane.id} className="border-t border-slate-100">
                    <td className="p-4 font-semibold text-[#315F89]">
                      {lane.id}
                    </td>
                    <td className="p-4">{lane.origin}</td>
                    <td className="p-4">{lane.destination}</td>
                    <td className="p-4">{lane.equipment}</td>
                    <td className="p-4">{lane.distance.toLocaleString("en-CA")} km</td>
                    <td className="p-4 font-bold text-[#142D4E]">
                      ${lane.rate.toLocaleString("en-CA")}
                    </td>
                    <td className="p-4">
                      ${(lane.rate / lane.distance).toFixed(2)}
                    </td>
                  </tr>
                ))}

                {filteredRates.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-500">
                      No matching lanes found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="overflow-hidden rounded-xl bg-white shadow-sm">
          <div className="border-b border-slate-100 p-6">
            <h2 className="text-xl font-bold text-[#142D4E]">
              Historical Lane Rates
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Example monthly rate history
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="p-4">Lane</th>
                  <th className="p-4">Month</th>
                  <th className="p-4">Average Rate (CAD)</th>
                </tr>
              </thead>

              <tbody>
                {historicalRates.map((item, index) => (
                  <tr key={index} className="border-t border-slate-100">
                    <td className="p-4 font-medium">{item.lane}</td>
                    <td className="p-4">{item.month}</td>
                    <td className="p-4 font-bold text-[#142D4E]">
                      ${item.rate.toLocaleString("en-CA")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <p className="text-xs text-slate-400">
          Demo notice: All lane rates and historical figures shown are fictional
          sample data for demonstration only. They are not live market rates.
        </p>

      </div>
    </main>
  );
}
