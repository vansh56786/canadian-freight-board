
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type DocumentStatus = "Uploaded" | "Pending" | "Approved" | "Rejected";

type FreightDocument = {
  id: string;
  load_id: string;
  booking_id: string;
  broker_id: string;
  carrier_id: string;
  uploaded_by: string;
  name: string;
  type: string;
  file_path: string;
  status: DocumentStatus;
  created_at: string;
  broker_company: string;
  carrier_company: string;
};

type Booking = {
  id: string;
  load_id: string;
  broker_id: string;
  carrier_id: string;
  broker_company: string;
  carrier_company: string;
  origin: string;
  destination: string;
  status: string;
};

const supabase = createClient();

const documentTypes = [
  "Bill of Lading",
  "Proof of Delivery",
  "Rate Confirmation",
  "Invoice",
];

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<FreightDocument[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [userId, setUserId] = useState("");
  const [userRole, setUserRole] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const [selectedBooking, setSelectedBooking] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [documentType, setDocumentType] = useState("Bill of Lading");

  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      setErrorMessage("Please log in to access documents.");
      setLoading(false);
      return;
    }

    setUserId(user.id);

    const { data: profile } = await supabase
      .from("profiles")
      .select("user_role")
      .eq("user_id", user.id)
      .maybeSingle();

    setUserRole(profile?.user_role || "");

    const { data: bookingData, error: bookingError } = await supabase
      .from("bookings")
      .select(
        "id, load_id, broker_id, carrier_id, broker_company, carrier_company, origin, destination, status"
      )
      .or(`broker_id.eq.${user.id},carrier_id.eq.${user.id}`)
      .eq("status", "Confirmed")
      .order("created_at", { ascending: false });

    if (bookingError) {
      setErrorMessage(bookingError.message);
      setLoading(false);
      return;
    }

    const confirmedBookings = (bookingData || []) as Booking[];
    setBookings(confirmedBookings);

    const { data: documentData, error: documentError } = await supabase
      .from("documents")
      .select(
        "id, load_id, booking_id, broker_id, carrier_id, uploaded_by, name, type, file_path, status, created_at"
      )
      .order("created_at", { ascending: false });

    if (documentError) {
      setErrorMessage(documentError.message);
      setLoading(false);
      return;
    }

    const bookingMap = new Map(
      confirmedBookings.map((booking) => [booking.id, booking])
    );

    const visibleDocuments: FreightDocument[] = (documentData || [])
      .map((doc) => {
        const booking = bookingMap.get(doc.booking_id);

        if (!booking) return null;

        return {
          ...doc,
          broker_company: booking.broker_company,
          carrier_company: booking.carrier_company,
        } as FreightDocument;
      })
      .filter((doc): doc is FreightDocument => doc !== null);

    setDocuments(visibleDocuments);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredDocuments = useMemo(() => {
    return documents.filter((doc) => {
      const term = search.toLowerCase();

      const searchMatch =
        doc.id.toLowerCase().includes(term) ||
        doc.load_id.toLowerCase().includes(term) ||
        doc.name.toLowerCase().includes(term) ||
        doc.broker_company.toLowerCase().includes(term) ||
        doc.carrier_company.toLowerCase().includes(term);

      const typeMatch = typeFilter === "All" || doc.type === typeFilter;
      const statusMatch =
        statusFilter === "All" || doc.status === statusFilter;

      return searchMatch && typeMatch && statusMatch;
    });
  }, [documents, search, typeFilter, statusFilter]);

  const pending = documents.filter(
    (doc) => doc.status === "Pending"
  ).length;

  const approved = documents.filter(
    (doc) => doc.status === "Approved"
  ).length;

  const uploaded = documents.filter(
    (doc) => doc.status === "Uploaded"
  ).length;

  async function handleUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
    setErrorMessage("");

    if (!selectedBooking || !selectedFile) {
      setErrorMessage("Select a confirmed booking and a file.");
      return;
    }

    const booking = bookings.find((item) => item.id === selectedBooking);

    if (!booking || !userId) {
      setErrorMessage("Booking or account information is missing.");
      return;
    }

    const allowedTypes = [
      "application/pdf",
      "image/png",
      "image/jpeg",
    ];

    if (!allowedTypes.includes(selectedFile.type)) {
      setErrorMessage("Only PDF, PNG and JPEG files are allowed.");
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      setErrorMessage("File size must be 10 MB or less.");
      return;
    }

    setUploading(true);

    const documentId = `DOC-${Date.now()}`;
    const safeName = selectedFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const filePath = `${booking.id}/${documentId}-${safeName}`;

    const { error: storageError } = await supabase.storage
      .from("cfb-documents")
      .upload(filePath, selectedFile, {
        cacheControl: "3600",
        upsert: false,
        contentType: selectedFile.type,
      });

    if (storageError) {
      setErrorMessage(`File upload failed: ${storageError.message}`);
      setUploading(false);
      return;
    }

    const { error: insertError } = await supabase
      .from("documents")
      .insert({
        id: documentId,
        load_id: booking.load_id,
        booking_id: booking.id,
        broker_id: booking.broker_id,
        carrier_id: booking.carrier_id,
        uploaded_by: userId,
        name: selectedFile.name,
        type: documentType,
        file_path: filePath,
        status: "Uploaded",
      });

    if (insertError) {
      await supabase.storage.from("cfb-documents").remove([filePath]);
      setErrorMessage(`Document record failed: ${insertError.message}`);
      setUploading(false);
      return;
    }

    setSelectedFile(null);
    setSelectedBooking("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    setMessage("Document uploaded successfully!");
    setUploading(false);
    await loadData();
  }

  async function updateStatus(
    doc: FreightDocument,
    status: DocumentStatus
  ) {
    setMessage("");
    setErrorMessage("");

    if (userRole !== "broker" || doc.broker_id !== userId) {
      setErrorMessage("Only the booking broker can review this document.");
      return;
    }

    const { error } = await supabase
      .from("documents")
      .update({ status })
      .eq("id", doc.id);

    if (error) {
      setErrorMessage(error.message);
      return;
    }

    setMessage(`Document ${status.toLowerCase()} successfully.`);
    await loadData();
  }

  async function downloadDocument(doc: FreightDocument) {
    setErrorMessage("");

    const { data, error } = await supabase.storage
      .from("cfb-documents")
      .createSignedUrl(doc.file_path, 60);

    if (error || !data?.signedUrl) {
      setErrorMessage(
        error?.message || "Unable to create document download link."
      );
      return;
    }

    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  function statusStyle(status: DocumentStatus) {
    switch (status) {
      case "Approved":
        return "bg-green-100 text-green-700";
      case "Pending":
        return "bg-amber-100 text-amber-700";
      case "Rejected":
        return "bg-red-100 text-red-700";
      default:
        return "bg-blue-100 text-blue-700";
    }
  }

  return (
    <main className="min-h-screen bg-[#F3F5F8] p-6 md:p-10">
      <div className="mx-auto max-w-7xl space-y-8">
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
            Documents Management
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Upload, download and review documents for confirmed freight bookings.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Total Documents</p>
            <h2 className="mt-2 text-3xl font-bold text-[#142D4E]">
              {documents.length}
            </h2>
          </div>

          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Pending Review</p>
            <h2 className="mt-2 text-3xl font-bold text-amber-600">
              {pending}
            </h2>
          </div>

          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Approved</p>
            <h2 className="mt-2 text-3xl font-bold text-green-600">
              {approved}
            </h2>
          </div>

          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Uploaded</p>
            <h2 className="mt-2 text-3xl font-bold text-blue-600">
              {uploaded}
            </h2>
          </div>
        </div>

        <section className="rounded-xl bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-[#142D4E]">
            Upload Document
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Choose a confirmed booking before uploading its document.
          </p>

          <form onSubmit={handleUpload} className="mt-5 space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-600">
                  Confirmed Booking
                </label>

                <select
                  required
                  value={selectedBooking}
                  onChange={(e) => setSelectedBooking(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm outline-none"
                >
                  <option value="">Select booking</option>

                  {bookings.map((booking) => (
                    <option key={booking.id} value={booking.id}>
                      {booking.load_id} | {booking.origin} → {booking.destination}
                    </option>
                  ))}
                </select>

                {bookings.length === 0 && (
                  <p className="mt-2 text-xs text-amber-600">
                    No confirmed bookings available.
                  </p>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-600">
                  Document Type
                </label>

                <select
                  value={documentType}
                  onChange={(e) => setDocumentType(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm outline-none"
                >
                  {documentTypes.map((type) => (
                    <option key={type}>{type}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-600">
                  Select File
                </label>

                <input
                  ref={fileInputRef}
                  required
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                  onChange={(e) =>
                    setSelectedFile(e.target.files?.[0] || null)
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"
                />

                <p className="mt-1 text-xs text-slate-400">
                  PDF, PNG or JPEG. Maximum 10 MB.
                </p>
              </div>
            </div>

            <button
              type="submit"
              disabled={uploading || bookings.length === 0}
              className="rounded-lg bg-[#142D4E] px-6 py-3 text-sm font-semibold text-white hover:bg-[#315F89] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {uploading ? "Uploading..." : "Upload Document"}
            </button>
          </form>
        </section>

        {message && (
          <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            {message}
          </div>
        )}

        {errorMessage && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {errorMessage}
          </div>
        )}

        <section className="rounded-xl bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-[#142D4E]">
            Search & Filter Documents
          </h2>

          <div className="mt-5 grid gap-4 md:grid-cols-3">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search document or load ID..."
              className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#315F89]"
            />

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm"
            >
              <option value="All">All Document Types</option>
              {documentTypes.map((type) => (
                <option key={type}>{type}</option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm"
            >
              <option value="All">All Statuses</option>
              <option>Uploaded</option>
              <option>Pending</option>
              <option>Approved</option>
              <option>Rejected</option>
            </select>
          </div>
        </section>

        <section className="overflow-hidden rounded-xl bg-white shadow-sm">
          <div className="border-b border-slate-100 p-6">
            <h2 className="text-xl font-bold text-[#142D4E]">
              All Documents
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {filteredDocuments.length} documents found
            </p>
          </div>

          {loading ? (
            <p className="p-8 text-center text-slate-500">
              Loading documents...
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1100px] text-left text-sm">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="p-4">Document ID</th>
                    <th className="p-4">Load ID</th>
                    <th className="p-4">Document Name</th>
                    <th className="p-4">Type</th>
                    <th className="p-4">Broker</th>
                    <th className="p-4">Carrier</th>
                    <th className="p-4">Date</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredDocuments.map((doc) => (
                    <tr key={doc.id} className="border-t border-slate-100">
                      <td className="p-4 font-semibold text-[#315F89]">
                        {doc.id}
                      </td>

                      <td className="p-4">{doc.load_id}</td>

                      <td className="p-4 font-medium">{doc.name}</td>

                      <td className="p-4">{doc.type}</td>

                      <td className="p-4">{doc.broker_company}</td>

                      <td className="p-4">{doc.carrier_company}</td>

                      <td className="p-4">
                        {new Date(doc.created_at).toLocaleDateString("en-CA", {
                          month: "short",
                          day: "2-digit",
                          year: "numeric",
                        })}
                      </td>

                      <td className="p-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(doc.status)}`}
                        >
                          {doc.status}
                        </span>
                      </td>

                      <td className="p-4">
                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={() => downloadDocument(doc)}
                            className="rounded-lg bg-[#315F89] px-3 py-2 text-xs font-semibold text-white hover:bg-[#142D4E]"
                          >
                            Download
                          </button>

                          {userRole === "broker" &&
                            doc.broker_id === userId &&
                            (doc.status === "Pending" ||
                              doc.status === "Uploaded") && (
                              <>
                                <button
                                  onClick={() =>
                                    updateStatus(doc, "Approved")
                                  }
                                  className="rounded-lg bg-green-600 px-3 py-2 text-xs font-semibold text-white"
                                >
                                  Approve
                                </button>

                                <button
                                  onClick={() =>
                                    updateStatus(doc, "Rejected")
                                  }
                                  className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white"
                                >
                                  Reject
                                </button>
                              </>
                            )}
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filteredDocuments.length === 0 && (
                    <tr>
                      <td
                        colSpan={9}
                        className="p-8 text-center text-slate-500"
                      >
                        {loading
                          ? "Loading..."
                          : "No documents found for your confirmed bookings."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <p className="text-xs text-slate-400">
          Documents are stored in private Supabase Storage and are accessible
          only to authorized booking participants.
        </p>
      </div>
    </main>
  );
}
