
"use client";

import { useState, type FormEvent } from "react";

type LoadForm = {
  origin: string;
  destination: string;
  pickupPostalCode: string;
  dropPostalCode: string;
  pickupDate: string;
  deliveryDate: string;
  equipment: string;
  weight: string;
  rate: string;
  company: string;
  contact: string;
  instructions: string;
};

const initialForm: LoadForm = {
  origin: "",
  destination: "",
  pickupPostalCode: "",
  dropPostalCode: "",
  pickupDate: "",
  deliveryDate: "",
  equipment: "Dry Van",
  weight: "",
  rate: "",
  company: "",
  contact: "",
  instructions: "",
};

const equipmentOptions = [
  "Flatbed",
  "Step Deck",
  "Drop Deck",
  "Gooseneck",
  "Box Truck",
  "Reefer",
  "Roll Tite",
  "Conestoga",
  "Hazmat Flatbed",
  "Dry Van",
];

type LocationField = "pickupPostalCode" | "dropPostalCode";

export default function PostLoad() {
  const [form, setForm] = useState<LoadForm>(initialForm);
  const [submitted, setSubmitted] = useState(false);
  const [loadId, setLoadId] = useState("");

  const [lookupStatus, setLookupStatus] = useState({
    pickup: "",
    drop: "",
  });

  const [loadingLocation, setLoadingLocation] = useState({
    pickup: false,
    drop: false,
  });

  function handleChange(field: keyof LoadForm, value: string) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  async function lookupPostalCode(field: LocationField) {
    const isPickup = field === "pickupPostalCode";
    const key = isPickup ? "pickup" : "drop";

    const postalCode = form[field]
      .trim()
      .replace(/\s+/g, "")
      .toUpperCase();

    if (!postalCode) {
      setLookupStatus((previous) => ({
        ...previous,
        [key]: "",
      }));
      return;
    }

    // Canadian postal lookup uses the first 3 characters (FSA).
    const lookupCode = postalCode.slice(0, 3);

    setLoadingLocation((previous) => ({
      ...previous,
      [key]: true,
    }));

    setLookupStatus((previous) => ({
      ...previous,
      [key]: "",
    }));

    try {
      const response = await fetch(
        `https://api.zippopotam.us/CA/${encodeURIComponent(lookupCode)}`
      );

      if (!response.ok) {
        throw new Error("Postal code not found");
      }

      const data = await response.json();
      const place = data.places?.[0];

      if (!place) {
        throw new Error("Location not found");
      }

      const city = place["place name"];
      const province =
        place["state abbreviation"] || place.state;

      if (!city || !province) {
        throw new Error("Location details unavailable");
      }

      const location = `${city}, ${province}`;

      setForm((previous) => ({
        ...previous,
        [field]: postalCode,
        [isPickup ? "origin" : "destination"]: location,
      }));

      setLookupStatus((previous) => ({
        ...previous,
        [key]: `Location found: ${location}`,
      }));
    } catch {
      setLookupStatus((previous) => ({
        ...previous,
        [key]: "Location not found. Please check the postal code.",
      }));

      setForm((previous) => ({
        ...previous,
        [isPickup ? "origin" : "destination"]: "",
      }));
    } finally {
      setLoadingLocation((previous) => ({
        ...previous,
        [key]: false,
      }));
    }
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!form.origin || !form.destination) {
      alert("Please enter valid Pickup and Drop postal codes.");
      return;
    }

    const newLoad = {
      id: `CFB-${Date.now()}`,
      origin: form.origin,
      destination: form.destination,
      pickupPostalCode: form.pickupPostalCode,
      dropPostalCode: form.dropPostalCode,
      pickupDate: form.pickupDate,
      deliveryDate: form.deliveryDate,
      equipment: form.equipment,
      weight: Number(form.weight),
      rate: Number(form.rate),
      company: form.company,
      contact: form.contact,
      instructions: form.instructions,
    };

    try {
      const existingLoads = JSON.parse(
        localStorage.getItem("cfb-loads") || "[]"
      );

      if (!Array.isArray(existingLoads)) {
        throw new Error("Invalid saved loads data");
      }

      localStorage.setItem(
        "cfb-loads",
        JSON.stringify([...existingLoads, newLoad])
      );

      setLoadId(newLoad.id);
      setSubmitted(true);
    } catch {
      alert("Unable to save load. Please try again.");
    }
  }

  if (submitted) {
    return (
      <main className="min-h-screen bg-[#F3F5F8] p-6">
        <div className="mx-auto max-w-2xl rounded-2xl bg-white p-8 text-center shadow-sm">
          <div className="mb-4 text-5xl">✅</div>

          <h1 className="text-3xl font-bold text-[#142D4E]">
            Load Submitted!
          </h1>

          <p className="mt-3 text-slate-600">
            Your load has been successfully posted.
          </p>

          <div className="my-6 rounded-xl bg-slate-50 p-4">
            <p className="text-sm text-slate-500">Load ID</p>
            <p className="mt-1 text-xl font-bold text-[#315F89]">
              {loadId}
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            <a
              href="/find-loads"
              className="rounded-lg bg-[#315F89] px-6 py-3 font-semibold text-white hover:bg-[#142D4E]"
            >
              View Loads
            </a>

            <button
              onClick={() => {
                setForm(initialForm);
                setSubmitted(false);
                setLoadId("");
                setLookupStatus({ pickup: "", drop: "" });
              }}
              className="rounded-lg border border-slate-300 px-6 py-3 font-semibold text-[#142D4E] hover:bg-slate-100"
            >
              Post Another Load
            </button>

            <a
              href="/"
              className="rounded-lg border border-slate-300 px-6 py-3 font-semibold text-[#142D4E] hover:bg-slate-100"
            >
              Back to Dashboard
            </a>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F3F5F8] p-4 md:p-8">
      <div className="mx-auto max-w-5xl">
        <a
          href="/"
          className="mb-6 inline-flex rounded-lg bg-[#142D4E] px-5 py-3 text-sm font-semibold text-white hover:bg-[#315F89]"
        >
          ← Back to Dashboard
        </a>

        <div className="mb-6">
          <h1 className="text-3xl font-bold text-[#142D4E]">
            Post a Load
          </h1>
          <p className="mt-2 text-slate-600">
            Enter your freight details to post a new load.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-2xl bg-white p-6 shadow-sm md:p-8"
        >
          <section>
            <h2 className="mb-4 text-xl font-bold text-[#142D4E]">
              Route Information
            </h2>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Pickup Postal Code *
                </label>

                <input
                  required
                  value={form.pickupPostalCode}
                  onChange={(e) => {
                    handleChange("pickupPostalCode", e.target.value);
                    setLookupStatus((previous) => ({
                      ...previous,
                      pickup: "",
                    }));
                  }}
                  onBlur={() => lookupPostalCode("pickupPostalCode")}
                  placeholder="Example: M5V 3L9"
                  className="w-full rounded-lg border border-slate-300 p-3 uppercase outline-none focus:border-[#315F89]"
                />

                <p className="mt-2 text-xs text-slate-500">
                  Enter Canadian postal code to find pickup location.
                </p>

                {loadingLocation.pickup && (
                  <p className="mt-2 text-sm text-blue-600">
                    Finding pickup location...
                  </p>
                )}

                {lookupStatus.pickup && (
                  <p
                    className={`mt-2 text-sm ${
                      lookupStatus.pickup.startsWith("Location found")
                        ? "text-green-600"
                        : "text-red-600"
                    }`}
                  >
                    {lookupStatus.pickup}
                  </p>
                )}

                {form.origin && (
                  <p className="mt-2 rounded-lg bg-slate-50 p-3 text-sm font-semibold text-[#142D4E]">
                    Pickup: {form.origin}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Drop Postal Code *
                </label>

                <input
                  required
                  value={form.dropPostalCode}
                  onChange={(e) => {
                    handleChange("dropPostalCode", e.target.value);
                    setLookupStatus((previous) => ({
                      ...previous,
                      drop: "",
                    }));
                  }}
                  onBlur={() => lookupPostalCode("dropPostalCode")}
                  placeholder="Example: H3B 1A7"
                  className="w-full rounded-lg border border-slate-300 p-3 uppercase outline-none focus:border-[#315F89]"
                />

                <p className="mt-2 text-xs text-slate-500">
                  Enter Canadian postal code to find drop location.
                </p>

                {loadingLocation.drop && (
                  <p className="mt-2 text-sm text-blue-600">
                    Finding drop location...
                  </p>
                )}

                {lookupStatus.drop && (
                  <p
                    className={`mt-2 text-sm ${
                      lookupStatus.drop.startsWith("Location found")
                        ? "text-green-600"
                        : "text-red-600"
                    }`}
                  >
                    {lookupStatus.drop}
                  </p>
                )}

                {form.destination && (
                  <p className="mt-2 rounded-lg bg-slate-50 p-3 text-sm font-semibold text-[#142D4E]">
                    Drop: {form.destination}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Pickup Date *
                </label>

                <input
                  required
                  type="date"
                  value={form.pickupDate}
                  onChange={(e) =>
                    handleChange("pickupDate", e.target.value)
                  }
                  className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-[#315F89]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Delivery Date *
                </label>

                <input
                  required
                  type="date"
                  min={form.pickupDate || undefined}
                  value={form.deliveryDate}
                  onChange={(e) =>
                    handleChange("deliveryDate", e.target.value)
                  }
                  className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-[#315F89]"
                />
              </div>
            </div>
          </section>

          <hr className="border-slate-200" />

          <section>
            <h2 className="mb-4 text-xl font-bold text-[#142D4E]">
              Freight Details
            </h2>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Equipment Type *
                </label>

                <select
                  required
                  value={form.equipment}
                  onChange={(e) =>
                    handleChange("equipment", e.target.value)
                  }
                  className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-[#315F89]"
                >
                  {equipmentOptions.map((equipment) => (
                    <option key={equipment} value={equipment}>
                      {equipment}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Weight (lbs) *
                </label>

                <input
                  required
                  min="1"
                  type="number"
                  value={form.weight}
                  onChange={(e) =>
                    handleChange("weight", e.target.value)
                  }
                  placeholder="40000"
                  className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-[#315F89]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Rate (CAD) *
                </label>

                <input
                  required
                  min="1"
                  type="number"
                  value={form.rate}
                  onChange={(e) =>
                    handleChange("rate", e.target.value)
                  }
                  placeholder="2450"
                  className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-[#315F89]"
                />
              </div>
            </div>
          </section>

          <hr className="border-slate-200" />

          <section>
            <h2 className="mb-4 text-xl font-bold text-[#142D4E]">
              Company Information
            </h2>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Company Name *
                </label>

                <input
                  required
                  value={form.company}
                  onChange={(e) =>
                    handleChange("company", e.target.value)
                  }
                  placeholder="Maple Star Logistics"
                  className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-[#315F89]"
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
                    handleChange("contact", e.target.value)
                  }
                  placeholder="demo@company.ca"
                  className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-[#315F89]"
                />
              </div>
            </div>

            <div className="mt-5">
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Special Instructions
              </label>

              <textarea
                rows={4}
                value={form.instructions}
                onChange={(e) =>
                  handleChange("instructions", e.target.value)
                }
                placeholder="Enter any special freight handling or delivery instructions..."
                className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-[#315F89]"
              />
            </div>
          </section>

          <div className="border-t border-slate-200 pt-6">
            <button
              type="submit"
              disabled={
                loadingLocation.pickup ||
                loadingLocation.drop ||
                !form.origin ||
                !form.destination
              }
              className="w-full rounded-lg bg-[#142D4E] px-6 py-4 font-bold text-white hover:bg-[#315F89] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Submit Load
            </button>
          </div>

          <p className="text-center text-xs text-slate-500">
            Canadian Freight Board | Demo Environment | Rates in CAD
          </p>
        </form>
      </div>
    </main>
  );
}
