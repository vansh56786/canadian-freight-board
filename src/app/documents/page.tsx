
"use client";

import { useMemo, useState } from "react";

type DocumentStatus = "Uploaded" | "Pending" | "Approved" | "Rejected";

type FreightDocument = {
  id: string;
  loadId: string;
  name: string;
  type: string;
  broker: string;
  carrier: string;
  date: string;
  status: DocumentStatus;
};

const initialDocuments: FreightDocument[] = [
  {
    id: "DOC-1001",
    loadId: "CFB-1001",
    name: "Toronto-Montreal-BOL.pdf",
    type: "Bill of Lading",
    broker: "Maple Star Logistics",
    carrier: "Northern Carrier Co.",
    date: "Dec 18, 2026",
    status: "Approved",
  },
  {
    id: "DOC-1002",
    loadId: "CFB-1002",
    name: "Vancouver-Calgary-POD.pdf",
    type: "Proof of Delivery",
    broker: "Pacific Freight Group",
    carrier: "Pacific Freight Lines",
    date: "Dec 18, 2026",
    status: "Pending",
  },
  {
    id: "DOC-1003",
    loadId: "CFB-1003",
    name: "Winnipeg-Rate-Confirmation.pdf",
    type: "Rate Confirmation",
    broker: "Northern Logistics",
    carrier: "Alberta Express Logistics",
    date: "Dec 17, 2026",
    status: "Uploaded",
  },
  {
    id: "DOC-1004",
    loadId: "CFB-1004",
    name: "Ottawa-Invoice.pdf",
    type: "Invoice",
    broker: "Capital Freight",
    carrier: "Capital Trucking",
    date: "Dec 16, 2026",
    status: "Rejected",
  },
  {
    id: "DOC-1005",
    loadId: "CFB-1005",
    name: "Toronto-Ottawa-BOL.pdf",
    type: "Bill of Lading",
    broker: "Maple Star Logistics",
    carrier: "Quebec Roadways",
    date: "Dec 15, 2026",
    status: "Pending",
  },
];

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<FreightDocument[]>(initialDocuments);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [documentType, setDocumentType] = useState("Bill of Lading");
  const [loadId, setLoadId] = useState("");

  const filteredDocuments = useMemo(() => {
    return documents.filter((doc) => {
      const searchMatch =
        doc.id.toLowerCase().includes(search.toLowerCase()) ||
        doc.loadId.toLowerCase().includes(search.toLowerCase()) ||
        doc.name.toLowerCase().includes(search.toLowerCase()) ||
        doc.broker.toLowerCase().includes(search.toLowerCase()) ||
        doc.carrier.toLowerCase().includes(search.toLowerCase());

      const typeMatch = typeFilter === "All" || doc.type === typeFilter;
      const statusMatch = statusFilter === "All" || doc.status === statusFilter;

      return searchMatch && typeMatch && statusMatch;
    });
  }, [documents, search, typeFilter, statusFilter]);

  const pending = documents.filter((d) => d.status === "Pending").length;
  const approved = documents.filter((d) => d.status === "Approved").length;
  const uploaded = documents.filter((d) => d.status === "Uploaded").length;

  function handleUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!selectedFile || !loadId.trim()) return;

    const newDocument: FreightDocument = {
      id: `DOC-${Date.now()}`,
      loadId: loadId.trim(),
      name: selectedFile.name,
      type: documentType,
      broker: "Demo Broker",
      carrier: "Demo Carrier",
      date: new Date().toLocaleDateString("en-CA", {
        month: "short",
        day: "2-digit",
        year: "numeric",
      }),
      status: "Uploaded",
    };

    setDocuments((current) => [newDocument, ...current]);
    setSelectedFile(null);
    setLoadId("");
    e.currentTarget.reset();
  }

  function updateStatus(id: string, status: DocumentStatus) {
    setDocuments((current) =>
      current.map((doc) => (doc.id === id ? { ...doc, status } : doc))
    );
  }

  function downloadDocument(doc: FreightDocument) {
    const content = [
      "CANADIAN FREIGHT BOARD",
      "DEMO DOCUMENT RECORD",
      "",
      `Document ID: ${doc.id}`,
      `Load ID: ${doc.loadId}`,
      `Document Name: ${doc.name}`,
      `Document Type: ${doc.type}`,
      `Broker: ${doc.broker}`,
      `Carrier: ${doc.carrier}`,
      `Date: ${doc.date}`,
      `Status: ${doc.status}`,
      "",
      "This is a demonstration record, not an original freight document.",
    ].join("\n");

    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${doc.id}-record.txt`;
    link.click();
    URL.revokeObjectURL(url);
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
            Documents Management
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Manage freight documents, upload records and review document status.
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
            Add a document record to the demo system.
          </p>

          <form onSubmit={handleUpload} className="mt-5 space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-600">
                  Load ID
                </label>
                <input
                  required
                  value={loadId}
                  onChange={(e) => setLoadId(e.target.value)}
                  placeholder="e.g. CFB-1001"
                  className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#315F89]"
                />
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
                  <option>Bill of Lading</option>
                  <option>Proof of Delivery</option>
                  <option>Rate Confirmation</option>
                  <option>Invoice</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-600">
                  Select File
                </label>
                <input
                  required
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              className="rounded-lg bg-[#142D4E] px-6 py-3 text-sm font-semibold text-white hover:bg-[#315F89]"
            >
              Upload Document
            </button>
          </form>
        </section>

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
              <option>Bill of Lading</option>
              <option>Proof of Delivery</option>
              <option>Rate Confirmation</option>
              <option>Invoice</option>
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
                    <td className="p-4">{doc.loadId}</td>
                    <td className="p-4 font-medium">{doc.name}</td>
                    <td className="p-4">{doc.type}</td>
                    <td className="p-4">{doc.broker}</td>
                    <td className="p-4">{doc.carrier}</td>
                    <td className="p-4">{doc.date}</td>
                    <td className="p-4">
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(doc.status)}`}>
                        {doc.status}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => downloadDocument(doc)}
                          className="rounded-lg bg-[#315F89] px-3 py-2 text-xs font-semibold text-white hover:bg-[#142D4E]"
                        >
                          Download Record
                        </button>

                        {(doc.status === "Pending" || doc.status === "Uploaded") && (
                          <>
                            <button
                              onClick={() => updateStatus(doc.id, "Approved")}
                              className="rounded-lg bg-green-600 px-3 py-2 text-xs font-semibold text-white"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => updateStatus(doc.id, "Rejected")}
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
                    <td colSpan={9} className="p-8 text-center text-slate-500">
                      No documents found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <p className="text-xs text-slate-400">
          Demo notice: Uploads and status changes are held in temporary page
          state. Original files are not stored on a server. Download Record
          creates a text summary, not the original PDF.
        </p>

      </div>
    </main>
  );
}
