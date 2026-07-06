const footerLinks = {
  "For Renters": ["Browse Listings", "How It Works", "Renter Resources", "Frequently Asked Questions", "Contact Support"],
  "For Managers": ["List Your Property", "Pricing", "Property Manager Login", "API Docs"],
  "Company": ["About Us", "Careers", "Press", "Blog", "Privacy Policy", "Terms of Service"],
}

export default function FooterSection({ companyName = "Best Renter" }: { companyName?: string }) {
  return (
    <footer className="bg-slate-900 text-slate-300 mt-0">
      <div className="px-8 py-12 space-y-10">
        <div className="grid grid-cols-4 gap-8">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo-bestrenter.png" alt={companyName} className="h-9 w-auto brightness-0 invert" />
              <span className="text-white font-bold text-lg">{companyName}</span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Boston&apos;s most trusted rental platform. Find verified listings, apply online, and manage your tenancy with ease.
            </p>
            <div className="flex gap-3">
              {["twitter", "linkedin", "facebook", "instagram"].map((network) => (
                <a key={network} href="#" className="h-8 w-8 bg-slate-800 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-700 hover:text-white transition-colors">
                  <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z" />
                  </svg>
                </a>
              ))}
            </div>
          </div>

          {Object.entries(footerLinks).map(([title, links]) => (
            <div key={title} className="space-y-4">
              <h4 className="text-white font-semibold text-sm">{title}</h4>
              <ul className="space-y-2.5">
                {links.map((link) => (
                  <li key={link}>
                    <a href="#" className="text-sm text-slate-400 hover:text-white transition-colors">
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="pt-6 border-t border-slate-800 flex items-center justify-between">
          <p className="text-sm text-slate-500">
            © 2025 Best Renter, Inc. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <a href="#" className="text-sm text-slate-500 hover:text-white transition-colors">Privacy</a>
            <a href="#" className="text-sm text-slate-500 hover:text-white transition-colors">Terms</a>
            <a href="#" className="text-sm text-slate-500 hover:text-white transition-colors">Cookies</a>
          </div>
        </div>
      </div>
    </footer>
  )
}
