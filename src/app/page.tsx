import Link from 'next/link';

export default function Home() {
  return (
    <main className="min-h-screen">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-4 border-b border-zinc-800">
        <span className="text-xl font-bold text-emerald-500">SnapList</span>
        <div className="flex gap-3">
          <Link href="/login" className="px-4 py-2 text-sm text-zinc-300 hover:text-white transition">Log in</Link>
          <Link href="/signup" className="px-4 py-2 text-sm bg-emerald-600 hover:bg-emerald-500 rounded-lg font-medium transition">Sign up free</Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="flex flex-col items-center text-center px-6 pt-20 pb-16">
        <div className="inline-flex items-center gap-2 px-3 py-1 mb-6 text-xs font-medium bg-emerald-500/10 text-emerald-400 rounded-full border border-emerald-500/20">
          🚀 AI-Powered Reselling
        </div>
        <h1 className="text-4xl sm:text-6xl font-bold tracking-tight leading-tight max-w-3xl">
          Snap. Price. List.<br />
          <span className="text-emerald-500">Everywhere.</span>
        </h1>
        <p className="mt-6 text-lg text-zinc-400 max-w-xl">
          Take a photo of any item. AI identifies it, pulls real sold comps, and generates a perfect listing in seconds.
        </p>
        <div className="flex gap-3 mt-8">
          <Link href="/signup" className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 rounded-lg font-semibold text-white transition shadow-lg shadow-emerald-500/20">
            Start Free Trial
          </Link>
          <Link href="/bulk" className="px-6 py-3 bg-zinc-800 hover:bg-zinc-700 rounded-lg font-semibold text-white transition border border-zinc-700">
            ⚡ Bulk Mode
          </Link>
          <a href="#pricing" className="px-6 py-3 border border-zinc-700 hover:border-zinc-500 rounded-lg font-semibold text-zinc-300 transition">
            View Pricing
          </a>
        </div>
      </section>

      {/* How It Works */}
      <section className="px-6 py-16 max-w-5xl mx-auto">
        <h2 className="text-2xl font-bold text-center mb-12">How It Works</h2>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-8">
          {[
            { icon: '📸', title: 'Snap', desc: 'Take a photo of your item' },
            { icon: '🔍', title: 'Identify', desc: 'AI detects brand, model & details' },
            { icon: '💰', title: 'Price', desc: 'Real eBay sold comps & pricing' },
            { icon: '🚀', title: 'List', desc: 'Auto-generated listing, one tap' },
          ].map((step, i) => (
            <div key={i} className="flex flex-col items-center text-center p-6 bg-zinc-900 rounded-xl border border-zinc-800">
              <span className="text-4xl mb-4">{step.icon}</span>
              <h3 className="font-semibold text-lg mb-2">{step.title}</h3>
              <p className="text-sm text-zinc-400">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="px-6 py-16 max-w-5xl mx-auto">
        <h2 className="text-2xl font-bold text-center mb-4">Simple Pricing</h2>
        <p className="text-center text-zinc-400 mb-12">7-day free trial. No credit card required.</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {[
            { name: 'Pro', price: '$59.99', listings: '200/mo', features: ['AI identification', 'eBay sold comps', 'Auto-generated listings', 'Quick & High Value modes'] },
            { name: 'Business', price: '$99.99', listings: '1,000/mo', features: ['Everything in Pro', 'Cross-platform listing', 'Bulk scan mode', 'Priority support'], popular: true },
            { name: 'Enterprise', price: '$199.99', listings: 'Unlimited', features: ['Everything in Business', 'API access', 'Multi-user accounts', 'White label option'] },
          ].map((plan, i) => (
            <div key={i} className={`relative flex flex-col p-6 rounded-xl border ${plan.popular ? 'border-emerald-500 bg-emerald-500/5' : 'border-zinc-800 bg-zinc-900'}`}>
              {plan.popular && <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 text-xs font-bold bg-emerald-500 text-white rounded-full">Most Popular</span>}
              <h3 className="text-lg font-bold">{plan.name}</h3>
              <div className="mt-4 mb-1">
                <span className="text-3xl font-bold">{plan.price}</span>
                <span className="text-zinc-400 text-sm">/month</span>
              </div>
              <p className="text-sm text-zinc-400 mb-6">{plan.listings} listings</p>
              <ul className="space-y-3 mb-8 flex-1">
                {plan.features.map((f, j) => (
                  <li key={j} className="flex items-center gap-2 text-sm text-zinc-300">
                    <span className="text-emerald-500">✓</span> {f}
                  </li>
                ))}
              </ul>
              <Link href="/signup" className={`block text-center py-2.5 rounded-lg font-semibold transition ${plan.popular ? 'bg-emerald-600 hover:bg-emerald-500 text-white' : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200'}`}>
                Start Free Trial
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-800 px-6 py-8 text-center text-sm text-zinc-500">
        © 2026 SnapList. All rights reserved.
      </footer>
    </main>
  );
}
