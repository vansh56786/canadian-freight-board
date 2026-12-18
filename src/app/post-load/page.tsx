
"use client";

import { useState } from "react";

export default function PostLoad() {
  const [form, setForm] = useState({
    origin: "",
    destination: "",
    pickupDate: "",
    deliveryDate: "",
    equipment: "Dry Van",
    weight: "",
    rate: "",
    company: "",
    contact: "",
    instructions: "",
  });

  const [submitted, setSubmitted] = useState(false);

  function updateField(field: string, value: string) {
    setForm((previous) => ({ ...previous, [field]: value }));
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();

  const newLoad = {
    id: `CFB-${Date.now()}`,
    origin: form.origin,
    destination: form.destination,
    pickupDate: form.pickupDate,
    deliveryDate: form.deliveryDate,
    equipment: form.equipment,
    weight: Number(form.weight),
    rate: Number(form.rate),
    company: form.company,
    contact: form.contact,
    instructions: form.instructions,
  };

  const existingLoads = JSON.parse(
    localStorage.getItem("cfb-loads") || "[]"
  );

  localStorage.setItem(
    "cfb-loads",
    JSON.stringify([...existingLoads, newLoad])
  );

  setSubmitted(true);
}

  const inputClass =
    "w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-800 outline-none focus:border-[#315F89] focus:ring-2 focus:ring-blue-100";

  const labelClass =
    "mb-2 block text-sm font-semibold text-slate-700";

  if (submitted) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F3F5F8] p-6">
        <div className="w-full max-w-lg rounded-2xl bg-white p-8 text-center shadow-lg">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-3xl text-green-700">
            ✓
          </div>
          <h1 className="mt-5 text-2xl font-bold text-[#142D4E]">
            Load Submitted!
          </h1>
          <p className="mt-3 text-sm text-slate-500">
            Your demo load form was submitted successfully.
          </p>
          <button
            onClick={() => {
              setSubmitted(false);
              setForm({
                origin: "",
                destination: "",
                pickupDate: "",
                deliveryDate: "",
                equipment: "Dry Van",
                weight: "",
                rate: "",
                company: "",
                contact: "",
                instructions: "",
              });
            }}
            className="mt-6 rounded-lg bg-[#315F89] px-6 py-3 font-semibold text-white"
          >
            Post Another Load
          </button>
          <div className="mt-4">
            <a href="/" className="text-sm font-semibold text-[#315F89]">
              Back to Dashboard
            </a>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F3F5F8] p-5 md:p-10">
      <div className="mx-auto max-w-5xl">
        <a href="/" className="text-sm font-semibold text-[#315F89]">
          ← Back to Dashboard
        </a>

        <div className="mb-8 mt-6">
          <h1 className="text-3xl font-bold text-[#142D4E]">
            Post a Load
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Create a freight listing and find the right carrier.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-6 border-b pb-4 text-lg font-bold text-[#142D4E]">
              1. Route Information
            </h2>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className={labelClass}>Pickup Location *</label>
                <input
                  required
                  value={form.origin}
                  onChange={(e) => updateField("origin", e.target.value)}
                  placeholder="e.g. Toronto, ON"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Delivery Location *</label>
                <input
                  required
                  value={form.destination}
                  onChange={(e) => updateField("destination", e.target.value)}
                  placeholder="e.g. Montreal, QC"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Pickup Date *</label>
                <input
                  required
                  type="date"
                  value={form.pickupDate}
                  onChange={(e) => updateField("pickupDate", e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Delivery Date</label>
                <input
                  type="date"
                  value={form.deliveryDate}
                  onChange={(e) => updateField("deliveryDate", e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-6 border-b pb-4 text-lg font-bold text-[#142D4E]">
              2. Freight Details
            </h2>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className={labelClass}>Equipment Type *</label>
                <select
                  required
                  value={form.equipment}
                  onChange={(e) => updateField("equipment", e.target.value)}
                  className={inputClass}
                >
                  <option>Dry Van</option>
                  <option>Reefer</option>
                  <option>Flatbed</option>
                  <option>Step Deck</option>
                  <option>Power Only</option>
                  <option>Box Truck</option>
                  <option>Container</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>Weight (lbs) *</label>
                <input
                  required
                  type="number"
                  min="1"
                  value={form.weight}
                  onChange={(e) => updateField("weight", e.target.value)}
                  placeholder="e.g. 40000"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Offered Rate (CAD) *</label>
                <input
                  required
                  type="number"
                  min="1"
                  value={form.rate}
                  onChange={(e) => updateField("rate", e.target.value)}
                  placeholder="e.g. 2450"
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-6 border-b pb-4 text-lg font-bold text-[#142D4E]">
              3. Broker Information
            </h2>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className={labelClass}>Company Name *</label>
                <input
                  required
                  value={form.company}
                  onChange={(e) => updateField("company", e.target.value)}
                  placeholder="Your company name"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Contact Information *</label>
                <input
                  required
                  value={form.contact}
                  onChange={(e) => updateField("contact", e.target.value)}
                  placeholder="Email or phone"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="mt-5">
              <label className={labelClass}>Special Instructions</label>
              <textarea
                rows={4}
                value={form.instructions}
                onChange={(e) => updateField("instructions", e.target.value)}
                placeholder="Add freight details, loading instructions, etc."
                className={inputClass}
              />
            </div>
          </section>

          <div className="flex flex-wrap justify-end gap-3">
            <a
              href="/"
              className="rounded-lg border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-600"
            >
              Cancel
            </a>
            <button
              type="submit"
              className="rounded-lg bg-[#315F89] px-8 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#244c72]"
            >
              Submit Load →
            </button>
          </div>
        </form>

        <p className="mt-6 text-center text-xs text-slate-400">
          Canadian Freight Board · Demo Version · Rates in CAD
        </p>
      </div>
    </main>
  );
}
