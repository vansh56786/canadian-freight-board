"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Plan = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  currency: "USD" | "CAD";
  billing_interval: string;
  features: string[] | null;
  is_active: boolean;
};

type Subscription = {
  id: string;
  status: string;
  amount: number;
  currency: string;
  current_period_end: string | null;
};

export default function SubscriptionPage() {
  const supabase = createClient();

  const [plan, setPlan] = useState<Plan | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [companyName, setCompanyName] = useState("");

  useEffect(() => {
    async function loadSubscription() {
      setLoading(true);

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        window.location.href = "/login";
        return;
      }

      const { data: membership, error: membershipError } = await supabase
        .from("company_members")
        .select("company_id, companies(name)")
        .eq("user_id", user.id)
        .limit(1)
        .maybeSingle();

      if (membershipError || !membership) {
        setMessage(
          "Your company account is not linked yet. Please contact CFB support."
        );
        setLoading(false);
        return;
      }

      const company = membership.companies as unknown as { name: string } | null;
      setCompanyName(company?.name ?? "Your Company");

      const { data: planData, error: planError } = await supabase
        .from("subscription_plans")
        .select("*")
        .eq("name", "CFB Premium")
        .eq("is_active", true)
        .limit(1)
        .maybeSingle();

      if (planError || !planData) {
        setMessage("The CFB Premium plan is currently unavailable.");
        setLoading(false);
        return;
      }

      setPlan(planData as Plan);

      const { data: subscriptionData } = await supabase
        .from("subscriptions")
        .select("id, status, amount, currency, current_period_end")
        .eq("company_id", membership.company_id)
        .in("status", ["active", "past_due", "cancelled"])
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      setSubscription(subscriptionData as Subscription | null);
      setLoading(false);
    }

    loadSubscription();
  }, []);

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-50 flex items-center justify-center">
        <p className="text-slate-600">Loading subscription...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-5xl">
        <Link href="/" className="text-sm font-medium text-blue-700 hover:underline">
          ← Back to Dashboard
        </Link>

        <div className="mt-6">
          <p className="text-sm font-semibold uppercase tracking-wider text-blue-700">
            CFB Membership
          </p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">
            Subscription
          </h1>
          <p className="mt-2 text-slate-600">
            Explore Canadian Freight Board and unlock business features with
            CFB Premium.
          </p>
          <p className="mt-2 text-sm text-slate-500">
            Company: {companyName}
          </p>
        </div>

        {message && (
          <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            {message}
          </div>
        )}

        {subscription?.status === "active" && (
          <div className="mt-6 rounded-xl border border-green-200 bg-green-50 p-5">
            <h2 className="font-semibold text-green-800">
              Your subscription is active
            </h2>
            <p className="mt-1 text-sm text-green-700">
              Your company currently has an active CFB subscription.
            </p>
          </div>
        )}

        {subscription?.status === "past_due" && (
          <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-5">
            <h2 className="font-semibold text-amber-800">
              Payment requires attention
            </h2>
            <p className="mt-1 text-sm text-amber-700">
              Please contact CFB support to resolve your subscription payment.
            </p>
          </div>
        )}

        {plan && (
          <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-800">
                  CFB PREMIUM
                </span>
                <h2 className="mt-4 text-2xl font-bold text-slate-900">
                  {plan.name}
                </h2>
                <p className="mt-2 max-w-xl text-slate-600">
                  {plan.description ||
                    "Full access to Canadian Freight Board business features."}
                </p>
              </div>

              <div className="sm:text-right">
                <p className="text-3xl font-bold text-slate-900">
                  {new Intl.NumberFormat("en-US", {
                    style: "currency",
                    currency: plan.currency,
                    maximumFractionDigits: 0,
                  }).format(Number(plan.price))}
                </p>
                <p className="text-sm text-slate-500">
                  per {plan.billing_interval}
                </p>
              </div>
            </div>

            <div className="my-7 border-t border-slate-200" />

            <h3 className="font-semibold text-slate-900">
              Premium membership includes
            </h3>

            <ul className="mt-4 space-y-3 text-sm text-slate-700">
              {(
                plan.features?.length
                  ? plan.features
                  : [
                      "Post and manage freight loads",
                      "Access carrier and truck listings",
                      "Request and manage bookings",
                      "Manage freight documents",
                      "Access company subscription features",
                    ]
              ).map((feature, index) => (
                <li key={index} className="flex items-start gap-3">
                  <span className="font-bold text-green-600">✓</span>
                  <span>{feature}</span>
                </li>
              ))}
            </ul>

            <div className="mt-8 rounded-xl bg-slate-50 p-4">
              <p className="text-sm font-medium text-slate-800">
                Subscription payment
              </p>
              <p className="mt-1 text-sm text-slate-600">
                Secure online checkout will be available after the payment
                gateway is connected and verified.
              </p>
              <button
                type="button"
                disabled
                className="mt-4 w-full cursor-not-allowed rounded-xl bg-slate-300 px-5 py-3 font-semibold text-slate-600 sm:w-auto"
              >
                Online payment coming soon
              </button>
            </div>
          </section>
        )}

        <p className="mt-6 text-center text-xs text-slate-500">
          Browsing the platform is free. Paid business actions require an
          active company subscription.
        </p>
      </div>
    </main>
  );
}