import {
  BarChart3,
  Bell,
  Boxes,
  FileText,
  MapPinned,
  Recycle,
  Route,
  ScrollText,
  ShieldCheck,
  Sparkles,
  Truck,
  UploadCloud,
} from "lucide-react";

import { Card } from "@/components/ui/primitives";

export const metadata = { title: "Features — SmartVeg" };

const GROUPS = [
  {
    title: "Classification & intake",
    items: [
      { icon: Sparkles, name: "AI image classification", text: "Predict vegetable type, condition and confidence from a photo." },
      { icon: UploadCloud, name: "Image uploads", text: "Cloud storage with a local fallback for development." },
      { icon: FileText, name: "Waste request records", text: "Structured intake with estimated weight and condition." },
    ],
  },
  {
    title: "Logistics & fleet",
    items: [
      { icon: Route, name: "CVRP route optimization", text: "Capacity-aware stop ordering with a greedy fallback." },
      { icon: MapPinned, name: "Interactive maps", text: "OpenStreetMap route preview with simulated geometry labelled." },
      { icon: Truck, name: "Vehicles & drivers", text: "Availability, capacity and driver assignment in one view." },
    ],
  },
  {
    title: "Processing & recovery",
    items: [
      { icon: Recycle, name: "Inspection & processing", text: "Received, accepted, rejected, input and output weights." },
      { icon: Boxes, name: "Batch tracking", text: "Group requests into batches tied to a vehicle and facility." },
      { icon: ShieldCheck, name: "Contamination notes", text: "Capture why material was rejected during inspection." },
    ],
  },
  {
    title: "Analytics & governance",
    items: [
      { icon: BarChart3, name: "Live dashboards", text: "Waste, vehicle and environmental analytics from real data." },
      { icon: FileText, name: "CSV & PDF reports", text: "Export operational reports for stakeholders." },
      { icon: ScrollText, name: "Audit logs", text: "Every privileged action is recorded for accountability." },
    ],
  },
];

const HIGHLIGHTS = [
  { icon: ShieldCheck, label: "Role-based access control" },
  { icon: Bell, label: "In-app notifications" },
  { icon: MapPinned, label: "Haversine geo calculations" },
  { icon: ScrollText, label: "Status history on every request" },
];

export default function FeaturesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16">
      <div className="mx-auto max-w-2xl text-center">
        <span className="badge bg-primary-light text-primary-dark">Features</span>
        <h1 className="mt-4 text-4xl font-bold text-ink">
          Modules covering the full recovery pipeline
        </h1>
        <p className="mt-4 text-lg text-muted">
          Twenty-plus capabilities organized around how waste actually moves.
        </p>
      </div>

      <div className="mt-12 space-y-12">
        {GROUPS.map((group) => (
          <div key={group.title}>
            <h2 className="text-xl font-semibold text-ink">{group.title}</h2>
            <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {group.items.map((item) => (
                <Card key={item.name} className="p-6">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-light text-primary-dark">
                    <item.icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 font-semibold text-ink">{item.name}</h3>
                  <p className="mt-2 text-sm text-muted">{item.text}</p>
                </Card>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-14 flex flex-wrap justify-center gap-3">
        {HIGHLIGHTS.map((item) => (
          <span
            key={item.label}
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-ink"
          >
            <item.icon className="h-4 w-4 text-primary" />
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}
