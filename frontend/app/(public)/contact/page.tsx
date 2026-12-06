import { Mail, MapPin, Phone } from "lucide-react";

import { Card } from "@/components/ui/primitives";

export const metadata = { title: "Contact — SmartVeg" };

const CHANNELS = [
  { icon: Mail, label: "Email", value: "support@smartveg.dev" },
  { icon: Phone, label: "Phone", value: "+91 90000 00000" },
  { icon: MapPin, label: "Address", value: "Central Market District, Bengaluru" },
];

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-16">
      <div className="mx-auto max-w-2xl text-center">
        <span className="badge bg-primary-light text-primary-dark">Contact</span>
        <h1 className="mt-4 text-4xl font-bold text-ink">Get in touch</h1>
        <p className="mt-4 text-lg text-muted">
          Questions about onboarding your market or facility? Reach out through any channel below.
        </p>
      </div>

      <div className="mt-12 grid gap-6 sm:grid-cols-3">
        {CHANNELS.map((channel) => (
          <Card key={channel.label} className="p-6 text-center">
            <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-primary-light text-primary-dark">
              <channel.icon className="h-5 w-5" />
            </span>
            <p className="mt-4 text-sm font-medium text-muted">{channel.label}</p>
            <p className="mt-1 font-semibold text-ink">{channel.value}</p>
          </Card>
        ))}
      </div>

      <Card className="mt-10 p-8">
        <h2 className="text-lg font-semibold text-ink">Onboarding</h2>
        <p className="mt-2 text-sm text-muted">
          Distributors can self-register. Drivers, market administrators and facility operators are
          created by an administrator to keep privileged access controlled — contact your market
          administrator to request an account.
        </p>
      </Card>
    </div>
  );
}
