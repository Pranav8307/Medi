// Helper functions for the frontend

export const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
};

export const formatDate = (date) => {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date(date));
};

export const formatDateTime = (date) => {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date));
};

export const getStatusColor = (status) => {
  const colors = {
    scheduled: 'bg-blue-100 text-blue-800',
    completed: 'bg-green-100 text-green-800',
    cancelled: 'bg-red-100 text-red-800',
    'no-show': 'bg-yellow-100 text-yellow-800',
    pending: 'bg-orange-100 text-orange-800',
    verified: 'bg-green-100 text-green-800',
    rejected: 'bg-red-100 text-red-800',
  };
  return colors[status] || 'bg-gray-100 text-gray-800';
};

export const calculateAge = (dateOfBirth) => {
  return Math.floor((new Date() - new Date(dateOfBirth)) / (365.25 * 24 * 60 * 60 * 1000));
};

export const getInitials = (name) => {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase();
};

export const truncateString = (str, length = 50) => {
  return str.length > length ? str.substring(0, length) + '...' : str;
};

export const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const generateRandomColor = () => {
  const colors = [
    '#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6',
    '#ec4899', '#14b8a6', '#f97316', '#6366f1', '#06b6d4',
  ];
  return colors[Math.floor(Math.random() * colors.length)];
};

export const sortByDate = (arr, dateKey = 'createdAt', order = 'desc') => {
  return [...arr].sort((a, b) => {
    const dateA = new Date(a[dateKey]);
    const dateB = new Date(b[dateKey]);
    return order === 'desc' ? dateB - dateA : dateA - dateB;
  });
};

export const groupByMonth = (appointments) => {
  const grouped = {};
  appointments.forEach((apt) => {
    const month = new Date(apt.appointmentDate).toLocaleString('default', {
      month: 'short',
      year: 'numeric',
    });
    if (!grouped[month]) grouped[month] = [];
    grouped[month].push(apt);
  });
  return grouped;
};
// Risk-related helpers
export const getRiskColor = (riskLevel) => {
  switch(riskLevel?.toLowerCase()) {
    case 'low':
      return 'text-green-600';
    case 'medium':
      return 'text-yellow-600';
    case 'high':
      return 'text-red-600';
    case 'critical':
      return 'text-red-800';
    default:
      return 'text-gray-600';
  }
};

export const getRiskBgColor = (riskLevel) => {
  switch(riskLevel?.toLowerCase()) {
    case 'low':
      return 'bg-green-100';
    case 'medium':
      return 'bg-yellow-100';
    case 'high':
      return 'bg-red-100';
    case 'critical':
      return 'bg-red-200';
    default:
      return 'bg-gray-100';
  }
};

export const getRiskBadgeColor = (riskLevel) => {
  switch(riskLevel?.toLowerCase()) {
    case 'low':
      return 'bg-green-500';
    case 'medium':
      return 'bg-yellow-500';
    case 'high':
      return 'bg-red-500';
    case 'critical':
      return 'bg-red-800';
    default:
      return 'bg-gray-500';
  }
};

export const getSeverityColor = (severity) => {
  switch(severity?.toLowerCase()) {
    case 'low':
      return 'text-blue-600';
    case 'medium':
      return 'text-yellow-600';
    case 'high':
      return 'text-orange-600';
    case 'critical':
      return 'text-red-800';
    default:
      return 'text-gray-600';
  }
};

export const getSeverityBgColor = (severity) => {
  switch(severity?.toLowerCase()) {
    case 'low':
      return 'bg-blue-100';
    case 'medium':
      return 'bg-yellow-100';
    case 'high':
      return 'bg-orange-100';
    case 'critical':
      return 'bg-red-100';
    default:
      return 'bg-gray-100';
  }
};

// Health metrics helpers
export const calculateBMI = (weight, height) => {
  if (!weight || !height) return 0;
  const heightInMeters = height / 100;
  return (weight / (heightInMeters * heightInMeters)).toFixed(1);
};

export const getHealthScorePercentage = (score) => {
  return Math.min(100, Math.max(0, score));
};

export const formatNumber = (num) => {
  if (!num) return '0';
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
};

export const downloadCSV = (data, filename = 'data.csv') => {
  const url = window.URL.createObjectURL(new Blob([data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.parentElement.removeChild(link);
};