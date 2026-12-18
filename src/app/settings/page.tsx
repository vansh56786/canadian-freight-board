
"use client";

import { useState } from "react";

export default function SettingsPage() {
  const [company, setCompany] = useState({
    name: "Maple Star Logistics",
    email: "demo@maplestar.ca",
    phone: "+1 416 555 0100",
    address: "Toronto, ON, Canada",
  });

  const [account, setAccount] = useState({
    name: "Demo Administrator",
    email: "admin@maplestar.ca",
  });

  const [notifications, setNotifications] = useState({
    email: true,
    bookings: true,
    loadUpdates: true,
    documents: false,
  });

  const [saved, setSaved] = useState(false);

  function handleSave() {
    localStorage.setItem(
      "cfb-settings",
      JSON.stringify({ company, account, notifications })
    );
    setSaved(true);
  }

  return (
    <main className="min-h-screen bg-[#F3F5F8] p-6 md:p-10">
      <div className="mx-auto max-w-5xl space-y-8">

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
            Settings
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Manage your company, account, notifications and preferences.
          </p>
        </div>

        <section className="rounded-xl bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-[#142D4E]">
            Company Profile
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Manage your business information.
          </p>

          <div className="mt-5 grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium">Company Name</label>
              <input
                value={company.name}
                onChange={(e) => setCompany({ ...company, name: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">Company Email</label>
              <input
                type="email"
                value={company.email}
                onChange={(e) => setCompany({ ...company, email: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">Phone Number</label>
              <input
                value={company.phone}
                onChange={(e) => setCompany({ ...company, phone: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">Business Address</label>
              <input
                value={company.address}
                onChange={(e) => setCompany({ ...company, address: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm"
              />
            </div>
          </div>
        </section>

        <section className="rounded-xl bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-[#142D4E]">
            Account Settings
          </h2>

          <div className="mt-5 grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium">Full Name</label>
              <input
                value={account.name}
                onChange={(e) => setAccount({ ...account, name: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">Account Email</label>
              <input
                type="email"
                value={account.email}
                onChange={(e) => setAccount({ ...account, email: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm"
              />
            </div>
          </div>
        </section>

        <section className="rounded-xl bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-[#142D4E]">
            Notification Preferences
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Choose which notifications you want to receive.
          </p>

          <div className="mt-5 space-y-4">
            {[
              { key: "email", label: "Email Notifications" },
              { key: "bookings", label: "Booking Requests and Updates" },
              { key: "loadUpdates", label: "Load Status Updates" },
              { key: "documents", label: "Document Notifications" },
            ].map((item) => (
              <label key={item.key} className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <span className="text-sm font-medium text-slate-700">
                  {item.label}
                </span>
                <input
                  type="checkbox"
                  checked={notifications[item.key as keyof typeof notifications]}
                  onChange={(e) =>
                    setNotifications({
                      ...notifications,
                      [item.key]: e.target.checked,
                    })
                  }
                  className="h-5 w-5 accent-[#315F89]"
                />
              </label>
            ))}
          </div>
        </section>

        <section className="rounded-xl bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-[#142D4E]">
            Security
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Password management will be connected with the authentication system.
          </p>
          <button
            type="button"
            disabled
            className="mt-4 cursor-not-allowed rounded-lg bg-slate-200 px-5 py-3 text-sm font-semibold text-slate-500"
          >
            Change Password (Coming Soon)
          </button>
        </section>

        <section className="rounded-xl bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-[#142D4E]">
            Regional Settings
          </h2>

          <div className="mt-5 grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium">Country</label>
              <input
                value="Canada"
                readOnly
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">Currency</label>
              <input
                value="CAD - Canadian Dollar"
                readOnly
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">Timezone</label>
              <input
                value="America/Toronto"
                readOnly
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">Language</label>
              <input
                value="English"
                readOnly
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
              />
            </div>
          </div>
        </section>

        <div className="flex flex-wrap items-center gap-4">
          <button
            onClick={handleSave}
            className="rounded-lg bg-[#142D4E] px-7 py-3 font-semibold text-white hover:bg-[#315F89]"
          >
            Save Changes
          </button>

          {saved && (
            <p className="text-sm font-semibold text-green-600">
              Settings saved successfully!
            </p>
          )}
        </div>

        <p className="text-xs text-slate-400">
          Demo notice: Settings are saved in this browser only. Authentication
          and server-side account settings will be connected later.
        </p>

      </div>
    </main>
  );
}
