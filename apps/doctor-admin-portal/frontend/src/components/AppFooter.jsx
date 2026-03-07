import { Link } from 'react-router-dom'
import { Stethoscope, ShieldCheck, LifeBuoy, FileText } from 'lucide-react'

export default function AppFooter() {
  return (
    <footer className="mt-12 border-t border-slate-200 bg-white text-slate-600">
      <div className="max-w-7xl mx-auto px-6 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
        <div className="md:col-span-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-500 flex items-center justify-center">
              <Stethoscope className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="font-display font-bold text-lg text-slate-900">MedBook</p>
              <p className="text-xs text-slate-500">
                Preventive Health Monitoring — built for clinics & care teams.
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center gap-2 text-slate-800 text-sm font-semibold">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                Secure by design
              </div>
              <p className="mt-2 text-xs text-slate-600">
                JWT auth + role-based access across Admin & Doctor portals.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center gap-2 text-slate-800 text-sm font-semibold">
                <FileText className="w-4 h-4 text-sky-500" />
                Audit-ready logs
              </div>
              <p className="mt-2 text-xs text-slate-600">
                Activity tracking and exportable reporting for operations.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center gap-2 text-slate-800 text-sm font-semibold">
                <LifeBuoy className="w-4 h-4 text-amber-500" />
                Built to scale
              </div>
              <p className="mt-2 text-xs text-slate-600">
                Clean REST APIs ready for future mobile apps.
              </p>
            </div>
          </div>
        </div>

        <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-8">
          <div>
            <p className="text-sm font-semibold text-slate-900">Product</p>
            <div className="mt-4 flex flex-col gap-2 text-sm">
              <a href="#features" className="hover:text-slate-900 transition-colors">Features</a>
              <a href="#how-it-works" className="hover:text-slate-900 transition-colors">How it works</a>
              <a href="#security" className="hover:text-slate-900 transition-colors">Security</a>
            </div>
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">Portals</p>
            <div className="mt-4 flex flex-col gap-2 text-sm">
              <Link to="/doctor/login" className="hover:text-slate-900 transition-colors">Doctor login</Link>
              <Link to="/doctor/register" className="hover:text-slate-900 transition-colors">Doctor register</Link>
              <Link to="/admin/login" className="hover:text-slate-900 transition-colors">Admin login</Link>
            </div>
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">Support</p>
            <div className="mt-4 flex flex-col gap-2 text-sm">
              <a href="#faq" className="hover:text-slate-900 transition-colors">FAQ</a>
              <a href="#contact" className="hover:text-slate-900 transition-colors">Contact</a>
            </div>
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">Legal</p>
            <div className="mt-4 flex flex-col gap-2 text-sm">
              <a href="#security" className="hover:text-slate-900 transition-colors">Data protection</a>
              <a href="#security" className="hover:text-slate-900 transition-colors">Access control</a>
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

