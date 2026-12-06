"use client";

import { Download, FileSpreadsheet, FileText } from "lucide-react";
import { useState } from "react";

import { useToast } from "@/components/ui/Toast";
import { Button, Card, CardHeader } from "@/components/ui/primitives";
import { reportService } from "@/services";

const REPORTS = [
  { key: "collections", title: "Collections", description: "Every pickup, its vehicle, actual weight and timestamps." },
  { key: "waste", title: "Waste Requests", description: "All vegetable waste requests with condition and status." },
  { key: "vehicles", title: "Vehicles", description: "Fleet capacity, current load and availability." },
  { key: "processing", title: "Processing Records", description: "Received, accepted, rejected, input and output weights." },
  { key: "environment", title: "Environmental Impact", description: "Aggregated recovery and CO₂ metrics." },
];

export default function AdminReportsPage() {
  const { toast } = useToast();
  const [pending, setPending] = useState<string | null>(null);

  const download = async (type: string, format: "csv" | "pdf") => {
    setPending(`${type}-${format}`);
    try {
      await reportService.download(type, format);
      toast(`${type} report downloaded as ${format.toUpperCase()}.`, "success");
    } catch {
      toast("Report download failed", "error");
    } finally {
      setPending(null);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-ink">Reports</h1>
      <p className="mt-1 text-sm text-muted">
        Export operational data as CSV for analysis or PDF for sharing.
      </p>

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        {REPORTS.map((report) => (
          <Card key={report.key}>
            <CardHeader title={report.title} subtitle={report.description} />
            <div className="flex gap-2 p-5">
              <Button
                variant="outline"
                onClick={() => download(report.key, "csv")}
                loading={pending === `${report.key}-csv`}
              >
                <FileSpreadsheet className="h-4 w-4" /> CSV
              </Button>
              <Button
                variant="outline"
                onClick={() => download(report.key, "pdf")}
                loading={pending === `${report.key}-pdf`}
              >
                <Download className="h-4 w-4" /> PDF
              </Button>
            </div>
          </Card>
        ))}
      </div>

      <Card className="mt-6 flex items-center gap-4 p-6">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-light text-primary-dark">
          <FileText className="h-5 w-5" />
        </span>
        <p className="text-sm text-muted">
          Reports reflect the current database state at download time. No figures are cached or hardcoded.
        </p>
      </Card>
    </div>
  );
}
