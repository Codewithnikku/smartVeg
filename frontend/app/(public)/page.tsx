import {
  ArrowRight,
  BarChart3,
  ClipboardCheck,
  Container,
  Factory,
  Leaf,
  MapPin,
  Play,
  Recycle,
  Route,
  ShieldCheck,
  Sparkles,
  Sprout,
  Truck,
  Users,
} from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/primitives";

const HERO_PILLS = [
  { icon: Sparkles, label: "Smart Classification", sub: "with AI" },
  { icon: Route, label: "Optimized Collection", sub: "Routes" },
  { icon: ClipboardCheck, label: "Track Every", sub: "Step" },
  { icon: Leaf, label: "Support", sub: "Green Future" },
];

const FEATURES = [
  {
    icon: Sparkles,
    title: "AI Vegetable Classification",
    description:
      "Upload a photo and let the vision model identify the vegetable type and spoilage condition, with confidence scores for every prediction.",
  },
  {
    icon: Route,
    title: "Route Optimization",
    description:
      "Capacitated vehicle routing computes the shortest collection route for each truck while respecting payload limits and stops.",
  },
  {
    icon: Truck,
    title: "Fleet & Driver Management",
    description:
      "Assign vehicles to batches, track capacity usage and keep every pickup linked to the driver who completed it.",
  },
  {
    icon: Recycle,
    title: "Processing Tracking",
    description:
      "Facilities record received, accepted, rejected, input and output weights to measure true recovery rates.",
  },
  {
    icon: BarChart3,
    title: "Live Analytics",
    description:
      "Dashboards compute waste collected, recovery rate and environmental impact directly from your operational data.",
  },
  {
    icon: ShieldCheck,
    title: "Audited Workflow",
    description:
      "Every status change is timestamped and permission-checked so mandatory lifecycle stages can never be skipped.",
  },
];

const STEPS = [
  {
    icon: ClipboardCheck,
    title: "Distributor registers waste",
    description:
      "A stall owner submits the vegetable type, estimated weight, condition and a photo. AI suggests the classification.",
  },
  {
    icon: ShieldCheck,
    title: "Administrator verifies",
    description:
      "The market admin validates the request, corrects the classification if needed and approves it into the collection queue.",
  },
  {
    icon: MapPin,
    title: "Route is optimized",
    description:
      "Requests are grouped into a batch for a vehicle. The optimizer orders the stops within the vehicle's capacity.",
  },
  {
    icon: Truck,
    title: "Driver collects & delivers",
    description:
      "The driver confirms the actual weight at pickup and delivers the batch to the processing facility.",
  },
  {
    icon: Factory,
    title: "Facility processes",
    description:
      "The facility inspects, records received and rejected weights, then processes the accepted waste into compost or biogas.",
  },
  {
    icon: Sprout,
    title: "Resources recovered",
    description:
      "Recovery metrics, CO₂ savings and landfill diversion are computed from real records, closing the loop.",
  },
];

const ROLES = [
  {
    icon: Container,
    role: "Distributor",
    points: [
      "Register vegetable waste with photos",
      "Track request status in real time",
      "See personal impact and history",
    ],
  },
  {
    icon: Truck,
    role: "Collection Driver",
    points: [
      "View the optimized daily route",
      "Confirm actual pickup weights",
      "Log deliveries to facilities",
    ],
  },
  {
    icon: Users,
    role: "Market Administrator",
    points: [
      "Verify and assign requests",
      "Manage vehicles and drivers",
      "Monitor all analytics and reports",
    ],
  },
  {
    icon: Factory,
    role: "Facility Operator",
    points: [
      "Receive and inspect batches",
      "Record processing inputs & outputs",
      "Report recovery rates",
    ],
  },
];

export default function LandingPage() {
  return (
    <>
      <section className="bg-[radial-gradient(ellipse_at_55%_0%,#e7f6ec_0%,#f7fbf8_50%,#fff_100%)]">
        <div className="mx-auto max-w-7xl px-4 pb-8 pt-6 sm:px-6 lg:pb-12 lg:pt-10">
          <div className="grid overflow-hidden rounded-[2rem] border border-white bg-white/80 shadow-soft lg:min-h-[420px] lg:grid-cols-[0.94fr_1.06fr]">
            <div className="flex flex-col justify-center px-6 py-10 sm:px-10 lg:px-14 lg:py-14">
              <span className="mb-5 inline-flex w-fit items-center gap-2 rounded-full bg-primary-light px-3 py-1.5 text-xs font-semibold text-primary-dark">
                <Leaf className="h-3.5 w-3.5" />
                A smarter way to recover food
              </span>
              <h1 className="text-5xl font-extrabold tracking-tight text-primary-dark sm:text-6xl">
                Smart<span className="text-primary">Veg</span>
              </h1>
              <p className="mt-3 max-w-xl text-2xl font-bold leading-tight text-ink sm:text-[2rem]">
                Turning Vegetable Waste into a Greener Tomorrow
              </p>
              <p className="mt-4 max-w-lg text-base leading-7 text-muted">
                SmartVeg connects vegetable markets, collection vehicles, and processing facilities
                to reduce waste and recover valuable resources.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="/register">
                  <Button size="lg">
                    Register Waste <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/how-it-works">
                  <Button size="lg" variant="outline" className="bg-white">
                    <Play className="h-4 w-4 fill-current" /> Explore Platform
                  </Button>
                </Link>
              </div>
            </div>

            <div className="relative min-h-[280px] overflow-hidden sm:min-h-[360px] lg:min-h-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/vegetable-market.jpg"
                alt="Fresh vegetables displayed at a local market"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-white/20 via-transparent to-primary-dark/10" />
              <div className="absolute bottom-4 left-4 right-4 rounded-2xl border border-white/60 bg-white/90 p-4 shadow-soft backdrop-blur sm:bottom-6 sm:left-6 sm:right-6">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-primary text-white">
                    <Recycle className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-semibold text-ink">From market surplus to new resources</p>
                    <p className="mt-0.5 text-sm text-muted">Every collection, tracked end to end.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {HERO_PILLS.map((pill) => (
              <div
                key={pill.label}
                className="flex items-center gap-3 rounded-2xl border border-white bg-white/90 px-3 py-3.5 shadow-card sm:justify-center sm:px-4"
              >
                <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-primary-light text-primary-dark">
                  <pill.icon className="h-5 w-5" />
                </span>
                <p className="text-xs font-semibold leading-4 text-ink sm:text-sm">
                  {pill.label}
                  <br />
                  <span className="font-normal text-muted">{pill.sub}</span>
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Impact targets - clearly labelled as illustrative */}
      <section className="border-y border-slate-100 bg-surface2">
        <div className="mx-auto max-w-6xl px-4 py-12">
          <div className="grid gap-6 text-center sm:grid-cols-2 lg:grid-cols-4">
            {[
              { value: "4", label: "Connected roles" },
              { value: "10", label: "Lifecycle stages tracked" },
              { value: "60+", label: "API endpoints" },
              { value: "100%", label: "Status changes timestamped" },
            ].map((stat) => (
              <div key={stat.label}>
                <p className="text-3xl font-bold text-primary">{stat.value}</p>
                <p className="mt-1 text-sm text-muted">{stat.label}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 text-center text-xs text-muted">
            Illustrative platform capabilities. Operational figures are computed live from your own
            database inside the dashboard.
          </p>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-4 py-16 lg:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold text-ink">Everything the waste lifecycle needs</h2>
          <p className="mt-3 text-muted">
            Purpose-built modules for each step — no spreadsheets, no gaps in the chain of custody.
          </p>
        </div>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <div key={feature.title} className="card p-6">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-light text-primary-dark">
                <feature.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-lg font-semibold text-ink">{feature.title}</h3>
              <p className="mt-2 text-sm text-muted">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="border-y border-slate-100 bg-surface2">
        <div className="mx-auto max-w-6xl px-4 py-16 lg:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold text-ink">How SmartVeg works</h2>
            <p className="mt-3 text-muted">
              A single continuous pipeline from stall to recovered resource.
            </p>
          </div>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {STEPS.map((step, index) => (
              <div key={step.title} className="card p-6">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">
                    {index + 1}
                  </span>
                  <step.icon className="h-5 w-5 text-primary" />
                </div>
                <h3 className="mt-4 font-semibold text-ink">{step.title}</h3>
                <p className="mt-2 text-sm text-muted">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Roles */}
      <section className="mx-auto max-w-6xl px-4 py-16 lg:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold text-ink">Built for four distinct roles</h2>
          <p className="mt-3 text-muted">
            Each role gets a focused workspace with only the permissions they need.
          </p>
        </div>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {ROLES.map((item) => (
            <div key={item.role} className="card p-6">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-light text-primary-dark">
                <item.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-semibold text-ink">{item.role}</h3>
              <ul className="mt-3 space-y-2 text-sm text-muted">
                {item.points.map((point) => (
                  <li key={point} className="flex gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 flex-none rounded-full bg-primary" />
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 pb-20">
        <div className="rounded-3xl bg-primary px-8 py-12 text-center text-white shadow-glow">
          <h2 className="text-3xl font-bold">Ready to reduce vegetable waste?</h2>
          <p className="mx-auto mt-3 max-w-xl text-white/80">
            Create an account as a distributor or contact your market administrator to be onboarded.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/register">
              <Button size="lg" className="bg-white text-primary hover:bg-primary-light">
                Create an account
              </Button>
            </Link>
            <Link href="/login">
              <Button
                size="lg"
                variant="outline"
                className="border-white/40 bg-transparent text-white hover:bg-white/10"
              >
                Login
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
