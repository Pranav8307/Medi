import React, { useState } from 'react';
import { LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { DollarSign, Users, Calendar, Star, TrendingUp, Clock } from 'lucide-react';

const DoctorOverviewEnhanced = () => {
  const [dashboardData] = useState({
    totalPatients: 245,
    totalAppointments: 512,
    completedAppointments: 478,
    upcomingAppointments: 34,
    averageRating: 4.8,
    totalEarnings: 48500,
  });

  const [earningsData] = useState([
    { month: 'Jan', earnings: 3200, appointments: 32 },
    { month: 'Feb', earnings: 3800, appointments: 38 },
    { month: 'Mar', earnings: 4200, appointments: 42 },
    { month: 'Apr', earnings: 4900, appointments: 49 },
    { month: 'May', earnings: 5100, appointments: 51 },
    { month: 'Jun', earnings: 5500, appointments: 55 },
  ]);

  const [appointmentData] = useState([
    { day: 'Mon', appointments: 12, completed: 11, cancelled: 1 },
    { day: 'Tue', appointments: 14, completed: 13, cancelled: 1 },
    { day: 'Wed', appointments: 10, completed: 9, cancelled: 1 },
    { day: 'Thu', appointments: 15, completed: 14, cancelled: 1 },
    { day: 'Fri', appointments: 13, completed: 12, cancelled: 1 },
    { day: 'Sat', appointments: 8, completed: 8, cancelled: 0 },
  ]);

  const [recentAppointments] = useState([
    { id: 1, patientName: 'John Doe', date: '2026-03-05', time: '10:00 AM', status: 'Completed', fee: 100 },
    { id: 2, patientName: 'Jane Smith', date: '2026-03-06', time: '02:00 PM', status: 'Scheduled', fee: 100 },
    { id: 3, patientName: 'Mike Johnson', date: '2026-03-07', time: '11:00 AM', status: 'Scheduled', fee: 100 },
  ]);

  const StatCard = ({ icon: Icon, label, value, subtext, bgColor }) => (
    <div className="bg-white rounded-lg shadow p-6 border-t-4" style={{ borderColor: bgColor }}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-gray-600 text-sm font-medium">{label}</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">{value}</p>
          {subtext && <p className="text-xs text-gray-500 mt-2">{subtext}</p>}
        </div>
        <div className="p-3 rounded-full" style={{ backgroundColor: `${bgColor}20` }}>
          <Icon size={28} style={{ color: bgColor }} />
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900">Doctor Dashboard</h1>
          <p className="text-gray-600 mt-2">Manage your appointments, patients, and earnings</p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <StatCard 
            icon={Users}
            label="Total Patients"
            value={dashboardData.totalPatients}
            subtext="Active patients"
            bgColor="#3b82f6"
          />
          <StatCard 
            icon={Calendar}
            label="Total Appointments"
            value={dashboardData.totalAppointments}
            subtext={`${dashboardData.completedAppointments} completed`}
            bgColor="#10b981"
          />
          <StatCard 
            icon={DollarSign}
            label="Total Earnings"
            value={`$${dashboardData.totalEarnings}`}
            subtext="This period"
            bgColor="#f59e0b"
          />
          <StatCard 
            icon={Clock}
            label="Upcoming"
            value={dashboardData.upcomingAppointments}
            subtext="Next 7 days"
            bgColor="#8b5cf6"
          />
          <StatCard 
            icon={Star}
            label="Average Rating"
            value={dashboardData.averageRating}
            subtext="Based on reviews"
            bgColor="#ec4899"
          />
          <StatCard 
            icon={TrendingUp}
            label="Completion Rate"
            value={`${((dashboardData.completedAppointments / dashboardData.totalAppointments) * 100).toFixed(1)}%`}
            subtext="Last 30 days"
            bgColor="#14b8a6"
          />
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Earnings Chart */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Monthly Earnings</h2>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={earningsData}>
                <defs>
                  <linearGradient id="colorEarnings" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="month" stroke="#6b7280" />
                <YAxis stroke="#6b7280" />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb' }}
                  formatter={(value) => `$${value}`}
                />
                <Area type="monotone" dataKey="earnings" stroke="#f59e0b" fillOpacity={1} fill="url(#colorEarnings)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Weekly Appointments */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Weekly Appointments</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={appointmentData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="day" stroke="#6b7280" />
                <YAxis stroke="#6b7280" />
                <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb' }} />
                <Legend />
                <Bar dataKey="completed" fill="#10b981" name="Completed" />
                <Bar dataKey="cancelled" fill="#ef4444" name="Cancelled" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Six Month Earnings Trend */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-4">6-Month Performance</h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={earningsData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="month" stroke="#6b7280" />
              <YAxis stroke="#6b7280" />
              <Tooltip 
                contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb' }}
              />
              <Legend />
              <Line type="monotone" dataKey="earnings" stroke="#f59e0b" strokeWidth={2} name="Earnings ($)" />
              <Line type="monotone" dataKey="appointments" stroke="#3b82f6" strokeWidth={2} name="Appointments" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Recent Appointments */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900">Recent Appointments</h2>
            <a href="#" className="text-blue-600 text-sm font-semibold hover:text-blue-700">View All</a>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Patient</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Date & Time</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Status</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Fee</th>
                </tr>
              </thead>
              <tbody>
                {recentAppointments.map((apt) => (
                  <tr key={apt.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 text-sm text-gray-900">{apt.patientName}</td>
                    <td className="py-3 px-4 text-sm text-gray-600">{apt.date} {apt.time}</td>
                    <td className="py-3 px-4 text-sm">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        apt.status === 'Completed' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'
                      }`}>
                        {apt.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm font-semibold text-gray-900">${apt.fee}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DoctorOverviewEnhanced;
