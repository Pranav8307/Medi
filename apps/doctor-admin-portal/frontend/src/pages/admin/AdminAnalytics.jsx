import React, { useState } from 'react';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ScatterChart, Scatter } from 'recharts';
import { TrendingUp, Users, Clock, CheckCircle, XCircle, AlertCircle } from 'lucide-react';

const AdminAnalyticsPage = () => {
  const [specializations] = useState([
    { name: 'Cardiology', appointments: 245, revenue: 24500, doctors: 8 },
    { name: 'Neurology', appointments: 198, revenue: 19800, doctors: 6 },
    { name: 'Dermatology', appointments: 167, revenue: 16700, doctors: 5 },
    { name: 'Orthopedics', appointments: 234, revenue: 23400, doctors: 7 },
    { name: 'General Medicine', appointments: 406, revenue: 40600, doctors: 12 },
  ]);

  const [appointmentTrend] = useState([
    { date: '01 Mar', scheduled: 45, completed: 42, cancelled: 2, noshow: 1 },
    { date: '02 Mar', scheduled: 52, completed: 48, cancelled: 3, noshow: 1 },
    { date: '03 Mar', scheduled: 48, completed: 45, cancelled: 2, noshow: 1 },
    { date: '04 Mar', scheduled: 58, completed: 55, cancelled: 2, noshow: 1 },
    { date: '05 Mar', scheduled: 62, completed: 58, cancelled: 3, noshow: 1 },
  ]);

  const [doctorPerformance] = useState([
    { doctor: 'Dr. Smith', rating: 4.8, patients: 125, appointments: 245 },
    { doctor: 'Dr. Johnson', rating: 4.6, patients: 98, appointments: 198 },
    { doctor: 'Dr. Williams', rating: 4.9, patients: 142, appointments: 267 },
    { doctor: 'Dr. Brown', rating: 4.4, patients: 87, appointments: 156 },
    { doctor: 'Dr. Davis', rating: 4.7, patients: 115, appointments: 234 },
  ]);

  const [userGrowth] = useState([
    { month: 'Jan', doctors: 35, patients: 1200, revenue: 52000 },
    { month: 'Feb', doctors: 38, patients: 1450, revenue: 68000 },
    { month: 'Mar', doctors: 45, patients: 1850, revenue: 85000 },
    { month: 'Apr', doctors: 52, patients: 2340, revenue: 125000 },
  ]);

  const AnalyticsCard = ({ icon: Icon, title, value, subtitle, color }) => (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-gray-600">{title}</h3>
        <Icon size={20} style={{ color }} />
      </div>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      {subtitle && <p className="text-xs text-gray-500 mt-2">{subtitle}</p>}
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-4xl font-bold text-gray-900 mb-2">Analytics & Reports</h1>
        <p className="text-gray-600 mb-8">Detailed insights into your platform performance</p>

        {/* KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <AnalyticsCard icon={TrendingUp} title="Total Revenue (Last 30 Days)" value="$125,000" color="#f59e0b" />
          <AnalyticsCard icon={Users} title="Active Doctors" value="45" subtitle="8 pending verification" color="#3b82f6" />
          <AnalyticsCard icon={CheckCircle} title="Completion Rate" value="93.6%" subtitle="Last 30 days" color="#10b981" />
          <AnalyticsCard icon={Clock} title="Avg Response Time" value="4.2 hrs" subtitle="Per appointment" color="#8b5cf6" />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Specialization Performance */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Performance by Specialization</h2>
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={specializations}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="name" stroke="#6b7280" angle={-45} textAnchor="end" height={100} />
                <YAxis stroke="#6b7280" />
                <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb' }} />
                <Legend />
                <Bar dataKey="appointments" fill="#3b82f6" name="Appointments" />
                <Bar dataKey="doctors" fill="#10b981" name="Doctors" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Appointment Status Trend */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Appointment Status Trend</h2>
            <ResponsiveContainer width="100%" height={350}>
              <LineChart data={appointmentTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="date" stroke="#6b7280" />
                <YAxis stroke="#6b7280" />
                <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb' }} />
                <Legend />
                <Line type="monotone" dataKey="completed" stroke="#10b981" strokeWidth={2} />
                <Line type="monotone" dataKey="cancelled" stroke="#ef4444" strokeWidth={2} />
                <Line type="monotone" dataKey="noshow" stroke="#f59e0b" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Doctor Performance */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Top Performing Doctors</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Doctor Name</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Rating</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Total Patients</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Appointments</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Status</th>
                </tr>
              </thead>
              <tbody>
                {doctorPerformance.map((doc, idx) => (
                  <tr key={idx} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 text-sm font-medium text-gray-900">{doc.doctor}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center">
                        <span className="text-sm font-semibold text-gray-900 mr-2">{doc.rating}</span>
                        <div className="flex text-yellow-400">
                          {[...Array(5)].map((_, i) => (
                            <span key={i}>{i < Math.floor(doc.rating) ? '★' : '☆'}</span>
                          ))}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-600">{doc.patients}</td>
                    <td className="py-3 px-4 text-sm text-gray-600">{doc.appointments}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-1 bg-green-100 text-green-800 text-xs font-medium rounded-full">Active</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Growth Trends */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Platform Growth</h2>
          <ResponsiveContainer width="100%" height={350}>
            <LineChart data={userGrowth}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="month" stroke="#6b7280" />
              <YAxis yAxisId="left" stroke="#6b7280" />
              <YAxis yAxisId="right" orientation="right" stroke="#6b7280" />
              <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb' }} />
              <Legend />
              <Line yAxisId="left" type="monotone" dataKey="doctors" stroke="#3b82f6" strokeWidth={2} name="Doctors" />
              <Line yAxisId="left" type="monotone" dataKey="patients" stroke="#10b981" strokeWidth={2} name="Patients" />
              <Line yAxisId="right" type="monotone" dataKey="revenue" stroke="#f59e0b" strokeWidth={2} name="Revenue ($)" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default AdminAnalyticsPage;
