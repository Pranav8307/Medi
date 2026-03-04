import { Link } from 'react-router-dom'
import { Stethoscope, ShieldCheck, LifeBuoy, FileText } from 'lucide-react'

export default function AppFooter() {
  return (
    <footer className="mt-12 border-t border-slate-200 bg-slate-950 text-slate-300">
      <div className="max-w-7xl mx-auto px-6 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
        <div className="md:col-span-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-500 flex items-center justify-center">
              <Stethoscope className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="font-display font-bold text-lg text-white">MedBook</p>
              <p className="text-xs text-slate-400">
                Preventive Health Monitoring — built for clinics & care teams.
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4">
              <div className="flex items-center gap-2 text-slate-200 text-sm font-semibold">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                Secure by design
              </div>
              <p className="mt-2 text-xs text-slate-400">
                JWT auth + role-based access across Admin & Doctor portals.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4">
              <div className="flex items-center gap-2 text-slate-200 text-sm font-semibold">
                <FileText className="w-4 h-4 text-sky-400" />
                Audit-ready logs
              </div>
              <p className="mt-2 text-xs text-slate-400">
                Activity tracking and exportable reporting for operations.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4">
              <div className="flex items-center gap-2 text-slate-200 text-sm font-semibold">
                <LifeBuoy className="w-4 h-4 text-amber-400" />
                Built to scale
              </div>
              <p className="mt-2 text-xs text-slate-400">
                Clean REST APIs ready for future mobile apps.
              </p>
            </div>
          </div>
        </div>

        <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-8">
          <div>
            <p className="text-sm font-semibold text-white">Product</p>
            <div className="mt-4 flex flex-col gap-2 text-sm">
              <a href="#features" className="hover:text-white transition-colors">Features</a>
              <a href="#how-it-works" className="hover:text-white transition-colors">How it works</a>
              <a href="#security" className="hover:text-white transition-colors">Security</a>
            </div>
          </div>
          <div>
            <p className="text-sm font-semibold text-white">Portals</p>
            <div className="mt-4 flex flex-col gap-2 text-sm">
              <Link to="/doctor/login" className="hover:text-white transition-colors">Doctor login</Link>
              <Link to="/doctor/register" className="hover:text-white transition-colors">Doctor register</Link>
              <Link to="/admin/login" className="hover:text-white transition-colors">Admin login</Link>
            </div>
          </div>
          <div>
            <p className="text-sm font-semibold text-white">Support</p>
            <div className="mt-4 flex flex-col gap-2 text-sm">
              <a href="#faq" className="hover:text-white transition-colors">FAQ</a>
              <a href="#contact" className="hover:text-white transition-colors">Contact</a>
            </div>
          </div>
          <div>
            <p className="text-sm font-semibold text-white">Legal</p>
            <div className="mt-4 flex flex-col gap-2 text-sm">
              <a href="#security" className="hover:text-white transition-colors">Data protection</a>
              <a href="#security" className="hover:text-white transition-colors">Access control</a>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-900">
        <div className="max-w-7xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-slate-500 text-center sm:text-left">
            © {new Date().getFullYear()} MedBook. All rights reserved.
          </p>
          <p className="text-xs text-slate-600 text-center sm:text-right">
            “Better decisions come from better monitoring.”
          </p>
        </div>
      </div>
    </footer>
  )
}

