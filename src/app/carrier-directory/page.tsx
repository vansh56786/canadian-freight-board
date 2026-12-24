
"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Carrier = {
  id: string;
  user_id: string;
  name: string;
  location: string;
  equipment: string;
  fleet: number;
  contact: string;
  phone: string;
  status: string;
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

const emptyForm = {
  name: "",
  location: "",
  fleet: "",
  contact: "",
  phone: "",
};

const supabase = createClient();

export default function CarrierDirectory() {
  const [carriers, setCarriers] = useState<Carrier[]>([]);
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("All Locations");
  const [status, setStatus] = useState("All Status");

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [selectedEquipment, setSelectedEquipment] = useState<string[]>([]);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadCarriers = useCallback(async () => {
    setLoading(true);
    setError("");

    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError || !authData.user) {
      setError("Please log in to access the Carrier Directory.");
      setLoading(false);
      return;
    }

    const { data, error: fetchError } = await supabase
      .from("carriers")
      .select(
        "id, user_id, name, location, equipment, fleet, contact, phone, status"
      )
      .order("created_at", { ascending: false });

    if (fetchError) {
      setError(fetchError.message);
      setLoading(false);
      return;
    }

    setCarriers((data || []) as Carrier[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadCarriers();
  }, [loadCarriers]);

  function toggleEquipment(item: string) {
    setSelectedEquipment((previous) =>
      previous.includes(item)
        ? previous.filter((equipment) => equipment !== item)
        : [...previous, item]
    );
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setMessage("");
    setError("");

    if (selectedEquipment.length === 0) {
      setError("Please select at least one equipment type.");
      return;
    }

    if (!Number.isInteger(Number(form.fleet)) || Number(form.fleet) < 1) {
      setError("Please enter a valid fleet size.");
      return;
    }

    setSubmitting(true);

    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError || !authData.user) {
      setError("Your session has expired. Please log in again.");
      setSubmitting(false);
      return;
    }

    const newCarrier = {
      id: `CAR-${Date.now()}`,
      user_id: authData.user.id,
      name: form.name.trim(),
      location: form.location.trim(),
      equipment: selectedEquipment.join(", "),
      fleet: Number(form.fleet),
      contact: form.contact.trim(),
      phone: form.phone.trim(),
      status: "Pending",
    };

    const { error: insertError } = await supabase
      .from("carriers")
      .insert(newCarrier);

    if (insertError) {
      setError(insertError.message);
      setSubmitting(false);
      return;
    }

    setForm(emptyForm);
    setSelectedEquipment([]);
    setShowForm(false);
    setSearch("");
    setLocation("All Locations");
    setStatus("All Status");

    setMessage("Carrier successfully registered!");

    await loadCarriers();
    setSubmitting(false);
  }

  const filteredCarriers = carriers.filter((carrier) => {
    const matchesSearch =
      carrier.name.toLowerCase().includes(search.toLowerCase()) ||
      carrier.id.toLowerCase().includes(search.toLowerCase()) ||
      carrier.equipment.toLowerCase().includes(search.toLowerCase());

    const matchesLocation =
      location === "All Locations" || carrier.location.toLowerCase().includes(location.toLowerCase());

    const matchesStatus =
      status === "All Status" || carrier.status === status;

    return matchesSearch && matchesLocation && matchesStatus;
  });

  const activeCount = carriers.filter(
    (carrier) => carrier.status === "Active"
  ).length;

  const pendingCount = carriers.filter(
    (carrier) => carrier.status === "Pending"
  ).length;

  const totalFleet = carriers.reduce(
    (total, carrier) => total + carrier.fleet,
    0
  );

  return (
    <main className="min-h-screen bg-[#F3F5F8] p-4 md:p-10">
      <div className="mx-auto max-w-7xl">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-lg bg-[#315F89] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#142D4E]"
        >
          ← Back to Dashboard
        </Link>

        <div className="mt-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h1 className="text-3xl font-bold text-[#142D4E]">
              Carrier Directory
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Discover and manage freight carriers across Canada.
            </p>
          </div>

          <button
            onClick={() => {
              setShowForm(!showForm);
              setMessage("");
              setError("");
            }}
            className="rounded-lg bg-[#315F89] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#142D4E]"
          >
            {showForm ? "Close Form" : "+ Add New Carrier"}
          </button>
        </div>

        {message && (
          <div className="mt-5 rounded-lg border border-green-200 bg-green-50 p-4 text-sm font-medium text-green-700">
            {message}
          </div>
        )}

        {error && (
          <div className="mt-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm md:p-8"
          >
            <h2 className="mb-6 text-xl font-bold text-[#142D4E]">
              Register New Carrier
            </h2>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Company Name *
                </label>
                <input
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  placeholder="Enter company name"
                  className="w-full rounded-lg border border-slate-300 p-3 text-sm text-slate-800"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Location *
                </label>
                <input
                  required
                  value={form.location}
                  onChange={(e) =>
                    setForm({ ...form, location: e.target.value })
                  }
                  placeholder="Example: Toronto, ON"
                  className="w-full rounded-lg border border-slate-300 p-3 text-sm text-slate-800"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Fleet Size (Trucks) *
                </label>
                <input
                  required
                  type="number"
                  min="1"
                  step="1"
                  value={form.fleet}
                  onChange={(e) =>
                    setForm({ ...form, fleet: e.target.value })
                  }
                  placeholder="Example: 25"
                  className="w-full rounded-lg border border-slate-300 p-3 text-sm text-slate-800"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Contact Email *
                </label>
                <input
                  required
                  type="email"
                  value={form.contact}
                  onChange={(e) =>
                    setForm({ ...form, contact: e.target.value })
                  }
                  placeholder="dispatch@company.ca"
                  className="w-full rounded-lg border border-slate-300 p-3 text-sm text-slate-800"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Phone Number *
                </label>
                <input
                  required
                  type="tel"
                  value={form.phone}
                  onChange={(e) =>
                    setForm({ ...form, phone: e.target.value })
                  }
                  placeholder="+1 416-555-0100"
                  className="w-full rounded-lg border border-slate-300 p-3 text-sm text-slate-800"
                />
              </div>
            </div>

            <div className="mt-6">
              <label className="mb-3 block text-sm font-semibold text-slate-700">
                Equipment Types *
              </label>

              <div className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 p-4 sm:grid-cols-3 md:grid-cols-4">
                {equipmentOptions.map((item) => (
                  <label
                    key={item}
                    className="flex cursor-pointer items-center gap-2 text-sm text-slate-700"
                  >
                    <input
                      type="checkbox"
                      checked={selectedEquipment.includes(item)}
                      onChange={() => toggleEquipment(item)}
                      className="h-4 w-4 accent-[#315F89]"
                    />
                    {item}
                  </label>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-[#142D4E] px-7 py-3 text-sm font-semibold text-white hover:bg-[#315F89] disabled:opacity-60"
              >
                {submitting ? "Registering..." : "Register Carrier"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setForm(emptyForm);
                  setSelectedEquipment([]);
                  setMessage("");
                  setError("");
                  setShowForm(false);
                }}
                className="rounded-lg border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>

            <p className="mt-4 text-xs text-slate-400">
              New carrier registrations will be saved with Pending status.
            </p>
          </form>
        )}

        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Total Carriers</p>
            <h2 className="mt-2 text-3xl font-bold text-[#142D4E]">
              {carriers.length}
            </h2>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Active Carriers</p>
            <h2 className="mt-2 text-3xl font-bold text-green-600">
              {activeCount}
            </h2>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Pending Carriers</p>
            <h2 className="mt-2 text-3xl font-bold text-yellow-600">
              {pendingCount}
            </h2>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Total Fleet Size</p>
            <h2 className="mt-2 text-3xl font-bold text-[#142D4E]">
              {totalFleet}
            </h2>
          </div>
        </div>

        <div className="mt-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 font-bold text-[#142D4E]">
            Search Carriers
          </h2>

          <div className="grid gap-4 md:grid-cols-3">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search company, ID or equipment"
              className="rounded-lg border border-slate-300 p-3 text-sm text-slate-800"
            />

            <select
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="rounded-lg border border-slate-300 p-3 text-sm text-slate-800"
            >
              <option>All Locations</option>
              <option>Toronto</option>
              <option>Vancouver</option>
              <option>Winnipeg</option>
              <option>Ottawa</option>
              <option>Calgary</option>
              <option>Montreal</option>
            </select>

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="rounded-lg border border-slate-300 p-3 text-sm text-slate-800"
            >
              <option>All Status</option>
              <option>Active</option>
              <option>Pending</option>
              <option>Inactive</option>
            </select>
          </div>
        </div>

        <div className="mt-8 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b p-5">
            <h2 className="font-bold text-[#142D4E]">
              Registered Carriers
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {loading ? "Loading carriers..." : `${filteredCarriers.length} carriers found`}
            </p>
          </div>

          <table className="w-full min-w-[950px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="p-4">Carrier ID</th>
                <th className="p-4">Company Name</th>
                <th className="p-4">Location</th>
                <th className="p-4">Equipment</th>
                <th className="p-4">Fleet Size</th>
                <th className="p-4">Contact</th>
                <th className="p-4">Status</th>
              </tr>
            </thead>

            <tbody>
              {!loading && filteredCarriers.map((carrier) => (
                <tr key={carrier.id} className="border-t hover:bg-slate-50">
                  <td className="p-4 font-semibold text-[#315F89]">
                    {carrier.id}
                  </td>

                  <td className="p-4 font-semibold text-[#142D4E]">
                    {carrier.name}
                  </td>

                  <td className="p-4">{carrier.location}</td>
                  <td className="p-4">{carrier.equipment}</td>
                  <td className="p-4">{carrier.fleet} Trucks</td>

                  <td className="p-4">
                    <a
                      href={`mailto:${carrier.contact}`}
                      className="font-medium text-[#315F89] hover:underline"
                    >
                      {carrier.contact}
                    </a>
                    <p className="mt-1 text-xs text-slate-500">
                      {carrier.phone}
                    </p>
                  </td>

                  <td className="p-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        carrier.status === "Active"
                          ? "bg-green-100 text-green-700"
                          : carrier.status === "Pending"
                          ? "bg-yellow-100 text-yellow-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {carrier.status}
                    </span>
                  </td>
                </tr>
              ))}

              {!loading && filteredCarriers.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-10 text-center text-slate-500">
                    No carriers found. Try different search filters.
                  </td>
                </tr>
              )}

              {loading && (
                <tr>
                  <td colSpan={7} className="p-10 text-center text-slate-500">
                    Loading carriers...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-xs text-slate-400">
          Canadian Freight Board · Carrier information is stored in the database.
        </p>
      </div>
    </main>
  );
}
