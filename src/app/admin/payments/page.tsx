
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Company = {
  id: string;
  name: string;
};

type Subscription = {
  id: string;
  company_id: string;
  status: string;
  amount: number;
  currency: string;
};

type Payment = {
  id: string;
  company_id: string;
  subscription_id: string | null;
  amount: number;
  currency: string;
  status: string;
  payment_provider: string | null;
  provider_payment_id: string | null;
  description: string | null;
  paid_at: string | null;
  created_at: string;
};

type Invoice = {
  id: string;
  company_id: string;
  subscription_id: string | null;
  payment_id: string | null;
  invoice_number: string;
  amount: number;
  currency: string;
  status: string;
  description: string | null;
  due_at: string | null;
  issued_at: string | null;
  paid_at: string | null;
  created_at: string;
};

const initialPaymentForm = {
  company_id: "",
  subscription_id: "",
  amount: "",
  currency: "USD",
  status: "pending",
  payment_provider: "",
  description: "",
};

const initialInvoiceForm = {
  company_id: "",
  subscription_id: "",
  amount: "",
  currency: "USD",
  invoice_number: "",
  status: "draft",
  description: "",
  due_at: "",
};

export default function AdminPaymentsPage() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<"payments" | "invoices">(
    "payments"
  );

  const [companies, setCompanies] = useState<Company[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);

  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [showInvoiceForm, setShowInvoiceForm] = useState(false);

  const [paymentForm, setPaymentForm] = useState(initialPaymentForm);
  const [invoiceForm, setInvoiceForm] = useState(initialInvoiceForm);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      router.replace("/login");
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("user_role")
      .eq("user_id", user.id)
      .maybeSingle();

    if (profileError || profile?.user_role !== "admin") {
      router.replace("/");
      return;
    }

    const [
      companiesResult,
      subscriptionsResult,
      paymentsResult,
      invoicesResult,
    ] = await Promise.all([
      supabase.from("companies").select("id, name").order("name"),
      supabase
        .from("subscriptions")
        .select("id, company_id, status, amount, currency")
        .order("created_at", { ascending: false }),
      supabase
        .from("payments")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("invoices")
        .select("*")
        .order("created_at", { ascending: false }),
    ]);

    const queryError =
      companiesResult.error ||
      subscriptionsResult.error ||
      paymentsResult.error ||
      invoicesResult.error;

    if (queryError) {
      setErrorMessage(queryError.message);
      setLoading(false);
      return;
    }

    setCompanies((companiesResult.data || []) as Company[]);
    setSubscriptions((subscriptionsResult.data || []) as Subscription[]);
    setPayments((paymentsResult.data || []) as Payment[]);
    setInvoices((invoicesResult.data || []) as Invoice[]);

    setLoading(false);
  }, [router, supabase]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const companyName = (id: string) =>
    companies.find((company) => company.id === id)?.name || "Unknown company";

  const formatMoney = (amount: number, currency: string) =>
    new Intl.NumberFormat("en-CA", {
      style: "currency",
      currency,
    }).format(Number(amount || 0));

  const formatDate = (date: string | null) => {
    if (!date) return "—";
    return new Date(date).toLocaleDateString("en-CA");
  };

  const totalRevenue = payments
    .filter((payment) => payment.status === "succeeded")
    .reduce(
      (total, payment) => ({
        CAD:
          total.CAD +
          (payment.currency === "CAD" ? Number(payment.amount) : 0),
        USD:
          total.USD +
          (payment.currency === "USD" ? Number(payment.amount) : 0),
      }),
      { CAD: 0, USD: 0 }
    );

  const pendingPayments = payments.filter(
    (payment) => payment.status === "pending"
  ).length;

  const failedPayments = payments.filter(
    (payment) => payment.status === "failed"
  ).length;

  const paidInvoices = invoices.filter(
    (invoice) => invoice.status === "paid"
  ).length;

  const filteredPayments = payments.filter((payment) => {
    const company = companyName(payment.company_id).toLowerCase();
    const term = search.toLowerCase();

    const matchesSearch =
      company.includes(term) ||
      (payment.description || "").toLowerCase().includes(term) ||
      (payment.provider_payment_id || "").toLowerCase().includes(term);

    const matchesStatus =
      statusFilter === "all" || payment.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const filteredInvoices = invoices.filter((invoice) => {
    const company = companyName(invoice.company_id).toLowerCase();
    const term = search.toLowerCase();

    const matchesSearch =
      company.includes(term) ||
      invoice.invoice_number.toLowerCase().includes(term);

    const matchesStatus =
      statusFilter === "all" || invoice.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const createPayment = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setErrorMessage("");

    if (!paymentForm.company_id || Number(paymentForm.amount) < 0) {
      setErrorMessage("Please enter valid payment details.");
      setSaving(false);
      return;
    }

    const { error } = await supabase.from("payments").insert({
      company_id: paymentForm.company_id,
      subscription_id: paymentForm.subscription_id || null,
      amount: Number(paymentForm.amount),
      currency: paymentForm.currency,
      status: paymentForm.status,
      payment_provider: paymentForm.payment_provider || null,
      description: paymentForm.description || null,
      paid_at:
        paymentForm.status === "succeeded" ? new Date().toISOString() : null,
    });

    if (error) {
      setErrorMessage(error.message);
    } else {
      setMessage("Payment record created successfully.");
      setPaymentForm(initialPaymentForm);
      setShowPaymentForm(false);
      await loadData();
    }

    setSaving(false);
  };

  const createInvoice = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setErrorMessage("");

    if (
      !invoiceForm.company_id ||
      !invoiceForm.invoice_number.trim() ||
      Number(invoiceForm.amount) < 0
    ) {
      setErrorMessage("Please enter valid invoice details.");
      setSaving(false);
      return;
    }

    const { error } = await supabase.from("invoices").insert({
      company_id: invoiceForm.company_id,
      subscription_id: invoiceForm.subscription_id || null,
      invoice_number: invoiceForm.invoice_number.trim(),
      amount: Number(invoiceForm.amount),
      currency: invoiceForm.currency,
      status: invoiceForm.status,
      description: invoiceForm.description || null,
      due_at: invoiceForm.due_at
        ? new Date(`${invoiceForm.due_at}T12:00:00`).toISOString()
        : null,
      issued_at: new Date().toISOString(),
      paid_at:
        invoiceForm.status === "paid" ? new Date().toISOString() : null,
    });

    if (error) {
      setErrorMessage(error.message);
    } else {
      setMessage("Invoice created successfully.");
      setInvoiceForm(initialInvoiceForm);
      setShowInvoiceForm(false);
      await loadData();
    }

    setSaving(false);
  };

  const updatePaymentStatus = async (
    payment: Payment,
    status: string
  ) => {
    setMessage("");
    setErrorMessage("");

    const { error } = await supabase
      .from("payments")
      .update({
        status,
        paid_at:
          status === "succeeded"
            ? payment.paid_at || new Date().toISOString()
            : null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", payment.id);

    if (error) {
      setErrorMessage(error.message);
    } else {
      setMessage("Payment status updated.");
      await loadData();
    }
  };

  const updateInvoiceStatus = async (
    invoice: Invoice,
    status: string
  ) => {
    setMessage("");
    setErrorMessage("");

    const { error } = await supabase
      .from("invoices")
      .update({
        status,
        paid_at:
          status === "paid"
            ? invoice.paid_at || new Date().toISOString()
            : null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", invoice.id);

    if (error) {
      setErrorMessage(error.message);
    } else {
      setMessage("Invoice status updated.");
      await loadData();
    }
  };

  const statusClass = (status: string) => {
    switch (status) {
      case "succeeded":
      case "paid":
        return "bg-green-100 text-green-700";
      case "pending":
      case "open":
      case "draft":
        return "bg-yellow-100 text-yellow-700";
      case "failed":
      case "uncollectible":
        return "bg-red-100 text-red-700";
      case "refunded":
      case "void":
        return "bg-gray-100 text-gray-700";
      default:
        return "bg-blue-100 text-blue-700";
    }
  };

  const inputClass =
    "w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-800 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100";

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50">
        <p className="text-sm font-medium text-gray-600">
          Loading payment management...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 p-4 text-gray-800 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <Link
              href="/admin"
              className="mb-2 inline-flex items-center text-sm font-medium text-blue-700 hover:text-blue-900"
            >
              ← Back to Admin Dashboard
            </Link>

            <h1 className="text-2xl font-bold text-[#142D4E] sm:text-3xl">
              Payments & Revenue
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              Manage customer payments, invoices and revenue records.
            </p>
          </div>

          <button
            onClick={loadData}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold hover:bg-gray-100"
          >
            ↻ Refresh Data
          </button>
        </div>

        {message && (
          <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
            {message}
          </div>
        )}

        {errorMessage && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {errorMessage}
          </div>
        )}

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Total Payments</p>
            <p className="mt-2 text-3xl font-bold text-[#142D4E]">
              {payments.length}
            </p>
            <p className="mt-1 text-xs text-gray-400">All payment records</p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Successful Payments</p>
            <p className="mt-2 text-3xl font-bold text-green-600">
              {payments.filter((p) => p.status === "succeeded").length}
            </p>
            <p className="mt-1 text-xs text-gray-400">Completed records</p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Pending Payments</p>
            <p className="mt-2 text-3xl font-bold text-yellow-600">
              {pendingPayments}
            </p>
            <p className="mt-1 text-xs text-gray-400">
              {failedPayments} failed payments
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Paid Invoices</p>
            <p className="mt-2 text-3xl font-bold text-blue-700">
              {paidInvoices}
            </p>
            <p className="mt-1 text-xs text-gray-400">
              Out of {invoices.length} invoices
            </p>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-gray-500">
              Successful Revenue · CAD
            </p>
            <p className="mt-2 text-2xl font-bold text-green-700">
              {formatMoney(totalRevenue.CAD, "CAD")}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-gray-500">
              Successful Revenue · USD
            </p>
            <p className="mt-2 text-2xl font-bold text-green-700">
              {formatMoney(totalRevenue.USD, "USD")}
            </p>
          </div>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setActiveTab("payments");
                  setStatusFilter("all");
                }}
                className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                  activeTab === "payments"
                    ? "bg-[#142D4E] text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                Payments ({payments.length})
              </button>

              <button
                onClick={() => {
                  setActiveTab("invoices");
                  setStatusFilter("all");
                }}
                className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                  activeTab === "invoices"
                    ? "bg-[#142D4E] text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                Invoices ({invoices.length})
              </button>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search company or record..."
                className={inputClass}
              />

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className={inputClass}
              >
                <option value="all">All Statuses</option>
                {activeTab === "payments" ? (
                  <>
                    <option value="pending">Pending</option>
                    <option value="succeeded">Succeeded</option>
                    <option value="failed">Failed</option>
                    <option value="refunded">Refunded</option>
                  </>
                ) : (
                  <>
                    <option value="draft">Draft</option>
                    <option value="open">Open</option>
                    <option value="paid">Paid</option>
                    <option value="void">Void</option>
                    <option value="uncollectible">Uncollectible</option>
                  </>
                )}
              </select>

              <button
                onClick={() => {
                  if (activeTab === "payments") {
                    setPaymentForm({
                      ...initialPaymentForm,
                      company_id: companies[0]?.id || "",
                    });
                    setShowPaymentForm(true);
                  } else {
                    setInvoiceForm({
                      ...initialInvoiceForm,
                      company_id: companies[0]?.id || "",
                    });
                    setShowInvoiceForm(true);
                  }
                }}
                disabled={companies.length === 0}
                className="whitespace-nowrap rounded-lg bg-[#315F89] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#24496c] disabled:cursor-not-allowed disabled:opacity-50"
              >
                + Add {activeTab === "payments" ? "Payment" : "Invoice"}
              </button>
            </div>
          </div>

          {activeTab === "payments" && (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
                    <th className="px-4 py-3">Company</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Provider</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Update Status</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredPayments.map((payment) => (
                    <tr
                      key={payment.id}
                      className="border-b border-gray-100 hover:bg-gray-50"
                    >
                      <td className="px-4 py-4 font-semibold">
                        {companyName(payment.company_id)}
                        <p className="mt-1 max-w-[220px] truncate text-xs font-normal text-gray-400">
                          {payment.description || "No description"}
                        </p>
                      </td>

                      <td className="px-4 py-4 font-semibold">
                        {formatMoney(payment.amount, payment.currency)}
                      </td>

                      <td className="px-4 py-4">
                        {payment.payment_provider || "Manual"}
                      </td>

                      <td className="px-4 py-4 text-gray-500">
                        {formatDate(payment.created_at)}
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(
                            payment.status
                          )}`}
                        >
                          {payment.status}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <select
                          value={payment.status}
                          onChange={(e) =>
                            updatePaymentStatus(payment, e.target.value)
                          }
                          className="rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-xs"
                        >
                          <option value="pending">Pending</option>
                          <option value="succeeded">Succeeded</option>
                          <option value="failed">Failed</option>
                          <option value="refunded">Refunded</option>
                        </select>
                      </td>
                    </tr>
                  ))}

                  {filteredPayments.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-10 text-center text-gray-500"
                      >
                        No payment records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === "invoices" && (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
                    <th className="px-4 py-3">Invoice Number</th>
                    <th className="px-4 py-3">Company</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Due Date</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Update Status</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredInvoices.map((invoice) => (
                    <tr
                      key={invoice.id}
                      className="border-b border-gray-100 hover:bg-gray-50"
                    >
                      <td className="px-4 py-4 font-semibold">
                        {invoice.invoice_number}
                        <p className="mt-1 text-xs font-normal text-gray-400">
                          {invoice.description || "No description"}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        {companyName(invoice.company_id)}
                      </td>

                      <td className="px-4 py-4 font-semibold">
                        {formatMoney(invoice.amount, invoice.currency)}
                      </td>

                      <td className="px-4 py-4 text-gray-500">
                        {formatDate(invoice.due_at)}
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(
                            invoice.status
                          )}`}
                        >
                          {invoice.status}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <select
                          value={invoice.status}
                          onChange={(e) =>
                            updateInvoiceStatus(invoice, e.target.value)
                          }
                          className="rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-xs"
                        >
                          <option value="draft">Draft</option>
                          <option value="open">Open</option>
                          <option value="paid">Paid</option>
                          <option value="void">Void</option>
                          <option value="uncollectible">Uncollectible</option>
                        </select>
                      </td>
                    </tr>
                  ))}

                  {filteredInvoices.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-10 text-center text-gray-500"
                      >
                        No invoices found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {showPaymentForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
            <form
              onSubmit={createPayment}
              className="my-6 w-full max-w-xl space-y-4 rounded-2xl bg-white p-6 shadow-xl"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-[#142D4E]">
                  Add Payment Record
                </h2>
                <button
                  type="button"
                  onClick={() => setShowPaymentForm(false)}
                  className="text-2xl text-gray-400 hover:text-gray-700"
                >
                  ×
                </button>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Customer Company *
                </label>
                <select
                  required
                  value={paymentForm.company_id}
                  onChange={(e) =>
                    setPaymentForm({
                      ...paymentForm,
                      company_id: e.target.value,
                      subscription_id: "",
                    })
                  }
                  className={inputClass}
                >
                  <option value="">Select company</option>
                  {companies.map((company) => (
                    <option key={company.id} value={company.id}>
                      {company.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Subscription (Optional)
                </label>
                <select
                  value={paymentForm.subscription_id}
                  onChange={(e) =>
                    setPaymentForm({
                      ...paymentForm,
                      subscription_id: e.target.value,
                    })
                  }
                  className={inputClass}
                >
                  <option value="">No subscription linked</option>
                  {subscriptions
                    .filter(
                      (subscription) =>
                        subscription.company_id === paymentForm.company_id
                    )
                    .map((subscription) => (
                      <option key={subscription.id} value={subscription.id}>
                        {subscription.status} · {formatMoney(
                          subscription.amount,
                          subscription.currency
                        )}
                      </option>
                    ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Amount *
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={paymentForm.amount}
                    onChange={(e) =>
                      setPaymentForm({
                        ...paymentForm,
                        amount: e.target.value,
                      })
                    }
                    className={inputClass}
                    placeholder="0.00"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Currency
                  </label>
                  <select
                    value={paymentForm.currency}
                    onChange={(e) =>
                      setPaymentForm({
                        ...paymentForm,
                        currency: e.target.value,
                      })
                    }
                    className={inputClass}
                  >
                    <option value="USD">USD</option>
                    <option value="CAD">CAD</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Payment Status
                </label>
                <select
                  value={paymentForm.status}
                  onChange={(e) =>
                    setPaymentForm({
                      ...paymentForm,
                      status: e.target.value,
                    })
                  }
                  className={inputClass}
                >
                  <option value="pending">Pending</option>
                  <option value="succeeded">Succeeded</option>
                  <option value="failed">Failed</option>
                  <option value="refunded">Refunded</option>
                </select>
                <p className="mt-1 text-xs text-gray-400">
                  Manual record only. This does not verify a real payment.
                </p>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Payment Provider
                </label>
                <input
                  value={paymentForm.payment_provider}
                  onChange={(e) =>
                    setPaymentForm({
                      ...paymentForm,
                      payment_provider: e.target.value,
                    })
                  }
                  className={inputClass}
                  placeholder="e.g. Manual"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Description
                </label>
                <textarea
                  value={paymentForm.description}
                  onChange={(e) =>
                    setPaymentForm({
                      ...paymentForm,
                      description: e.target.value,
                    })
                  }
                  className={inputClass}
                  rows={2}
                  placeholder="Payment details..."
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPaymentForm(false)}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#315F89] px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Payment"}
                </button>
              </div>
            </form>
          </div>
        )}

        {showInvoiceForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
            <form
              onSubmit={createInvoice}
              className="my-6 w-full max-w-xl space-y-4 rounded-2xl bg-white p-6 shadow-xl"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-[#142D4E]">
                  Create Invoice
                </h2>
                <button
                  type="button"
                  onClick={() => setShowInvoiceForm(false)}
                  className="text-2xl text-gray-400 hover:text-gray-700"
                >
                  ×
                </button>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Customer Company *
                </label>
                <select
                  required
                  value={invoiceForm.company_id}
                  onChange={(e) =>
                    setInvoiceForm({
                      ...invoiceForm,
                      company_id: e.target.value,
                      subscription_id: "",
                    })
                  }
                  className={inputClass}
                >
                  <option value="">Select company</option>
                  {companies.map((company) => (
                    <option key={company.id} value={company.id}>
                      {company.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Invoice Number *
                </label>
                <input
                  required
                  value={invoiceForm.invoice_number}
                  onChange={(e) =>
                    setInvoiceForm({
                      ...invoiceForm,
                      invoice_number: e.target.value,
                    })
                  }
                  className={inputClass}
                  placeholder="CFB-INV-001"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Subscription (Optional)
                </label>
                <select
                  value={invoiceForm.subscription_id}
                  onChange={(e) =>
                    setInvoiceForm({
                      ...invoiceForm,
                      subscription_id: e.target.value,
                    })
                  }
                  className={inputClass}
                >
                  <option value="">No subscription linked</option>
                  {subscriptions
                    .filter(
                      (subscription) =>
                        subscription.company_id === invoiceForm.company_id
                    )
                    .map((subscription) => (
                      <option key={subscription.id} value={subscription.id}>
                        {subscription.status} · {formatMoney(
                          subscription.amount,
                          subscription.currency
                        )}
                      </option>
                    ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Amount *
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={invoiceForm.amount}
                    onChange={(e) =>
                      setInvoiceForm({
                        ...invoiceForm,
                        amount: e.target.value,
                      })
                    }
                    className={inputClass}
                    placeholder="0.00"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Currency
                  </label>
                  <select
                    value={invoiceForm.currency}
                    onChange={(e) =>
                      setInvoiceForm({
                        ...invoiceForm,
                        currency: e.target.value,
                      })
                    }
                    className={inputClass}
                  >
                    <option value="USD">USD</option>
                    <option value="CAD">CAD</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Invoice Status
                  </label>
                  <select
                    value={invoiceForm.status}
                    onChange={(e) =>
                      setInvoiceForm({
                        ...invoiceForm,
                        status: e.target.value,
                      })
                    }
                    className={inputClass}
                  >
                    <option value="draft">Draft</option>
                    <option value="open">Open</option>
                    <option value="paid">Paid</option>
                    <option value="void">Void</option>
                    <option value="uncollectible">Uncollectible</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={invoiceForm.due_at}
                    onChange={(e) =>
                      setInvoiceForm({
                        ...invoiceForm,
                        due_at: e.target.value,
                      })
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Description
                </label>
                <textarea
                  value={invoiceForm.description}
                  onChange={(e) =>
                    setInvoiceForm({
                      ...invoiceForm,
                      description: e.target.value,
                    })
                  }
                  className={inputClass}
                  rows={2}
                  placeholder="Invoice details..."
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowInvoiceForm(false)}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#315F89] px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Create Invoice"}
                </button>
              </div>
            </form>
          </div>
        )}

        <p className="text-xs text-gray-400">
          CFB internal payment records. Real payment processing and automatic
          payment verification will be connected separately.
        </p>
      </div>
    </main>
  );
}
