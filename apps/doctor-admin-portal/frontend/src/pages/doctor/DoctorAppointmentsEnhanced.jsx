import React, { useState } from 'react';
import { Calendar, Clock, User, Phone, MapPin, Check, X, AlertCircle } from 'lucide-react';

const DoctorAppointmentsManagement = () => {
  const [appointments] = useState([
    {
      id: 1,
      patientName: 'John Doe',
      patientEmail: 'john.doe@example.com',
      patientPhone: '+1-234-567-8900',
      date: '2026-03-05',
      time: '10:00 AM',
      status: 'completed',
      reason: 'Regular checkup',
      fee: 100,
      notes: 'Patient is in good health',
    },
    {
      id: 2,
      patientName: 'Jane Smith',
      patientEmail: 'jane.smith@example.com',
      patientPhone: '+1-987-654-3210',
      date: '2026-03-06',
      time: '02:00 PM',
      status: 'scheduled',
      reason: 'Follow-up consultation',
      fee: 100,
      notes: '',
    },
    {
      id: 3,
      patientName: 'Mike Johnson',
      patientEmail: 'mike.j@example.com',
      patientPhone: '+1-456-789-0123',
      date: '2026-03-07',
      time: '11:00 AM',
      status: 'scheduled',
      reason: 'New patient consultation',
      fee: 100,
      notes: '',
    },
  ]);

  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedAppointment, setSelectedAppointment] = useState(null);

  const filteredAppointments = appointments.filter((apt) => {
    return filterStatus === 'all' || apt.status === filterStatus;
  });

  const getStatusIcon = (status) => {
    if (status === 'completed') return <Check size={18} className="text-green-600" />;
    if (status === 'cancelled') return <X size={18} className="text-red-600" />;
    return <AlertCircle size={18} className="text-blue-600" />;
  };

  const AppointmentCard = ({ appointment, isSelected, onClick }) => (
    <div
      onClick={onClick}
      className={`bg-white rounded-lg shadow p-4 cursor-pointer transition ${
        isSelected ? 'border-2 border-blue-500 shadow-lg' : 'hover:shadow-lg'
      }`}
    >
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-gray-900">{appointment.patientName}</h3>
        {getStatusIcon(appointment.status)}
      </div>
      <div className="space-y-2 text-sm text-gray-600">
        <div className="flex items-center gap-2">
          <Calendar size={16} />
          <span>{appointment.date}</span>
        </div>
        <div className="flex items-center gap-2">
          <Clock size={16} />
          <span>{appointment.time}</span>
        </div>
        <div className="flex items-center gap-2">
          <FileText size={16} />
          <span>{appointment.reason}</span>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between">
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
          appointment.status === 'completed' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'
        }`}>
          {appointment.status}
        </span>
        <span className="font-semibold text-gray-900">${appointment.fee}</span>
      </div>
    </div>
  );

  const FileText = ({ size }) => <span>📋</span>;

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">My Appointments</h1>
          <p className="text-gray-600">Manage and track your patient appointments</p>
        </div>

        {/* Filter */}
        <div className="bg-white rounded-lg shadow p-4 mb-8">
          <div className="flex gap-4 flex-wrap">
            {['all', 'scheduled', 'completed', 'cancelled'].map((status) => (
              <button
                key={status}
                onClick={() => setFilterStatus(status)}
                className={`px-4 py-2 rounded-lg font-medium transition ${
                  filterStatus === status
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Appointments List */}
          <div className="lg:col-span-2">
            <div className="grid grid-cols-1 gap-4">
              {filteredAppointments.length > 0 ? (
                filteredAppointments.map((apt) => (
                  <AppointmentCard
                    key={apt.id}
                    appointment={apt}
                    isSelected={selectedAppointment?.id === apt.id}
                    onClick={() => setSelectedAppointment(apt)}
                  />
                ))
              ) : (
                <div className="bg-white rounded-lg shadow p-8 text-center">
                  <p className="text-gray-600">No appointments found</p>
                </div>
              )}
            </div>
          </div>

          {/* Appointment Details */}
          {selectedAppointment && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Appointment Details</h2>

              <div className="space-y-4 mb-6">
                <div>
                  <p className="text-xs text-gray-600 mb-1">Patient Name</p>
                  <p className="font-semibold text-gray-900">{selectedAppointment.patientName}</p>
                </div>

                <div>
                  <p className="text-xs text-gray-600 mb-1">Email</p>
                  <p className="text-sm text-gray-700">{selectedAppointment.patientEmail}</p>
                </div>

                <div>
                  <p className="text-xs text-gray-600 mb-1">Phone</p>
                  <p className="text-sm text-gray-700">{selectedAppointment.patientPhone}</p>
                </div>

                <div>
                  <p className="text-xs text-gray-600 mb-1">Date & Time</p>
                  <p className="font-semibold text-gray-900">
                    {selectedAppointment.date} at {selectedAppointment.time}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-600 mb-1">Reason for Visit</p>
                  <p className="text-sm text-gray-700">{selectedAppointment.reason}</p>
                </div>

                <div>
                  <p className="text-xs text-gray-600 mb-1">Consultation Fee</p>
                  <p className="font-semibold text-gray-900">${selectedAppointment.fee}</p>
                </div>

                <div>
                  <p className="text-xs text-gray-600 mb-1">Status</p>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    selectedAppointment.status === 'completed'
                      ? 'bg-green-100 text-green-800'
                      : 'bg-blue-100 text-blue-800'
                  }`}>
                    {selectedAppointment.status}
                  </span>
                </div>

                {selectedAppointment.notes && (
                  <div>
                    <p className="text-xs text-gray-600 mb-1">Notes</p>
                    <p className="text-sm text-gray-700">{selectedAppointment.notes}</p>
                  </div>
                )}
              </div>

              {selectedAppointment.status === 'scheduled' && (
                <div className="border-t border-gray-200 pt-4 space-y-2">
                  <button className="w-full bg-green-600 hover:bg-green-700 text-white py-2 rounded-lg font-medium transition">
                    Mark as Completed
                  </button>
                  <button className="w-full bg-red-600 hover:bg-red-700 text-white py-2 rounded-lg font-medium transition">
                    Cancel Appointment
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DoctorAppointmentsManagement;
