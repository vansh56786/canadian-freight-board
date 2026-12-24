
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Plan = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  currency: "CAD" | "USD";
  billing_interval: "monthly" | "yearly";
  is_active: boolean;
};

type Subscription = {
  id: string;
  company_id: string;
  plan_id: string;
  status: "trialing" | "active" | "past_due" | "cancelled" | "expired";
  amount: number;
  currency: "CAD" | "USD";
  billing_interval: "monthly" | "yearly";
  trial_ends_at: string | null;
  current_period_start: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  created_at: string;
};

type Company = {
  id: string;
  name: string;
  status: string;
};

const statusStyles: Record<string, string> = {
  trialing: "bg-blue-100 text-blue-700",
  active: "bg-green-100 text-green-700",
  past_due: "bg-amber-100 text-amber-700",
  cancelled: "bg-red-100 text-red-700",
  expired: "bg-slate-200 text-slate-700",
};

export default function SubscriptionsPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showPlanForm, setShowPlanForm] = useState(false);
  const [showSubscriptionForm, setShowSubscriptionForm] = useState(false);

  const [planName, setPlanName] = useState("");
  const [planDescription, setPlanDescription] = useState("");
  const [planPrice, setPlanPrice] = useState("");
  const [planCurrency, setPlanCurrency] = useState<"CAD" | "USD">("USD");
  const [planInterval, setPlanInterval] = useState<"monthly" | "yearly">("monthly");

  const [selectedCompany, setSelectedCompany] = useState("");
  const [selectedPlan, setSelectedPlan] = useState("");
  const [subscriptionStatus, setSubscriptionStatus] = useState<
    "trialing" | "active"
  >("trialing");
  const [subscriptionStart, setSubscriptionStart] = useState("");
  const [subscriptionEnd, setSubscriptionEnd] = useState("");
  const [subscriptionTrialEnd, setSubscriptionTrialEnd] = useState("");

  const loadData = useCallback(async () => {
    const supabase = createClient();

    setError("");

    const [planResult, subscriptionResult, companyResult] = await Promise.all([
      supabase
        .from("subscription_plans")
        .select("*")
        .order("created_at", { ascending: false }),

      supabase
        .from("subscriptions")
        .select("*")
        .order("created_at", { ascending: false }),

      supabase
        .from("companies")
        .select("id, name, status")
        .order("name", { ascending: true }),
    ]);

    if (planResult.error) {
      setError(planResult.error.message);
      return;
    }

    if (subscriptionResult.error) {
      setError(subscriptionResult.error.message);
      return;
    }

    if (companyResult.error) {
      setError(companyResult.error.message);
      return;
    }

    setPlans((planResult.data || []) as Plan[]);
    setSubscriptions((subscriptionResult.data || []) as Subscription[]);
    setCompanies((companyResult.data || []) as Company[]);
  }, []);

  useEffect(() => {
    let active = true;

    async function verifyAdmin() {
      const supabase = createClient();

      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        router.replace("/login");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("user_role")
        .eq("user_id", authData.user.id)
        .maybeSingle();

      if (profileError || profile?.user_role !== "admin") {
        router.replace("/");
        return;
      }

      if (!active) return;

      await loadData();

      if (active) setLoading(false);
    }

    verifyAdmin();

    return () => {
      active = false;
    };
  }, [router, loadData]);

  async function createPlan(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const price = Number(planPrice);

    if (!planName.trim() || !planPrice || !Number.isFinite(price) || price < 0) {
      setError("Enter a valid plan name and price.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    const supabase = createClient();

    const { error: insertError } = await supabase
      .from("subscription_plans")
      .insert({
        name: planName.trim(),
        description: planDescription.trim() || null,
        price,
        currency: planCurrency,
        billing_interval: planInterval,
        is_active: true,
      });

    if (insertError) {
      setError(insertError.message);
      setSaving(false);
      return;
    }

    setPlanName("");
    setPlanDescription("");
    setPlanPrice("");
    setShowPlanForm(false);
    setSuccess("Subscription plan created successfully.");

    await loadData();
    setSaving(false);
  }

  async function createSubscription(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedCompany || !selectedPlan) {
      setError("Select a company and subscription plan.");
      return;
    }

    const plan = plans.find((item) => item.id === selectedPlan);

    if (!plan || !plan.is_active) {
      setError("Please select an active subscription plan.");
      return;
    }

    const startDate = subscriptionStart
      ? new Date(`${subscriptionStart}T00:00:00`).toISOString()
      : new Date().toISOString();

    const endDate = subscriptionEnd
      ? new Date(`${subscriptionEnd}T23:59:59`).toISOString()
      : null;

    const trialDate = subscriptionTrialEnd
      ? new Date(`${subscriptionTrialEnd}T23:59:59`).toISOString()
      : null;

    if (
      (endDate && new Date(endDate) <= new Date(startDate)) ||
      (trialDate && new Date(trialDate) < new Date(startDate))
    ) {
      setError("Please check the subscription dates.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    const supabase = createClient();

    const { error: insertError } = await supabase
      .from("subscriptions")
      .insert({
        company_id: selectedCompany,
        plan_id: selectedPlan,
        status: subscriptionStatus,
        amount: plan.price,
        currency: plan.currency,
        billing_interval: plan.billing_interval,
        current_period_start: startDate,
        current_period_end: endDate,
        trial_ends_at:
          subscriptionStatus === "trialing" ? trialDate : null,
      });

    if (insertError) {
      setError(insertError.message);
      setSaving(false);
      return;
    }

    setSelectedCompany("");
    setSelectedPlan("");
    setSubscriptionStart("");
    setSubscriptionEnd("");
    setSubscriptionTrialEnd("");
    setSubscriptionStatus("trialing");
    setShowSubscriptionForm(false);

    setSuccess("Subscription created successfully.");

    await loadData();
    setSaving(false);
  }

  async function updateSubscriptionStatus(
    subscription: Subscription,
    newStatus: Subscription["status"]
  ) {
    const confirmed = window.confirm(
      `Change this subscription status to ${newStatus.replace("_", " ")}?`
    );

    if (!confirmed) return;

    setSaving(true);
    setError("");
    setSuccess("");

    const supabase = createClient();

    const updateData: Record<string, unknown> = {
      status: newStatus,
    };

    if (newStatus === "cancelled") {
      updateData.cancelled_at = new Date().toISOString();
      updateData.cancel_at_period_end = false;
    }

    if (newStatus === "active") {
      updateData.cancelled_at = null;
      updateData.cancel_at_period_end = false;
    }

    const { error: updateError } = await supabase
      .from("subscriptions")
      .update(updateData)
      .eq("id", subscription.id);

    if (updateError) {
      setError(updateError.message);
      setSaving(false);
      return;
    }

    setSuccess(`Subscription status updated to ${newStatus}.`);

    await loadData();
    setSaving(false);
  }

  async function togglePlan(plan: Plan) {
    const newValue = !plan.is_active;

    const confirmed = window.confirm(
      `${newValue ? "Activate" : "Deactivate"} the ${plan.name} plan?`
    );

    if (!confirmed) return;

    const supabase = createClient();

    setSaving(true);
    setError("");
    setSuccess("");

    const { error: updateError } = await supabase
      .from("subscription_plans")
      .update({ is_active: newValue })
      .eq("id", plan.id);

    if (updateError) {
      setError(updateError.message);
      setSaving(false);
      return;
    }

    setSuccess(`${plan.name} plan updated.`);
    await loadData();
    setSaving(false);
  }

  async function logout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  const companyMap = useMemo(
    () => new Map(companies.map((company) => [company.id, company.name])),
    [companies]
  );

  const planMap = useMemo(
    () => new Map(plans.map((plan) => [plan.id, plan.name])),
    [plans]
  );

  const filteredSubscriptions = subscriptions.filter((subscription) => {
    const companyName = companyMap.get(subscription.company_id) || "";
    const planName = planMap.get(subscription.plan_id) || "";

    const matchesSearch =
      companyName.toLowerCase().includes(search.toLowerCase()) ||
      planName.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === "all" || subscription.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const activeCount = subscriptions.filter(
    (item) => item.status === "active"
  ).length;

  const trialCount = subscriptions.filter(
    (item) => item.status === "trialing"
  ).length;

  const pastDueCount = subscriptions.filter(
    (item) => item.status === "past_due"
  ).length;

  const formatMoney = (amount: number, currency: string) =>
    new Intl.NumberFormat("en-CA", {
      style: "currency",
      currency,
    }).format(amount);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F3F5F8]">
        <p className="font-semibold text-[#142D4E]">
          Loading subscription management...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F3F5F8] text-slate-800">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b bg-white px-5 py-5 md:px-8">
        <div>
          <p className="text-xs text-slate-500">
            Canadian Freight Board
          </p>
          <h1 className="mt-1 text-xl font-bold text-[#142D4E]">
            Subscription Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage company plans and subscription records.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => router.push("/admin")}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-[#142D4E] hover:bg-slate-50"
          >
            Back to Admin
          </button>

          <button
            onClick={logout}
            className="rounded-lg bg-[#142D4E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#315F89]"
          >
            Logout
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-7xl p-4 md:p-8">
        <div className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Total Subscriptions</p>
            <h2 className="mt-2 text-3xl font-extrabold text-[#142D4E]">
              {subscriptions.length}
            </h2>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Active Subscriptions</p>
            <h2 className="mt-2 text-3xl font-extrabold text-emerald-700">
              {activeCount}
            </h2>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Trial Subscriptions</p>
            <h2 className="mt-2 text-3xl font-extrabold text-blue-700">
              {trialCount}
            </h2>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Past Due</p>
            <h2 className="mt-2 text-3xl font-extrabold text-amber-600">
              {pastDueCount}
            </h2>
          </div>
        </div>

        <section className="mb-7 rounded-xl border bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#142D4E]">
                Subscription Plans
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Configure your available CAD and USD plans.
              </p>
            </div>

            <button
              onClick={() => setShowPlanForm(!showPlanForm)}
              className="rounded-lg bg-[#315F89] px-4 py-2 text-sm font-semibold text-white hover:bg-[#142D4E]"
            >
              {showPlanForm ? "Close Form" : "Create Plan"}
            </button>
          </div>

          {showPlanForm && (
            <form
              onSubmit={createPlan}
              className="mt-5 grid gap-3 rounded-lg bg-slate-50 p-4 sm:grid-cols-2"
            >
              <input
                value={planName}
                onChange={(event) => setPlanName(event.target.value)}
                placeholder="Plan name"
                maxLength={100}
                required
                className="rounded-lg border bg-white px-3 py-3 text-sm"
              />

              <input
                type="number"
                min="0"
                step="0.01"
                value={planPrice}
                onChange={(event) => setPlanPrice(event.target.value)}
                placeholder="Price"
                required
                className="rounded-lg border bg-white px-3 py-3 text-sm"
              />

              <select
                value={planCurrency}
                onChange={(event) =>
                  setPlanCurrency(event.target.value as "CAD" | "USD")
                }
                className="rounded-lg border bg-white px-3 py-3 text-sm"
              >
                <option value="USD">USD</option>
                <option value="CAD">CAD</option>
              </select>

              <select
                value={planInterval}
                onChange={(event) =>
                  setPlanInterval(event.target.value as "monthly" | "yearly")
                }
                className="rounded-lg border bg-white px-3 py-3 text-sm"
              >
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
              </select>

              <textarea
                value={planDescription}
                onChange={(event) => setPlanDescription(event.target.value)}
                placeholder="Plan description (optional)"
                className="rounded-lg border bg-white px-3 py-3 text-sm sm:col-span-2"
                rows={3}
              />

              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-[#315F89] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50 sm:col-span-2"
              >
                {saving ? "Saving..." : "Save Subscription Plan"}
              </button>
            </form>
          )}

          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className="rounded-xl border border-slate-200 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-[#142D4E]">
                      {plan.name}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      {plan.description || "No description"}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      plan.is_active
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {plan.is_active ? "ACTIVE" : "INACTIVE"}
                  </span>
                </div>

                <p className="mt-4 text-2xl font-extrabold text-[#142D4E]">
                  {formatMoney(Number(plan.price), plan.currency)}
                  <span className="ml-1 text-xs font-medium text-slate-500">
                    / {plan.billing_interval}
                  </span>
                </p>

                <button
                  onClick={() => togglePlan(plan)}
                  disabled={saving}
                  className="mt-4 rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-[#315F89] hover:bg-slate-50 disabled:opacity-50"
                >
                  {plan.is_active ? "Deactivate Plan" : "Activate Plan"}
                </button>
              </div>
            ))}

            {plans.length === 0 && (
              <p className="py-8 text-center text-sm text-slate-500 md:col-span-2">
                No subscription plans created yet.
              </p>
            )}
          </div>
        </section>

        <section className="rounded-xl border bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#142D4E]">
                Company Subscriptions
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                View and manage subscription records.
              </p>
            </div>

            <button
              onClick={() => setShowSubscriptionForm(!showSubscriptionForm)}
              disabled={plans.filter((plan) => plan.is_active).length === 0}
              className="rounded-lg bg-[#315F89] px-4 py-2 text-sm font-semibold text-white hover:bg-[#142D4E] disabled:opacity-50"
            >
              {showSubscriptionForm ? "Close Form" : "Add Subscription"}
            </button>
          </div>

          {showSubscriptionForm && (
            <form
              onSubmit={createSubscription}
              className="mt-5 grid gap-3 rounded-lg bg-slate-50 p-4 sm:grid-cols-2"
            >
              <select
                value={selectedCompany}
                onChange={(event) => setSelectedCompany(event.target.value)}
                required
                className="rounded-lg border bg-white px-3 py-3 text-sm"
              >
                <option value="">Select Company</option>
                {companies.map((company) => (
                  <option key={company.id} value={company.id}>
                    {company.name}
                  </option>
                ))}
              </select>

              <select
                value={selectedPlan}
                onChange={(event) => setSelectedPlan(event.target.value)}
                required
                className="rounded-lg border bg-white px-3 py-3 text-sm"
              >
                <option value="">Select Plan</option>
                {plans
                  .filter((plan) => plan.is_active)
                  .map((plan) => (
                    <option key={plan.id} value={plan.id}>
                      {plan.name} - {formatMoney(Number(plan.price), plan.currency)}
                    </option>
                  ))}
              </select>

              <select
                value={subscriptionStatus}
                onChange={(event) =>
                  setSubscriptionStatus(
                    event.target.value as "trialing" | "active"
                  )
                }
                className="rounded-lg border bg-white px-3 py-3 text-sm"
              >
                <option value="trialing">Trialing</option>
                <option value="active">Active</option>
              </select>

              <label className="text-xs text-slate-500">
                Period Start
                <input
                  type="date"
                  value={subscriptionStart}
                  onChange={(event) => setSubscriptionStart(event.target.value)}
                  className="mt-1 w-full rounded-lg border bg-white px-3 py-3 text-sm"
                />
              </label>

              <label className="text-xs text-slate-500">
                Period End
                <input
                  type="date"
                  value={subscriptionEnd}
                  onChange={(event) => setSubscriptionEnd(event.target.value)}
                  className="mt-1 w-full rounded-lg border bg-white px-3 py-3 text-sm"
                />
              </label>

              {subscriptionStatus === "trialing" && (
                <label className="text-xs text-slate-500">
                  Trial End Date
                  <input
                    type="date"
                    value={subscriptionTrialEnd}
                    onChange={(event) =>
                      setSubscriptionTrialEnd(event.target.value)
                    }
                    className="mt-1 w-full rounded-lg border bg-white px-3 py-3 text-sm"
                  />
                </label>
              )}

              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-[#315F89] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50 sm:col-span-2"
              >
                {saving ? "Saving..." : "Create Subscription"}
              </button>
            </form>
          )}

          <div className="mt-5 grid gap-3 md:grid-cols-2">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search company or plan..."
              className="rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
            />

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm"
            >
              <option value="all">All Statuses</option>
              <option value="trialing">Trialing</option>
              <option value="active">Active</option>
              <option value="past_due">Past Due</option>
              <option value="cancelled">Cancelled</option>
              <option value="expired">Expired</option>
            </select>
          </div>

          <div className="mt-5 space-y-3">
            {filteredSubscriptions.map((subscription) => (
              <div
                key={subscription.id}
                className="rounded-xl border border-slate-200 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-[#142D4E]">
                      {companyMap.get(subscription.company_id) ||
                        "Unknown Company"}
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                      Plan: {planMap.get(subscription.plan_id) || "Unknown Plan"}
                    </p>

                    <p className="mt-2 text-xl font-extrabold text-[#142D4E]">
                      {formatMoney(
                        Number(subscription.amount),
                        subscription.currency
                      )}
                      <span className="ml-1 text-xs font-medium text-slate-500">
                        / {subscription.billing_interval}
                      </span>
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      statusStyles[subscription.status]
                    }`}
                  >
                    {subscription.status.replace("_", " ").toUpperCase()}
                  </span>
                </div>

                <div className="mt-4 grid gap-2 text-xs text-slate-500 sm:grid-cols-2">
                  <p>
                    Start:{" "}
                    {subscription.current_period_start
                      ? new Date(
                          subscription.current_period_start
                        ).toLocaleDateString()
                      : "Not set"}
                  </p>

                  <p>
                    End:{" "}
                    {subscription.current_period_end
                      ? new Date(
                          subscription.current_period_end
                        ).toLocaleDateString()
                      : "Not set"}
                  </p>

                  <p>
                    Trial End:{" "}
                    {subscription.trial_ends_at
                      ? new Date(subscription.trial_ends_at).toLocaleDateString()
                      : "Not applicable"}
                  </p>

                  <p>
                    Created:{" "}
                    {new Date(subscription.created_at).toLocaleDateString()}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                  {subscription.status !== "active" && (
                    <button
                      onClick={() =>
                        updateSubscriptionStatus(subscription, "active")
                      }
                      disabled={saving}
                      className="rounded-lg border border-green-200 px-3 py-2 text-xs font-semibold text-green-700 hover:bg-green-50 disabled:opacity-50"
                    >
                      Mark Active
                    </button>
                  )}

                  {subscription.status !== "past_due" && (
                    <button
                      onClick={() =>
                        updateSubscriptionStatus(subscription, "past_due")
                      }
                      disabled={saving}
                      className="rounded-lg border border-amber-200 px-3 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-50 disabled:opacity-50"
                    >
                      Mark Past Due
                    </button>
                  )}

                  {subscription.status !== "cancelled" && (
                    <button
                      onClick={() =>
                        updateSubscriptionStatus(subscription, "cancelled")
                      }
                      disabled={saving}
                      className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      Cancel Subscription
                    </button>
                  )}
                </div>
              </div>
            ))}

            {filteredSubscriptions.length === 0 && (
              <p className="py-10 text-center text-sm text-slate-500">
                No subscriptions found.
              </p>
            )}
          </div>
        </section>

        <div className="mt-8 flex justify-end">
          <button
            onClick={loadData}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-[#315F89] hover:bg-blue-50"
          >
            Refresh Data
          </button>
        </div>

        <footer className="mt-8 pb-4 text-center text-xs text-slate-400">
          © 2026 Canadian Freight Board. Platform Administration.
        </footer>
      </div>
    </main>
  );
}
