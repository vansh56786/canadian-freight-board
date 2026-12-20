
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Notifications = {
  email: boolean;
  bookings: boolean;
  loadUpdates: boolean;
  documents: boolean;
};

const defaultNotifications: Notifications = {
  email: true,
  bookings: true,
  loadUpdates: true,
  documents: false,
};

export default function SettingsPage() {
  const supabase = createClient();

  const [company, setCompany] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
  });

  const [account, setAccount] = useState({
    name: "",
    email: "",
  });

  const [notifications, setNotifications] =
    useState<Notifications>(defaultNotifications);

  const [userId, setUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    async function loadSettings() {
      const { data, error } = await supabase.auth.getUser();

      if (error || !data.user) {
        setErrorMessage("Unable to load account details. Please log in again.");
        setLoading(false);
        return;
      }

      const user = data.user;
      const metadata = user.user_metadata || {};

      setUserId(user.id);

      setAccount({
        name: metadata.full_name || "",
        email: user.email || "",
      });

      setCompany({
        name: metadata.company || "",
        email: metadata.company_email || "",
        phone: metadata.phone || "",
        address: metadata.business_address || "",
      });

      const storedSettings = localStorage.getItem(
        `cfb-settings-${user.id}`
      );

      if (storedSettings) {
        try {
          const parsed = JSON.parse(storedSettings);
          setNotifications({
            ...defaultNotifications,
            ...parsed,
          });
        } catch {
          setNotifications(defaultNotifications);
        }
      }

      setLoading(false);
    }

    loadSettings();
  }, []);

  async function handleSave() {
    setSaving(true);
    setSaved(false);
    setErrorMessage("");

    const { data, error } = await supabase.auth.getUser();

    if (error || !data.user) {
      setErrorMessage("Your session has expired. Please log in again.");
      setSaving(false);
      return;
    }

    const { error: updateError } = await supabase.auth.updateUser({
      data: {
        ...data.user.user_metadata,
        full_name: account.name.trim(),
        company: company.name.trim(),
        company_email: company.email.trim(),
        phone: company.phone.trim(),
        business_address: company.address.trim(),
      },
    });

    if (updateError) {
      setErrorMessage(updateError.message);
      setSaving(false);
      return;
    }

    localStorage.setItem(
      `cfb-settings-${userId}`,
      JSON.stringify(notifications)
    );

    setSaving(false);
    setSaved(true);
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#F3F5F8] p-6 md:p-10">
        <div className="mx-auto max-w-5xl rounded-xl bg-white p-8 text-sm text-slate-500 shadow-sm">
          Loading your account settings...
        </div>
      </main>
    );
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

        {errorMessage && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {errorMessage}
          </div>
        )}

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
                placeholder="Enter company name"
                className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">Company Email</label>
              <input
                type="email"
                value={company.email}
                onChange={(e) => setCompany({ ...company, email: e.target.value })}
                placeholder="Enter company email"
                className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">Phone Number</label>
              <input
                value={company.phone}
                onChange={(e) => setCompany({ ...company, phone: e.target.value })}
                placeholder="Enter phone number"
                className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">Business Address</label>
              <input
                value={company.address}
                onChange={(e) => setCompany({ ...company, address: e.target.value })}
                placeholder="Enter business address"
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
                placeholder="Enter your full name"
                className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">Account Email</label>
              <input
                type="email"
                value={account.email}
                readOnly
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
              />
              <p className="mt-1 text-xs text-slate-400">
                Your login email is managed by authentication.
              </p>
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
              <label
                key={item.key}
                className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4"
              >
                <span className="text-sm font-medium text-slate-700">
                  {item.label}
                </span>
                <input
                  type="checkbox"
                  checked={notifications[item.key as keyof Notifications]}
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
            disabled={saving}
            className="rounded-lg bg-[#142D4E] px-7 py-3 font-semibold text-white hover:bg-[#315F89] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>

          {saved && (
            <p className="text-sm font-semibold text-green-600">
              Settings saved successfully!
            </p>
          )}
        </div>

        <p className="text-xs text-slate-400">
          Your account and company details are saved with your Supabase account.
        </p>

      </div>
    </main>
  );
}
