import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-slate-100 bg-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-lg">🥬</span>
            <span className="text-lg font-bold text-ink">SmartVeg</span>
          </div>
          <p className="mt-3 text-sm text-muted">
            An AI-driven platform connecting vegetable markets, collection vehicles and processing
            facilities to reduce waste and recover resources.
          </p>
        </div>
        <div>
          <p className="text-sm font-semibold text-ink">Platform</p>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li><Link href="/features" className="hover:text-primary">Features</Link></li>
            <li><Link href="/how-it-works" className="hover:text-primary">How It Works</Link></li>
            <li><Link href="/register" className="hover:text-primary">Get Started</Link></li>
            <li><Link href="/login" className="hover:text-primary">Login</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold text-ink">Company</p>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li><Link href="/about" className="hover:text-primary">About</Link></li>
            <li><Link href="/contact" className="hover:text-primary">Contact</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold text-ink">Contact</p>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li>support@smartveg.dev</li>
            <li>+91 90000 00000</li>
            <li>Central Market District</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-100 py-5">
        <p className="text-center text-xs text-muted">
          © {new Date().getFullYear()} SmartVeg. Demonstration project — figures are simulated.
        </p>
      </div>
    </footer>
  );
}
