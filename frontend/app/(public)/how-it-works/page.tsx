import {
  ClipboardCheck,
  Factory,
  MapPin,
  Recycle,
  ShieldCheck,
  Sparkles,
  Sprout,
  Truck,
} from "lucide-react";

import { Card } from "@/components/ui/primitives";

export const metadata = { title: "How It Works — SmartVeg" };

const STAGES = [
  {
    icon: ClipboardCheck,
    title: "1. Submitted",
    body: "A distributor logs waste with vegetable type, estimated weight, condition and an optional photo.",
  },
  {
    icon: Sparkles,
    title: "2. AI classification (demo)",
    body: "The platform proposes a category and condition. Demo predictions are clearly labelled until a trained model is installed.",
  },
  {
    icon: ShieldCheck,
    title: "3. Verified",
    body: "A market administrator reviews the request, corrects the classification if needed and approves it.",
  },
  {
    icon: MapPin,
    title: "4. Assigned",
    body: "Verified requests are grouped into a batch for a vehicle; the optimizer orders the stops within capacity.",
  },
  {
    icon: Truck,
    title: "5. Collected",
    body: "The driver records the real weight at pickup, which is stored separately from the estimate.",
  },
  {
    icon: Factory,
    title: "6. Delivered",
    body: "The batch is delivered to a processing facility and marked as received.",
  },
  {
    icon: Recycle,
    title: "7. Processing",
    body: "The facility inspects the batch, recording received, accepted and rejected weights plus contamination notes.",
  },
  {
    icon: Sprout,
    title: "8. Processed",
    body: "Input and output quantities are logged, yielding compost, biogas or feed — and a measurable recovery rate.",
  },
];

const RULES = [
  "Mandatory stages cannot be skipped — the API rejects invalid transitions.",
  "Every transition writes a timestamped entry to the request's status history.",
  "Vehicle capacity is validated before a batch can be assigned.",
  "Requests that fail inspection are rejected with a recorded reason.",
];

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-16">
      <div className="mx-auto max-w-2xl text-center">
        <span className="badge bg-primary-light text-primary-dark">How It Works</span>
        <h1 className="mt-4 text-4xl font-bold text-ink">From market stall to recovered resource</h1>
        <p className="mt-4 text-lg text-muted">
          The lifecycle is a guarded state machine. Here is each stage and what triggers it.
        </p>
      </div>

      <ol className="mt-12 space-y-4">
        {STAGES.map((stage) => (
          <li key={stage.title}>
            <Card className="flex items-start gap-4 p-6">
              <span className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-primary-light text-primary-dark">
                <stage.icon className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-semibold text-ink">{stage.title}</h2>
                <p className="mt-1 text-sm text-muted">{stage.body}</p>
              </div>
            </Card>
          </li>
        ))}
      </ol>

      <Card className="mt-12 border-primary/20 bg-primary-light/40 p-8">
        <h2 className="text-xl font-semibold text-ink">Guardrails that keep the data honest</h2>
        <ul className="mt-4 space-y-3 text-sm text-ink">
          {RULES.map((rule) => (
            <li key={rule} className="flex gap-3">
              <span className="mt-1.5 h-1.5 w-1.5 flex-none rounded-full bg-primary" />
              {rule}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
