import React, { useState } from 'react';
import { Search, Filter, MoreVertical, CheckCircle, XCircle, Clock } from 'lucide-react';

const AdminDoctorsManagement = () => {
  const [doctors] = useState([
    {
      id: 1,
      name: 'Dr. John Smith',
      email: 'john@medbook.com',
      specialization: 'Cardiology',
      status: 'verified',
      patients: 125,
      appointments: 245,
      rating: 4.8,
      joinDate: '2025-06-15',
      experience: 15,
    },
    {
      id: 2,
      name: 'Dr. Sarah Johnson',
      email: 'sarah@medbook.com',
      specialization: 'Neurology',
      status: 'verified',
      patients: 98,
      appointments: 198,
      rating: 4.6,
      joinDate: '2025-08-20',
      experience: 12,
    },
    {
      id: 3,
      name: 'Dr. Mike Davis',
      email: 'mike@medbook.com',
      specialization: 'Dermatology',
      status: 'pending',
      patients: 0,
      appointments: 0,
      rating: 0,
      joinDate: '2026-02-10',
      experience: 8,
    },
  ]);

  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  const filteredDoctors = doctors.filter((doctor) => {
    const matchesSearch = doctor.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterStatus === 'all' || doctor.status === filterStatus;
    return matchesSearch && matchesFilter;
  });

  const getStatusIcon = (status) => {
    if (status === 'verified') return <CheckCircle size={18} className="text-green-600" />;
    if (status === 'rejected') return <XCircle size={18} className="text-red-600" />;
    return <Clock size={18} className="text-orange-600" />;
  };

  const DoctorCard = ({ doctor }) => (
    <div className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow p-6 mb-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center font-bold text-blue-600">
            {doctor.name.split(' ').map((n) => n[0]).join('')}
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">{doctor.name}</h3>
            <p className="text-sm text-gray-600">{doctor.specialization}</p>
          </div>
        </div>
        <button className="p-2 hover:bg-gray-100 rounded-full">
          <MoreVertical size={20} className="text-gray-400" />
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-4">
        <div>
          <p className="text-xs text-gray-600 mb-1">Email</p>
          <p className="text-sm font-medium text-gray-900">{doctor.email}</p>
        </div>
        <div>
          <p className="text-xs text-gray-600 mb-1">Patients</p>
          <p className="text-sm font-medium text-gray-900">{doctor.patients}</p>
        </div>
        <div>
          <p className="text-xs text-gray-600 mb-1">Appointments</p>
          <p className="text-sm font-medium text-gray-900">{doctor.appointments}</p>
        </div>
        <div>
          <p className="text-xs text-gray-600 mb-1">Rating</p>
          <p className="text-sm font-medium text-gray-900">{doctor.rating || 'N/A'}</p>
        </div>
        <div>
          <p className="text-xs text-gray-600 mb-1">Status</p>
          <div className="flex items-center gap-1">
            {getStatusIcon(doctor.status)}
            <span className="text-xs font-medium capitalize text-gray-900">{doctor.status}</span>
          </div>
        </div>
      </div>

      {doctor.status === 'pending' && (
        <div className="flex gap-2 pt-4 border-t border-gray-200">
          <button className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 rounded-lg font-medium transition">
            Verify
          </button>
          <button className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 rounded-lg font-medium transition">
            Reject
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Doctor Management</h1>
          <p className="text-gray-600">Manage and verify doctors on your platform</p>
        </div>

        {/* Search and Filter */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          <div className="relative">
            <Search size={20} className="absolute left-3 top-3 text-gray-400" />
            <input
              type="text"
              placeholder="Search by name or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white rounded-lg shadow pl-10 pr-4 py-2 border border-gray-200 focus:outline-none focus:border-blue-500"
            />
          </div>
          <div className="flex gap-2">
            <Filter size={20} className="text-gray-400 mt-2 ml-3" />
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="flex-1 bg-white rounded-lg shadow px-4 py-2 border border-gray-200 focus:outline-none focus:border-blue-500"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="verified">Verified</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-lg shadow p-4">
            <p className="text-sm text-gray-600">Total Doctors</p>
            <p className="text-2xl font-bold text-gray-900 mt-2">{doctors.length}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <p className="text-sm text-gray-600">Verified</p>
            <p className="text-2xl font-bold text-green-600 mt-2">
              {doctors.filter((d) => d.status === 'verified').length}
            </p>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <p className="text-sm text-gray-600">Pending</p>
            <p className="text-2xl font-bold text-orange-600 mt-2">
              {doctors.filter((d) => d.status === 'pending').length}
            </p>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <p className="text-sm text-gray-600">Rejected</p>
            <p className="text-2xl font-bold text-red-600 mt-2">
              {doctors.filter((d) => d.status === 'rejected').length}
            </p>
          </div>
        </div>

        {/* Doctors List */}
        <div>
          {filteredDoctors.length > 0 ? (
            filteredDoctors.map((doctor) => <DoctorCard key={doctor.id} doctor={doctor} />)
          ) : (
            <div className="bg-white rounded-lg shadow p-8 text-center">
              <p className="text-gray-600">No doctors found matching your criteria</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDoctorsManagement;
