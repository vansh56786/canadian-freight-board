
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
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

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  useEffect(() => {
    async function loadSettings() {
      const supabase = createClient();

      const { data, error } = await supabase.auth.getUser();

      if (error || !data.user) {
        setErrorMessage("Unable to load account details. Please log in again.");
        setLoading(false);
        return;
      }

      const user = data.user;
      const metadata = user.user_metadata || {};

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("full_name, company, phone, notification_preferences")
        .eq("user_id", user.id)
        .maybeSingle();

      if (profileError) {
        setErrorMessage(profileError.message);
      }

      setAccount({
        name: profile?.full_name || metadata.full_name || "",
        email: user.email || "",
      });

      setCompany({
        name: profile?.company || metadata.company || "",
        email: metadata.company_email || "",
        phone: profile?.phone || metadata.phone || "",
        address: metadata.business_address || "",
      });

      const storedNotifications = profile?.notification_preferences;

      if (
        storedNotifications &&
        typeof storedNotifications === "object" &&
        !Array.isArray(storedNotifications)
      ) {
        setNotifications({
          ...defaultNotifications,
          ...storedNotifications,
        });
      }

      setLoading(false);
    }

    loadSettings();
  }, []);

  async function handleSave() {
    setSaving(true);
    setSaved(false);
    setErrorMessage("");

    const supabase = createClient();

    const { data, error } = await supabase.auth.getUser();

    if (error || !data.user) {
      setErrorMessage("Your session has expired. Please log in again.");
      setSaving(false);
      return;
    }

    const user = data.user;

    const { error: profileError } = await supabase
      .from("profiles")
      .update({
        full_name: account.name.trim(),
        company: company.name.trim(),
        phone: company.phone.trim(),
        notification_preferences: notifications,
      })
      .eq("user_id", user.id);

    if (profileError) {
      setErrorMessage(profileError.message);
      setSaving(false);
      return;
    }

    const { error: metadataError } = await supabase.auth.updateUser({
      data: {
        ...user.user_metadata,
        full_name: account.name.trim(),
        company: company.name.trim(),
        company_email: company.email.trim(),
        phone: company.phone.trim(),
        business_address: company.address.trim(),
      },
    });

    if (metadataError) {
      setErrorMessage(metadataError.message);
      setSaving(false);
      return;
    }

    setSaving(false);
    setSaved(true);
  }

  async function handlePasswordChange() {
    setPasswordError("");
    setPasswordMessage("");

    if (password.length < 8) {
      setPasswordError("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setPasswordError("Passwords do not match.");
      return;
    }

    setChangingPassword(true);

    const supabase = createClient();

    const { error } = await supabase.auth.updateUser({
      password,
    });

    if (error) {
      setPasswordError(error.message);
      setChangingPassword(false);
      return;
    }

    setPassword("");
    setConfirmPassword("");
    setChangingPassword(false);
    setPasswordMessage("Password changed successfully!");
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
          <Link
            href="/"
            className="mb-5 inline-flex items-center gap-2 rounded-lg bg-[#142D4E] px-5 py-3 text-sm font-semibold text-white hover:bg-[#315F89]"
          >
            ← Back to Dashboard
          </Link>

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
            Update your account password securely.
          </p>

          <div className="mt-5 grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium">
                New Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter new password"
                autoComplete="new-password"
                className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Confirm New Password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
                autoComplete="new-password"
                className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm"
              />
            </div>
          </div>

          {passwordError && (
            <p className="mt-3 text-sm text-red-600">{passwordError}</p>
          )}

          {passwordMessage && (
            <p className="mt-3 text-sm font-semibold text-green-600">
              {passwordMessage}
            </p>
          )}

          <button
            type="button"
            onClick={handlePasswordChange}
            disabled={changingPassword || !password || !confirmPassword}
            className="mt-4 rounded-lg bg-[#142D4E] px-5 py-3 text-sm font-semibold text-white hover:bg-[#315F89] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {changingPassword ? "Updating Password..." : "Change Password"}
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
          Your account, company details and notification preferences are saved securely.
        </p>

      </div>
    </main>
  );
}
