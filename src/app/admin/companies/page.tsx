
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Company = {
  id: string;
  name: string;
  status: "active" | "suspended";
  created_at: string;
};

type Member = {
  company_id: string;
  user_id: string;
  member_role: string;
  full_name: string | null;
};

type AvailableUser = {
  user_id: string;
  full_name: string | null;
  user_role: string;
};

export default function CompaniesPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [availableUsers, setAvailableUsers] = useState<AvailableUser[]>([]);
  const [memberSelections, setMemberSelections] = useState<
    Record<string, string>
  >({});
  const [companyName, setCompanyName] = useState("");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadCompanies = useCallback(async () => {
    const supabase = createClient();

    setError("");

    const { data: companyData, error: companyError } = await supabase
      .from("companies")
      .select("id, name, status, created_at")
      .order("created_at", { ascending: false });

    if (companyError) {
      setError(companyError.message);
      return;
    }

    setCompanies((companyData || []) as Company[]);

    const { data: memberData, error: memberError } = await supabase
      .from("company_members")
      .select("company_id, user_id, member_role");

    if (memberError) {
      setError(memberError.message);
      return;
    }

    const rawMembers = memberData || [];

    const { data: profileData, error: profileError } = await supabase
      .from("profiles")
      .select("user_id, full_name, user_role");

    if (profileError) {
      setError(profileError.message);
      return;
    }

    const profileMap = new Map(
      (profileData || []).map((profile) => [
        profile.user_id,
        profile.full_name,
      ])
    );

    setAvailableUsers(
      (profileData || [])
        .filter(
          (profile) =>
            profile.user_role === "broker" ||
            profile.user_role === "carrier"
        )
        .map((profile) => ({
          user_id: profile.user_id,
          full_name: profile.full_name,
          user_role: profile.user_role,
        }))
    );

    setMembers(
      rawMembers.map((member) => ({
        company_id: member.company_id,
        user_id: member.user_id,
        member_role: member.member_role,
        full_name: profileMap.get(member.user_id) || null,
      }))
    );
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

      await loadCompanies();

      if (active) setLoading(false);
    }

    verifyAdmin();

    return () => {
      active = false;
    };
  }, [router, loadCompanies]);

  async function createCompany(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const name = companyName.trim();

    if (!name) {
      setError("Please enter a company name.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    const supabase = createClient();

    const { error: insertError } = await supabase
      .from("companies")
      .insert({
        name,
        status: "active",
      });

    if (insertError) {
      setError(
        insertError.code === "23505"
          ? "This company name already exists."
          : insertError.message
      );
      setSaving(false);
      return;
    }

    setCompanyName("");
    setSuccess("Company created successfully.");

    await loadCompanies();
    setSaving(false);
  }

  async function addMember(companyId: string) {
    const userId = memberSelections[companyId];

    if (!userId) {
      setError("Please select a user first.");
      return;
    }

    const selectedUser = availableUsers.find(
      (user) => user.user_id === userId
    );

    if (
      !selectedUser ||
      (selectedUser.user_role !== "broker" &&
        selectedUser.user_role !== "carrier")
    ) {
      setError("Selected user has an invalid role.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    const supabase = createClient();

    const { error: insertError } = await supabase
      .from("company_members")
      .insert({
        company_id: companyId,
        user_id: userId,
        member_role: selectedUser.user_role,
      });

    if (insertError) {
      setError(
        insertError.code === "23505"
          ? "This user is already a member of this company."
          : insertError.message
      );
      setSaving(false);
      return;
    }

    setMemberSelections((current) => ({
      ...current,
      [companyId]: "",
    }));

    setSuccess("Member added to the company successfully.");

    await loadCompanies();
    setSaving(false);
  }

  async function removeMember(member: Member, companyName: string) {
    const confirmed = window.confirm(
      `Remove ${member.full_name || "this user"} from ${companyName}? Their account will not be deleted.`
    );

    if (!confirmed) return;

    setSaving(true);
    setError("");
    setSuccess("");

    const supabase = createClient();

    const { error: deleteError } = await supabase
      .from("company_members")
      .delete()
      .eq("company_id", member.company_id)
      .eq("user_id", member.user_id);

    if (deleteError) {
      setError(deleteError.message);
      setSaving(false);
      return;
    }

    setSuccess("Member removed from the company.");
    await loadCompanies();
    setSaving(false);
  }

  async function toggleStatus(company: Company) {
    const newStatus =
      company.status === "active" ? "suspended" : "active";

    const confirmed = window.confirm(
      `Are you sure you want to ${newStatus} ${company.name}?`
    );

    if (!confirmed) return;

    const supabase = createClient();

    setError("");
    setSuccess("");

    const { error: updateError } = await supabase
      .from("companies")
      .update({ status: newStatus })
      .eq("id", company.id);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setSuccess(`${company.name} is now ${newStatus}.`);
    await loadCompanies();
  }

  async function logout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  const filteredCompanies = companies.filter((company) =>
    company.name.toLowerCase().includes(search.toLowerCase())
  );

  const activeCount = companies.filter(
    (company) => company.status === "active"
  ).length;

  const suspendedCount = companies.filter(
    (company) => company.status === "suspended"
  ).length;

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F3F5F8]">
        <p className="font-semibold text-[#142D4E]">
          Loading company management...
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
            Customer Companies
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage registered customer companies.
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
        <div className="mb-7 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Total Companies</p>
            <h2 className="mt-2 text-3xl font-extrabold text-[#142D4E]">
              {companies.length}
            </h2>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Active Companies</p>
            <h2 className="mt-2 text-3xl font-extrabold text-emerald-700">
              {activeCount}
            </h2>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Suspended Companies</p>
            <h2 className="mt-2 text-3xl font-extrabold text-red-600">
              {suspendedCount}
            </h2>
          </div>
        </div>

        <section className="mb-7 rounded-xl border bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-[#142D4E]">
            Register New Company
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Create a company workspace for a new customer.
          </p>

          <form
            onSubmit={createCompany}
            className="mt-5 flex flex-col gap-3 sm:flex-row"
          >
            <input
              type="text"
              value={companyName}
              onChange={(event) => setCompanyName(event.target.value)}
              placeholder="Enter company name"
              maxLength={150}
              className="min-w-0 flex-1 rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
              required
            />

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#315F89] px-6 py-3 text-sm font-semibold text-white hover:bg-[#142D4E] disabled:opacity-60"
            >
              {saving ? "Creating..." : "Create Company"}
            </button>
          </form>
        </section>

        {error && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            {success}
          </div>
        )}

        <section className="rounded-xl border bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#142D4E]">
                Registered Companies
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Company details and registered members.
              </p>
            </div>

            <button
              onClick={loadCompanies}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-[#315F89] hover:bg-blue-50"
            >
              Refresh
            </button>
          </div>

          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search companies..."
            className="mt-5 w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
          />

          <div className="mt-5 space-y-4">
            {filteredCompanies.map((company) => {
              const companyMembers = members.filter(
                (member) => member.company_id === company.id
              );

              const linkedUserIds = new Set(
                companyMembers.map((member) => member.user_id)
              );

              const usersForCompany = availableUsers.filter(
                (user) => !linkedUserIds.has(user.user_id)
              );

              return (
                <div
                  key={company.id}
                  className="rounded-xl border border-slate-200 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-[#142D4E]">
                        {company.name}
                      </h3>

                      <p className="mt-1 text-xs text-slate-400">
                        Created:{" "}
                        {new Date(company.created_at).toLocaleDateString()}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            company.status === "active"
                              ? "bg-green-100 text-green-700"
                              : "bg-red-100 text-red-700"
                          }`}
                        >
                          {company.status.toUpperCase()}
                        </span>

                        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                          {companyMembers.length} Members
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => toggleStatus(company)}
                      disabled={saving}
                      className={`rounded-lg px-4 py-2 text-xs font-semibold disabled:opacity-50 ${
                        company.status === "active"
                          ? "border border-red-200 text-red-600 hover:bg-red-50"
                          : "bg-green-600 text-white hover:bg-green-700"
                      }`}
                    >
                      {company.status === "active"
                        ? "Suspend Company"
                        : "Activate Company"}
                    </button>
                  </div>

                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <h4 className="mb-3 text-sm font-bold text-[#142D4E]">
                      Add Existing User
                    </h4>

                    <div className="flex flex-col gap-2 sm:flex-row">
                      <select
                        value={memberSelections[company.id] || ""}
                        onChange={(event) =>
                          setMemberSelections((current) => ({
                            ...current,
                            [company.id]: event.target.value,
                          }))
                        }
                        className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-blue-500"
                      >
                        <option value="">Select a Broker or Carrier</option>

                        {usersForCompany.map((user) => (
                          <option key={user.user_id} value={user.user_id}>
                            {user.full_name || "Name not provided"} (
                            {user.user_role})
                          </option>
                        ))}
                      </select>

                      <button
                        onClick={() => addMember(company.id)}
                        disabled={
                          saving ||
                          !memberSelections[company.id] ||
                          usersForCompany.length === 0
                        }
                        className="rounded-lg bg-[#315F89] px-5 py-3 text-sm font-semibold text-white hover:bg-[#142D4E] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {saving ? "Please wait..." : "Add Member"}
                      </button>
                    </div>

                    {usersForCompany.length === 0 && (
                      <p className="mt-2 text-xs text-slate-400">
                        All available Broker and Carrier users are already linked to this company.
                      </p>
                    )}
                  </div>

                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <h4 className="mb-3 text-sm font-bold text-[#142D4E]">
                      Company Members
                    </h4>

                    {companyMembers.length === 0 ? (
                      <p className="text-sm text-slate-400">
                        No members linked to this company yet.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {companyMembers.map((member) => (
                          <div
                            key={member.user_id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-3"
                          >
                            <div>
                              <p className="text-sm font-semibold text-slate-700">
                                {member.full_name || "Name not provided"}
                              </p>
                              <p className="mt-1 font-mono text-xs text-slate-400">
                                {member.user_id.slice(0, 8)}...
                              </p>
                            </div>

                            <div className="flex items-center gap-2">
                              <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold capitalize text-blue-700">
                                {member.member_role}
                              </span>

                              <button
                                onClick={() =>
                                  removeMember(member, company.name)
                                }
                                disabled={saving}
                                className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {filteredCompanies.length === 0 && (
              <p className="py-10 text-center text-sm text-slate-500">
                No companies found.
              </p>
            )}
          </div>
        </section>

        <footer className="mt-8 pb-4 text-center text-xs text-slate-400">
          © 2026 Canadian Freight Board. Platform Administration.
        </footer>
      </div>
    </main>
  );
}
