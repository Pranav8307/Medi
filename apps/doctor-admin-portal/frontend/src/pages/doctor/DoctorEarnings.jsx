import React, { useEffect, useState } from 'react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { DollarSign, TrendingUp, Calendar } from 'lucide-react';
import { doctorAPI } from '../../services/api';
import { toast } from '../../utils/toast';

const EarningsCard = ({ icon: Icon, label, value, helper, color }) => (
  <div className="bg-white rounded-2xl shadow-card border border-slate-100 p-6 flex flex-col justify-between">
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
          {label}
        </p>
        <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
        {helper && (
          <p className="mt-1 text-xs text-slate-500">
            {helper}
          </p>
        )}
      </div>
      <div
        className="p-3 rounded-xl flex items-center justify-center"
        style={{ backgroundColor: `${color}15` }}
      >
        <Icon className="w-6 h-6" style={{ color }} />
      </div>
    </div>
  </div>
);

const DoctorEarningsDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState(null);
  const [monthlyBreakdown, setMonthlyBreakdown] = useState([]);

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      try {
        setLoading(true);
        setError('');
        const res = await doctorAPI.getDoctorEarnings();
        if (!isMounted) return;
        setSummary(res.data);
        setMonthlyBreakdown(res.data.breakdown || []);
      } catch (err) {
        if (!isMounted) return;
        const msg =
          err?.response?.data?.message ||
          err.message ||
          'Failed to load earnings';
        setError(msg);
        toast.error(msg);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    load();
    return () => {
      isMounted = false;
    };
  }, []);

  const earningsData = monthlyBreakdown.map((m) => ({
    month: m.month,
    earnings: m.amount,
  }));

  const totalEarnings = summary?.totalEarnings || 0;
  const thisMonth = summary?.thisMonth || 0;
  const avgPerAppointment =
    summary?.averagePerAppointment || summary?.averagePerAppointment === 0
      ? summary.averagePerAppointment
      : 0;

  if (loading && !summary) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-2 border-emerald-300 border-t-emerald-600 rounded-full animate-spin" />
          <p className="text-sm text-slate-500">Loading earnings…</p>
        </div>
      </div>
    );
  }

  if (error && !summary) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="max-w-md text-center">
          <p className="text-sm font-semibold text-red-600 mb-2">
            Unable to load earnings
          </p>
          <p className="text-xs text-slate-500 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-teal-100 p-6 sm:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Earnings Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Track your income and appointment performance.
          </p>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <EarningsCard
            icon={DollarSign}
            label="Total Earnings"
            value={`₹${totalEarnings.toLocaleString()}`}
            helper="Across all completed consultations"
            color="#10b981"
          />
          <EarningsCard
            icon={TrendingUp}
            label="This Month"
            value={`₹${thisMonth.toLocaleString()}`}
            helper="Earnings for current month"
            color="#059669"
          />
          <EarningsCard
            icon={Calendar}
            label="Average per Appointment"
            value={`₹${avgPerAppointment.toFixed(0)}`}
            helper="Completed appointments only"
            color="#34d399"
          />
        </div>

        {/* Monthly performance chart */}
        <div className="bg-white rounded-2xl shadow-card border border-slate-100 p-6">
          <h2 className="text-sm font-semibold text-slate-800 mb-4">
            Monthly Performance
          </h2>
          {earningsData.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-8">
              No earnings data available yet.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={earningsData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="month" stroke="#6b7280" />
                <YAxis stroke="#6b7280" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#fff',
                    border: '1px solid #e5e7eb',
                    fontSize: 12,
                  }}
                  formatter={(value) => [`₹${value}`, 'Earnings']}
                />
                <Legend />
                <Bar
                  dataKey="earnings"
                  fill="#10b981"
                  name="Earnings (₹)"
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
};

export default DoctorEarningsDashboard;
