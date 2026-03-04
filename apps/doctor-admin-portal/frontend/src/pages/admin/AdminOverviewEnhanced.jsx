import React, { useState, useEffect } from 'react';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Users, DoctorStethoscope, Calendar, TrendingUp, Activity, AlertCircle } from 'lucide-react';

const AdminOverviewPage = () => {
  const [stats, setStats] = useState({
    totalDoctors: 45,
    verifiedDoctors: 38,
    pendingDoctors: 7,
    totalAppointments: 1250,
    completedAppointments: 1050,
    totalUsers: 2340,
    totalRevenue: 125000,
  });

  const [appointmentData] = useState([
    { month: 'Jan', appointments: 95, completed: 85 },
    { month: 'Feb', appointments: 110, completed: 98 },
    { month: 'Mar', appointments: 130, completed: 115 },
    { month: 'Apr', appointments: 145, completed: 130 },
    { month: 'May', appointments: 160, completed: 148 },
    { month: 'Jun', appointments: 175, completed: 162 },
  ]);

  const [appointmentStatus] = useState([
    { name: 'Completed', value: 1050, color: '#10b981' },
    { name: 'Scheduled', value: 150, color: '#3b82f6' },
    { name: 'Cancelled', value: 40, color: '#ef4444' },
    { name: 'No-show', value: 10, color: '#f59e0b' },
  ]);

  const [revenueData] = useState([
    { date: '2026-01-01', revenue: 4200, transactions: 42 },
    { date: '2026-01-05', revenue: 5100, transactions: 51 },
    { date: '2026-01-10', revenue: 6200, transactions: 62 },
    { date: '2026-01-15', revenue: 7100, transactions: 71 },
    { date: '2026-01-20', revenue: 8300, transactions: 83 },
    { date: '2026-01-25', revenue: 9100, transactions: 91 },
  ]);

  const StatCard = ({ icon: Icon, label, value, trend, color }) => (
    <div className="bg-white rounded-lg shadow p-6 border-l-4" style={{ borderColor: color }}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-gray-600 text-sm font-medium">{label}</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">{value}</p>
          {trend && <p className={`text-sm mt-2 ${trend > 0 ? 'text-green-600' : 'text-red-600'}`}>
            {trend > 0 ? '↑' : '↓'} {Math.abs(trend)}% from last month
          </p>}
        </div>
        <div className="p-3 rounded-full" style={{ backgroundColor: `${color}20` }}>
          <Icon size={24} style={{ color }} />
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-600 mt-2">Welcome back! Here's your platform overview.</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard 
            icon={Users} 
            label="Total Users" 
            value={stats.totalUsers}
            trend={12}
            color="#3b82f6"
          />
          <StatCard 
            icon={DoctorStethoscope} 
            label="Total Doctors" 
            value={stats.totalDoctors}
            trend={8}
            color="#8b5cf6"
          />
          <StatCard 
            icon={Calendar} 
            label="Total Appointments" 
            value={stats.totalAppointments}
            trend={15}
            color="#10b981"
          />
          <StatCard 
            icon={TrendingUp} 
            label="Total Revenue" 
            value={`$${stats.totalRevenue | 0}`}
            trend={20}
            color="#f59e0b"
          />
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Line Chart - Appointments Trend */}
          <div className="lg:col-span-2 bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Appointment Trends</h2>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={appointmentData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="month" stroke="#6b7280" />
                <YAxis stroke="#6b7280" />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb' }}
                  cursor={{ fill: 'rgba(59, 130, 246, 0.1)' }}
                />
                <Legend />
                <Line type="monotone" dataKey="appointments" stroke="#3b82f6" strokeWidth={2} name="Total" />
                <Line type="monotone" dataKey="completed" stroke="#10b981" strokeWidth={2} name="Completed" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Pie Chart - Appointment Status */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Status Distribution</h2>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={appointmentStatus}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {appointmentStatus.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => value} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Revenue Chart */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Revenue Trend</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={revenueData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="date" stroke="#6b7280" />
              <YAxis stroke="#6b7280" />
              <Tooltip 
                contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb' }}
                formatter={(value) => `$${value}`}
              />
              <Legend />
              <Bar dataKey="revenue" fill="#f59e0b" name="Revenue" />
              <Bar dataKey="transactions" fill="#3b82f6" name="Transactions" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Verification Rate</h3>
              <Activity size={20} className="text-green-600" />
            </div>
            <p className="text-3xl font-bold text-gray-900">
              {((stats.verifiedDoctors / stats.totalDoctors) * 100).toFixed(1)}%
            </p>
            <p className="text-sm text-gray-600 mt-2">{stats.verifiedDoctors} of {stats.totalDoctors} doctors verified</p>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Completion Rate</h3>
              <TrendingUp size={20} className="text-blue-600" />
            </div>
            <p className="text-3xl font-bold text-gray-900">
              {((stats.completedAppointments / stats.totalAppointments) * 100).toFixed(1)}%
            </p>
            <p className="text-sm text-gray-600 mt-2">{stats.completedAppointments} completed appointments</p>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Avg. Revenue/Apt</h3>
              <AlertCircle size={20} className="text-orange-600" />
            </div>
            <p className="text-3xl font-bold text-gray-900">
              ${(stats.totalRevenue / stats.totalAppointments).toFixed(0)}
            </p>
            <p className="text-sm text-gray-600 mt-2">Per appointment average</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminOverviewPage;
