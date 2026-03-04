import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Stethoscope,
  Shield,
  Clock,
  Users,
  FileCheck,
  Zap,
  ArrowRight,
  HeartPulse,
  BarChart3,
  Siren,
  CheckCircle2,
} from 'lucide-react'
import AppFooter from '../components/AppFooter'

export default function LandingPage() {
  const features = [
    { icon: HeartPulse, title: 'Risk Scoring & Trends', desc: 'Track vitals, compute risk (0–100), and visualize trends over time.' },
    { icon: Siren, title: 'Smart Alerts', desc: 'Auto-generate alerts for high-risk patients and escalate critical cases.' },
    { icon: BarChart3, title: 'Analytics for Admins', desc: 'Risk distribution, patient growth, exports, and system overview.' },
    { icon: Clock, title: 'Appointments & Scheduling', desc: 'Manage appointments with clean statuses and doctor actions.' },
    { icon: FileCheck, title: 'Verification Workflow', desc: 'Admin verification to keep the platform safe and trustworthy.' },
    { icon: Zap, title: 'Fast, Modern UX', desc: 'Premium UI with smooth navigation, charts, and crisp layouts.' },
  ]

  const doctorBenefits = [
    { icon: Users, title: 'Patient Management', desc: 'Track patients and consultation history' },
    { icon: Shield, title: 'Secure Platform', desc: 'HIPAA compliant with end-to-end encryption' },
    { icon: Stethoscope, title: 'Professional Profile', desc: 'Showcase your credentials and build reputation' },
  ]

  const testimonials = [
    {
      quote:
        'MedBook turns raw vitals into clear risk signals. It helps our team prioritize who needs attention first.',
      name: 'Clinic Operations Lead',
      role: 'Preventive Care Program',
    },
    {
      quote:
        'The dashboards and alerts reduce missed follow-ups. It feels like a real product, not a demo.',
      name: 'Senior Physician',
      role: 'Multi-specialty Clinic',
    },
    {
      quote:
        'Admin oversight + doctor workflows in one platform makes coordination much faster day-to-day.',
      name: 'Care Coordinator',
      role: 'Remote Monitoring Unit',
    },
  ]

  return (
    <div className="min-h-screen bg-white">
      {/* Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-md border-b border-slate-200/80 shadow-soft">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-teal-600 flex items-center justify-center">
              <Stethoscope className="w-5 h-5 text-white" />
            </div>
            <span className="font-display font-bold text-xl text-slate-800">MedBook</span>
          </Link>
          <div className="flex items-center gap-4">
            <a
              href="#features"
              className="hidden md:inline px-3 py-2 text-slate-600 font-medium hover:text-slate-800 transition-colors"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="hidden md:inline px-3 py-2 text-slate-600 font-medium hover:text-slate-800 transition-colors"
            >
              How it works
            </a>
            <a
              href="#security"
              className="hidden md:inline px-3 py-2 text-slate-600 font-medium hover:text-slate-800 transition-colors"
            >
              Security
            </a>
            <Link
              to="/doctor/login"
              className="px-4 py-2 text-primary-600 font-medium hover:text-primary-700 transition-colors"
            >
              Doctor Login
            </Link>
            <Link
              to="/admin/login"
              className="px-4 py-2 text-slate-600 font-medium hover:text-slate-800 transition-colors"
            >
              Admin
            </Link>
            <Link
              to="/doctor/register"
              className="px-5 py-2.5 bg-gradient-to-r from-primary-500 to-teal-600 text-white font-medium rounded-xl hover:shadow-glow hover:scale-[1.02] transition-all duration-200"
            >
              Register as Doctor
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-6 bg-hero-pattern bg-mesh">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="text-center lg:text-left"
            >
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/70 border border-white/50 shadow-soft text-sm text-slate-700">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Built for preventive monitoring & clinic workflows
              </div>
              <h1 className="mt-5 font-display font-bold text-4xl sm:text-5xl lg:text-6xl text-slate-900 leading-tight">
                Preventive Health
                <span className="block text-gradient">Monitoring SaaS</span>
              </h1>
              <p className="mt-6 text-lg text-slate-600 max-w-xl mx-auto lg:mx-0">
                Make risk visible. MedBook connects doctors and admins with real-time dashboards,
                AI-powered risk scoring, and smart alerts—so the right patient gets attention at the right time.
              </p>
              <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                <Link
                  to="/doctor/login"
                  className="group inline-flex items-center justify-center gap-2 px-8 py-4 bg-gradient-to-r from-primary-500 to-teal-600 text-white font-semibold rounded-xl shadow-card hover:shadow-card-hover transition-all duration-300"
                >
                  Continue as Doctor
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </Link>
                <Link
                  to="/admin/login"
                  className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-white border-2 border-primary-200 text-primary-600 font-semibold rounded-xl hover:bg-primary-50 transition-all duration-300"
                >
                  Continue as Admin
                </Link>
              </div>
              <div className="mt-10 grid grid-cols-2 sm:grid-cols-3 gap-3 max-w-xl mx-auto lg:mx-0">
                {[
                  { k: '0–100', v: 'Risk Score' },
                  { k: 'Auto', v: 'Alerts' },
                  { k: 'CSV', v: 'Exports' },
                ].map((s) => (
                  <div key={s.v} className="rounded-2xl bg-white/70 border border-white/50 shadow-soft px-4 py-4">
                    <p className="text-xl font-bold text-slate-900">{s.k}</p>
                    <p className="text-xs text-slate-600 mt-1">{s.v}</p>
                  </div>
                ))}
              </div>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="relative"
            >
              <div className="aspect-[4/3] rounded-3xl bg-gradient-to-br from-primary-100 via-teal-50 to-cyan-50 shadow-soft-lg overflow-hidden border border-white/60">
                <img
                  src="https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800&q=80"
                  alt="Healthcare"
                  className="w-full h-full object-cover opacity-90"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-primary-900/20 to-transparent" />
              </div>
              <div className="absolute -bottom-4 -right-4 w-32 h-32 rounded-2xl bg-white shadow-card p-4 animate-float">
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center">
                    <Clock className="w-5 h-5 text-primary-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-800 text-sm">20+ Appointments</p>
                    <p className="text-xs text-slate-500">Today</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24 px-6 bg-slate-50">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="font-display font-bold text-3xl sm:text-4xl text-slate-900">
              Everything you need—end to end
            </h2>
            <p className="mt-4 text-slate-600 max-w-2xl mx-auto">
              From onboarding to monitoring to escalation, MedBook provides a complete workflow for preventive care.
            </p>
          </motion.div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map(({ icon: Icon, title, desc }, i) => (
              <motion.div
                key={title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
                className="p-8 bg-white rounded-2xl shadow-card hover:shadow-card-hover transition-all duration-300 border border-slate-100"
              >
                <div className="w-14 h-14 rounded-xl bg-primary-100 flex items-center justify-center mb-5">
                  <Icon className="w-7 h-7 text-primary-600" />
                </div>
                <h3 className="font-display font-bold text-xl text-slate-800">{title}</h3>
                <p className="mt-3 text-slate-600">{desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="py-24 px-6 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-10 items-center">
            <div>
              <h2 className="font-display font-bold text-3xl sm:text-4xl text-slate-900">
                A clear workflow for real teams
              </h2>
              <p className="mt-4 text-slate-600 max-w-xl">
                Simple onboarding, measurable risk, and a clean path from alert → action.
              </p>
              <div className="mt-8 space-y-4">
                {[
                  { t: '1) Onboard doctors', d: 'Doctors register; admins verify. Role-based access stays clean.' },
                  { t: '2) Monitor patient vitals', d: 'Capture vitals and compute a risk score (0–100) with trends.' },
                  { t: '3) Alert & escalate', d: 'High risk triggers alerts; consecutive high-risk escalates to critical.' },
                  { t: '4) Act & document', d: 'Doctors add notes, prescriptions, and consultation summaries.' },
                ].map((s) => (
                  <div key={s.t} className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                    <p className="font-semibold text-slate-900">{s.t}</p>
                    <p className="mt-1 text-sm text-slate-600">{s.d}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-gradient-to-br from-primary-50 via-white to-teal-50 p-8 shadow-soft-lg">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Product principle
              </p>
              <h3 className="mt-2 font-display font-bold text-2xl text-slate-900">
                “Make risk visible—and make action easy.”
              </h3>
              <p className="mt-4 text-slate-600">
                MedBook reduces decision fatigue with clear severity levels (Low/Medium/High/Critical), consistent dashboards,
                and a workflow designed around outcomes, not clicks.
              </p>
              <div className="mt-6 grid grid-cols-2 gap-4">
                <div className="rounded-2xl bg-white border border-slate-200 p-4">
                  <p className="text-sm font-semibold text-slate-900">Risk colors</p>
                  <p className="text-xs text-slate-600 mt-1">Green / Yellow / Orange / Red</p>
                </div>
                <div className="rounded-2xl bg-white border border-slate-200 p-4">
                  <p className="text-sm font-semibold text-slate-900">Audit trail</p>
                  <p className="text-xs text-slate-600 mt-1">Logs + exports for admins</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-24 px-6 bg-slate-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="font-display font-bold text-3xl sm:text-4xl text-slate-900">
              Premium feel, real workflows
            </h2>
            <p className="mt-4 text-slate-600 max-w-2xl mx-auto">
              A hackathon-ready platform that still looks and behaves like a real SaaS product.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {testimonials.map((t, i) => (
              <motion.div
                key={t.name}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.06 }}
                className="rounded-2xl bg-white border border-slate-100 shadow-card p-7"
              >
                <p className="text-slate-700 leading-relaxed">“{t.quote}”</p>
                <div className="mt-5 pt-5 border-t border-slate-100">
                  <p className="font-semibold text-slate-900">{t.name}</p>
                  <p className="text-xs text-slate-500">{t.role}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Doctor Benefits */}
      <section className="py-24 px-6 bg-white">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="font-display font-bold text-3xl sm:text-4xl text-slate-900">For doctors</h2>
            <p className="mt-4 text-slate-600 max-w-2xl mx-auto">
              Focus on clinical decisions—let the platform handle visibility, workflow, and organization.
            </p>
          </motion.div>
          <div className="grid md:grid-cols-3 gap-8">
            {doctorBenefits.map(({ icon: Icon, title, desc }, i) => (
              <motion.div
                key={title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="p-8 rounded-2xl bg-gradient-to-br from-primary-50 to-teal-50 border border-primary-100 hover:shadow-card transition-all duration-300"
              >
                <div className="w-14 h-14 rounded-xl bg-white shadow-soft flex items-center justify-center mb-5">
                  <Icon className="w-7 h-7 text-primary-600" />
                </div>
                <h3 className="font-display font-bold text-xl text-slate-800">{title}</h3>
                <p className="mt-3 text-slate-600">{desc}</p>
              </motion.div>
            ))}
          </div>
          <div className="mt-16 text-center">
            <Link
              to="/doctor/register"
              className="inline-flex items-center gap-2 px-8 py-4 bg-primary-600 text-white font-semibold rounded-xl hover:bg-primary-700 transition-colors"
            >
              Get Started as Doctor
              <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Security */}
      <section id="security" className="py-24 px-6 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-10 items-center">
            <div>
              <h2 className="font-display font-bold text-3xl sm:text-4xl text-slate-900">
                Secure, role-based, and audit-friendly
              </h2>
              <p className="mt-4 text-slate-600 max-w-xl">
                Designed for real-world operations: admin and doctor roles are isolated, requests are authenticated,
                and activity can be tracked for accountability.
              </p>
              <div className="mt-8 grid sm:grid-cols-2 gap-4">
                {[
                  { t: 'Role-based access', d: 'Admins can’t access doctor routes and vice-versa.' },
                  { t: 'JWT authentication', d: 'Secure sessions with token-based auth.' },
                  { t: 'Activity tracking', d: 'Log important actions for monitoring and audits.' },
                  { t: 'Exportable reporting', d: 'CSV export for operational and analytics needs.' },
                ].map((b) => (
                  <div key={b.t} className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                    <p className="font-semibold text-slate-900">{b.t}</p>
                    <p className="mt-1 text-sm text-slate-600">{b.d}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-gradient-to-br from-slate-50 via-white to-primary-50 p-8 shadow-soft-lg">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Guiding quote
              </p>
              <h3 className="mt-2 font-display font-bold text-2xl text-slate-900">
                “Clarity beats complexity.”
              </h3>
              <p className="mt-4 text-slate-600">
                We don’t bury clinicians in data. We surface signals—risk scores, trends, and alerts—so actions are confident and fast.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-6 bg-gradient-to-r from-primary-600 to-teal-600">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="font-display font-bold text-3xl text-white">Ready to launch your monitoring workflow?</h2>
          <p className="mt-4 text-primary-100">
            Pick a portal below. Doctors can register in minutes. Admins can review and manage operations instantly.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Link
              to="/doctor/login"
              className="px-8 py-4 bg-white text-primary-600 font-semibold rounded-xl hover:shadow-lg transition-all"
            >
              Doctor Login
            </Link>
            <Link
              to="/doctor/register"
              className="px-8 py-4 bg-primary-700 text-white font-semibold rounded-xl hover:bg-primary-800 transition-all border border-white/20"
            >
              Doctor Register
            </Link>
            <Link
              to="/admin/login"
              className="px-8 py-4 bg-white/10 text-white font-semibold rounded-xl hover:bg-white/20 transition-all border border-white/30"
            >
              Admin Login
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="px-6 py-20 bg-slate-50">
        <div className="max-w-4xl mx-auto">
          <h2 className="font-display font-bold text-3xl text-slate-900 text-center">FAQ</h2>
          <div className="mt-10 space-y-4">
            {[
              {
                q: 'Do doctors get access immediately after registration?',
                a: 'Registration creates an account. In production workflows, admins can verify doctors before full access.',
              },
              {
                q: 'Is patient risk score stored and visible?',
                a: 'Yes—health records store score and risk level, and the patient profile keeps the latest score for dashboards.',
              },
              {
                q: 'Can admins export patient data?',
                a: 'Yes—patient export is available as CSV for operational reporting and audits.',
              },
            ].map((item) => (
              <div key={item.q} className="rounded-2xl bg-white border border-slate-200 p-6">
                <p className="font-semibold text-slate-900">{item.q}</p>
                <p className="mt-2 text-sm text-slate-600">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact (anchor for footer) */}
      <section id="contact" className="px-6 pb-6 bg-slate-50">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-sm text-slate-600">
            Want this customized for your hackathon pitch deck (branding, metrics, demo data)? We can tailor it quickly.
          </p>
        </div>
      </section>

      <AppFooter />
    </div>
  )
}
