import { Leaf, Recycle, Target, Users } from "lucide-react";

import { Card } from "@/components/ui/primitives";

export const metadata = { title: "About — SmartVeg" };

const VALUES = [
  {
    icon: Target,
    title: "Traceable by default",
    description:
      "Every request, collection and processing record carries a timestamped history so nothing is lost between the stall and the facility.",
  },
  {
    icon: Recycle,
    title: "Measure what matters",
    description:
      "Estimated, actual, received, rejected and processed weights are kept separate — recovery rates are honest, not averaged away.",
  },
  {
    icon: Users,
    title: "Built around real roles",
    description:
      "Distributors, drivers, administrators and facility operators each get a workspace that mirrors how they actually work.",
  },
  {
    icon: Leaf,
    title: "Honest about AI",
    description:
      "Image classification runs in demo mode until a trained model is provided, and every demo prediction is clearly labelled as such.",
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-16">
      <span className="badge bg-primary-light text-primary-dark">About SmartVeg</span>
      <h1 className="mt-4 text-4xl font-bold text-ink">
        A single platform for the whole vegetable-waste journey
      </h1>
      <p className="mt-5 max-w-3xl text-lg text-muted">
        SmartVeg is an AI-driven Smart Vegetable Waste Collection and Resource Recovery Management
        System. It coordinates the people and vehicles that move vegetable waste out of busy urban
        markets and into processing facilities, where it becomes compost, biogas or animal feed.
      </p>

      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        {VALUES.map((value) => (
          <Card key={value.title} className="p-6">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-light text-primary-dark">
              <value.icon className="h-5 w-5" />
            </span>
            <h2 className="mt-4 text-lg font-semibold text-ink">{value.title}</h2>
            <p className="mt-2 text-sm text-muted">{value.description}</p>
          </Card>
        ))}
      </div>

      <Card className="mt-10 p-8">
        <h2 className="text-xl font-semibold text-ink">How the data stays trustworthy</h2>
        <ul className="mt-4 space-y-3 text-sm text-muted">
          <li>
            <strong className="text-ink">No invented numbers.</strong> Dashboard metrics are
            aggregated from the database at request time — never hardcoded.
          </li>
          <li>
            <strong className="text-ink">A real workflow.</strong> Requests can only move through
            allowed transitions (Submitted → Verified → Assigned → Collected → Delivered →
            Processing → Processed) and every hop is recorded.
          </li>
          <li>
            <strong className="text-ink">Separated weights.</strong> The estimated weight at
            submission is never overwritten by the actual weight recorded at pickup.
          </li>
          <li>
            <strong className="text-ink">Labeled simulations.</strong> Route geometry and AI
            predictions that fall back to heuristics are flagged so operators know what is real.
          </li>
        </ul>
      </Card>
    </div>
  );
}
