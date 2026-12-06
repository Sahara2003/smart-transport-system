// client/src/pages/admin/PassengerManagement.js
import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  User,
  Mail,
  Phone,
  Calendar,
  MoreVertical,
  Plus,
  Edit,
  Trash2,
  Eye,
  Filter,
  Download,
  RefreshCw,
  X,
  Check,
  AlertCircle,
  Clock,
  MapPin,
  Star,
  Award,
  TrendingUp,
  TrendingDown,
  UserPlus,
  UserCheck,
  UserX,
  ChevronDown,
  ChevronUp,
  Settings,
  BarChart3,
  Activity,
  MessageSquare,
  CreditCard,
  Bus
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const PassengerManagement = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [passengers, setPassengers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedPassenger, setSelectedPassenger] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [sortField, setSortField] = useState('name');
  const [sortDirection, setSortDirection] = useState('asc');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'
  const [editingPassenger, setEditingPassenger] = useState(null);

  // Mock data - In production, this would come from your API
  useEffect(() => {
    // Simulate API call
    const fetchPassengers = () => {
      const mockData = [
        {
          id: 1,
          name: 'John Doe',
          email: 'john.doe@example.com',
          phone: '+1 234-567-8901',
          joinDate: '2024-01-15',
          trips: 12,
          status: 'Active',
          rating: 4.5,
          totalSpent: 45.50,
          favoriteRoute: 'Route A',
          lastTrip: '2024-01-14',
          feedbacks: 3,
          avatar: null
        },
        {
          id: 2,
          name: 'Jane Smith',
          email: 'jane.smith@example.com',
          phone: '+1 234-567-8902',
          joinDate: '2024-02-01',
          trips: 8,
          status: 'Active',
          rating: 4.8,
          totalSpent: 32.00,
          favoriteRoute: 'Route B',
          lastTrip: '2024-01-13',
          feedbacks: 2,
          avatar: null
        },
        {
          id: 3,
          name: 'Mike Johnson',
          email: 'mike.johnson@example.com',
          phone: '+1 234-567-8903',
          joinDate: '2024-01-20',
          trips: 5,
          status: 'Inactive',
          rating: 3.2,
          totalSpent: 18.50,
          favoriteRoute: 'Route C',
          lastTrip: '2024-01-10',
          feedbacks: 1,
          avatar: null
        },
        {
          id: 4,
          name: 'Sarah Williams',
          email: 'sarah.williams@example.com',
          phone: '+1 234-567-8904',
          joinDate: '2024-02-10',
          trips: 15,
          status: 'Active',
          rating: 4.9,
          totalSpent: 56.00,
          favoriteRoute: 'Route A',
          lastTrip: '2024-01-15',
          feedbacks: 4,
          avatar: null
        },
        {
          id: 5,
          name: 'David Brown',
          email: 'david.brown@example.com',
          phone: '+1 234-567-8905',
          joinDate: '2024-01-05',
          trips: 20,
          status: 'Active',
          rating: 4.2,
          totalSpent: 78.50,
          favoriteRoute: 'Route D',
          lastTrip: '2024-01-14',
          feedbacks: 5,
          avatar: null
        },
        {
          id: 6,
          name: 'Emma Wilson',
          email: 'emma.wilson@example.com',
          phone: '+1 234-567-8906',
          joinDate: '2024-01-25',
          trips: 3,
          status: 'Inactive',
          rating: 3.8,
          totalSpent: 10.50,
          favoriteRoute: 'Route B',
          lastTrip: '2024-01-08',
          feedbacks: 0,
          avatar: null
        },
        {
          id: 7,
          name: 'Robert Taylor',
          email: 'robert.taylor@example.com',
          phone: '+1 234-567-8907',
          joinDate: '2024-02-05',
          trips: 10,
          status: 'Active',
          rating: 4.6,
          totalSpent: 38.00,
          favoriteRoute: 'Route C',
          lastTrip: '2024-01-13',
          feedbacks: 2,
          avatar: null
        },
        {
          id: 8,
          name: 'Lisa Anderson',
          email: 'lisa.anderson@example.com',
          phone: '+1 234-567-8908',
          joinDate: '2024-01-12',
          trips: 7,
          status: 'Suspended',
          rating: 2.5,
          totalSpent: 25.50,
          favoriteRoute: 'Route A',
          lastTrip: '2024-01-09',
          feedbacks: 1,
          avatar: null
        }
      ];
      setPassengers(mockData);
      setLoading(false);
    };

    setTimeout(fetchPassengers, 500);
  }, []);

  // Filter and sort passengers
  const filteredPassengers = passengers
    .filter(passenger => {
      const matchesSearch = 
        passenger.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        passenger.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        passenger.phone.includes(searchTerm);
      const matchesFilter = filterStatus === 'all' || passenger.status === filterStatus;
      return matchesSearch && matchesFilter;
    })
    .sort((a, b) => {
      const aVal = a[sortField]?.toString().toLowerCase() || '';
      const bVal = b[sortField]?.toString().toLowerCase() || '';
      if (sortDirection === 'asc') {
        return aVal.localeCompare(bVal);
      } else {
        return bVal.localeCompare(aVal);
      }
    });

  // Pagination
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredPassengers.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredPassengers.length / itemsPerPage);

  // Stats
  const stats = {
    total: passengers.length,
    active: passengers.filter(p => p.status === 'Active').length,
    inactive: passengers.filter(p => p.status === 'Inactive').length,
    suspended: passengers.filter(p => p.status === 'Suspended').length,
    avgRating: (passengers.reduce((acc, p) => acc + p.rating, 0) / passengers.length).toFixed(1),
    totalTrips: passengers.reduce((acc, p) => acc + p.trips, 0),
    totalSpent: passengers.reduce((acc, p) => acc + p.totalSpent, 0)
  };

  // Handlers
  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const handleViewDetails = (passenger) => {
    setSelectedPassenger(passenger);
    setShowDetailsModal(true);
  };

  const handleEdit = (passenger) => {
    setEditingPassenger({ ...passenger });
    setShowEditModal(true);
  };

  const handleDelete = (passenger) => {
    setSelectedPassenger(passenger);
    setShowDeleteModal(true);
  };

  const confirmDelete = () => {
    setPassengers(passengers.filter(p => p.id !== selectedPassenger.id));
    setShowDeleteModal(false);
    setSelectedPassenger(null);
  };

  const handleSaveEdit = () => {
    setPassengers(passengers.map(p => 
      p.id === editingPassenger.id ? editingPassenger : p
    ));
    setShowEditModal(false);
    setEditingPassenger(null);
  };

  const handleAddPassenger = () => {
    const newPassenger = {
      id: passengers.length + 1,
      name: 'New Passenger',
      email: 'new@example.com',
      phone: '+1 234-567-8999',
      joinDate: new Date().toISOString().split('T')[0],
      trips: 0,
      status: 'Active',
      rating: 0,
      totalSpent: 0,
      favoriteRoute: 'N/A',
      lastTrip: 'N/A',
      feedbacks: 0,
      avatar: null
    };
    setPassengers([newPassenger, ...passengers]);
  };

  const getStatusBadge = (status) => {
    const badges = {
      'Active': 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
      'Inactive': 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
      'Suspended': 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
    };
    return badges[status] || 'bg-gray-100 text-gray-800';
  };

  const getStatusIcon = (status) => {
    const icons = {
      'Active': <UserCheck className="w-4 h-4" />,
      'Inactive': <UserX className="w-4 h-4" />,
      'Suspended': <AlertCircle className="w-4 h-4" />
    };
    return icons[status] || <User className="w-4 h-4" />;
  };

  const getInitials = (name) => {
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const getRandomColor = (name) => {
    const colors = [
      'from-blue-500 to-blue-600',
      'from-purple-500 to-purple-600',
      'from-green-500 to-green-600',
      'from-red-500 to-red-600',
      'from-yellow-500 to-yellow-600',
      'from-indigo-500 to-indigo-600',
      'from-pink-500 to-pink-600',
      'from-teal-500 to-teal-600'
    ];
    const index = name.length % colors.length;
    return colors[index];
  };

  const renderStars = (rating) => {
    return Array(5).fill(0).map((_, i) => (
      <Star
        key={i}
        className={`w-3 h-3 ${i < Math.floor(rating) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300 dark:text-gray-600'}`}
      />
    ));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Passenger Management</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Manage and monitor all passengers</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleAddPassenger}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <UserPlus className="w-4 h-4" />
            Add Passenger
          </button>
          <button
            onClick={() => {/* Export functionality */}}
            className="flex items-center gap-2 px-4 py-2 border border-gray-200 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            <Download className="w-4 h-4" />
            Export
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">Total</p>
          <p className="text-2xl font-bold text-gray-800 dark:text-white">{stats.total}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">Active</p>
          <p className="text-2xl font-bold text-green-600 dark:text-green-400">{stats.active}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">Inactive</p>
          <p className="text-2xl font-bold text-gray-600 dark:text-gray-400">{stats.inactive}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">Avg Rating</p>
          <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">{stats.avgRating}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">Total Trips</p>
          <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{stats.totalTrips}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">Total Spent</p>
          <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">${stats.totalSpent.toFixed(0)}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">Suspended</p>
          <p className="text-2xl font-bold text-red-600 dark:text-red-400">{stats.suspended}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name, email, or phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
          />
        </div>
        <div className="flex gap-2">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-4 py-2 border border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
          >
            <option value="all">All Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
            <option value="Suspended">Suspended</option>
          </select>
          <button
            onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
            className="px-4 py-2 border border-gray-200 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            {viewMode === 'grid' ? 'List' : 'Grid'}
          </button>
        </div>
      </div>

      {/* Loading State */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="mt-4 text-gray-500 dark:text-gray-400">Loading passengers...</p>
          </div>
        </div>
      ) : (
        <>
          {/* Grid View */}
          {viewMode === 'grid' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {currentItems.map((passenger) => (
                <div
                  key={passenger.id}
                  className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-md transition-shadow"
                >
                  <div className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`w-12 h-12 rounded-full bg-gradient-to-r ${getRandomColor(passenger.name)} flex items-center justify-center text-white font-semibold text-lg flex-shrink-0`}>
                          {getInitials(passenger.name)}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-semibold text-gray-800 dark:text-white truncate">
                            {passenger.name}
                          </h3>
                          <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                            <Mail className="w-3 h-3 flex-shrink-0" />
                            <span className="truncate">{passenger.email}</span>
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => handleViewDetails(passenger)}
                        className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
                      >
                        <MoreVertical className="w-4 h-4 text-gray-500" />
                      </button>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
                      <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                        <Phone className="w-4 h-4 text-gray-400 flex-shrink-0" />
                        <span className="truncate">{passenger.phone}</span>
                      </div>
                      <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                        <Calendar className="w-4 h-4 text-gray-400 flex-shrink-0" />
                        <span>{passenger.joinDate}</span>
                      </div>
                      <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                        <Bus className="w-4 h-4 text-gray-400 flex-shrink-0" />
                        <span className="truncate">{passenger.favoriteRoute}</span>
                      </div>
                      <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                        <Clock className="w-4 h-4 text-gray-400 flex-shrink-0" />
                        <span>{passenger.trips} trips</span>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between pt-3 border-t border-gray-100 dark:border-gray-700">
                      <div className="flex items-center gap-1">
                        {renderStars(passenger.rating)}
                        <span className="text-sm text-gray-500 dark:text-gray-400 ml-1">
                          ({passenger.rating})
                        </span>
                      </div>
                      <span className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${getStatusBadge(passenger.status)}`}>
                        {getStatusIcon(passenger.status)}
                        {passenger.status}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center gap-2">
                      <button
                        onClick={() => handleViewDetails(passenger)}
                        className="flex-1 flex items-center justify-center gap-1 px-3 py-1.5 text-sm bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors"
                      >
                        <Eye className="w-3 h-3" />
                        View
                      </button>
                      <button
                        onClick={() => handleEdit(passenger)}
                        className="flex-1 flex items-center justify-center gap-1 px-3 py-1.5 text-sm bg-gray-50 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
                      >
                        <Edit className="w-3 h-3" />
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(passenger)}
                        className="px-3 py-1.5 text-sm bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* List View */}
          {viewMode === 'list' && (
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 dark:bg-gray-700 border-b border-gray-200 dark:border-gray-600">
                    <tr>
                      <th 
                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase cursor-pointer hover:text-gray-700"
                        onClick={() => handleSort('name')}
                      >
                        <div className="flex items-center gap-1">
                          Passenger
                          {sortField === 'name' && (
                            sortDirection === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />
                          )}
                        </div>
                      </th>
                      <th 
                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase cursor-pointer hover:text-gray-700"
                        onClick={() => handleSort('email')}
                      >
                        <div className="flex items-center gap-1">
                          Contact
                          {sortField === 'email' && (
                            sortDirection === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />
                          )}
                        </div>
                      </th>
                      <th 
                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase cursor-pointer hover:text-gray-700"
                        onClick={() => handleSort('trips')}
                      >
                        <div className="flex items-center gap-1">
                          Trips
                          {sortField === 'trips' && (
                            sortDirection === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />
                          )}
                        </div>
                      </th>
                      <th 
                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase cursor-pointer hover:text-gray-700"
                        onClick={() => handleSort('rating')}
                      >
                        <div className="flex items-center gap-1">
                          Rating
                          {sortField === 'rating' && (
                            sortDirection === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />
                          )}
                        </div>
                      </th>
                      <th 
                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase cursor-pointer hover:text-gray-700"
                        onClick={() => handleSort('status')}
                      >
                        <div className="flex items-center gap-1">
                          Status
                          {sortField === 'status' && (
                            sortDirection === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />
                          )}
                        </div>
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-600">
                    {currentItems.map((passenger) => (
                      <tr key={passenger.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-full bg-gradient-to-r ${getRandomColor(passenger.name)} flex items-center justify-center text-white font-semibold text-sm flex-shrink-0`}>
                              {getInitials(passenger.name)}
                            </div>
                            <div>
                              <p className="font-medium text-gray-800 dark:text-white">{passenger.name}</p>
                              <p className="text-xs text-gray-500 dark:text-gray-400">{passenger.joinDate}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                              <Mail className="w-3 h-3 text-gray-400" />
                              <span>{passenger.email}</span>
                            </div>
                            <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                              <Phone className="w-3 h-3 text-gray-400" />
                              <span>{passenger.phone}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-300">
                          <div className="space-y-1">
                            <div>{passenger.trips} trips</div>
                            <div className="text-xs text-gray-400">${passenger.totalSpent.toFixed(2)} spent</div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div className="flex">{renderStars(passenger.rating)}</div>
                            <span className="text-sm text-gray-500 dark:text-gray-400">
                              ({passenger.rating})
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${getStatusBadge(passenger.status)}`}>
                            {getStatusIcon(passenger.status)}
                            {passenger.status}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleViewDetails(passenger)}
                              className="p-1 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded transition-colors"
                              title="View Details"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleEdit(passenger)}
                              className="p-1 text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
                              title="Edit"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(passenger)}
                              className="p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Showing {indexOfFirstItem + 1} to {Math.min(indexOfLastItem, filteredPassengers.length)} of {filteredPassengers.length} passengers
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className="px-3 py-1 border border-gray-200 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Previous
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`px-3 py-1 rounded-lg transition-colors ${
                      currentPage === page
                        ? 'bg-blue-600 text-white'
                        : 'border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700'
                    }`}
                  >
                    {page}
                  </button>
                ))}
                <button
                  onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                  className="px-3 py-1 border border-gray-200 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* View Details Modal */}
      {showDetailsModal && selectedPassenger && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white dark:bg-gray-800 p-6 border-b border-gray-200 dark:border-gray-700 flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-14 h-14 rounded-full bg-gradient-to-r ${getRandomColor(selectedPassenger.name)} flex items-center justify-center text-white font-semibold text-xl`}>
                  {getInitials(selectedPassenger.name)}
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-800 dark:text-white">{selectedPassenger.name}</h2>
                  <div className="flex items-center gap-2">
                    <span className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${getStatusBadge(selectedPassenger.status)}`}>
                      {getStatusIcon(selectedPassenger.status)}
                      {selectedPassenger.status}
                    </span>
                    <span className="text-sm text-gray-500 dark:text-gray-400">•</span>
                    <span className="text-sm text-gray-500 dark:text-gray-400">ID: #{selectedPassenger.id}</span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setShowDetailsModal(false)}
                className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Contact Info */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                  <p className="text-xs text-gray-500 dark:text-gray-400">Email</p>
                  <p className="text-sm font-medium text-gray-800 dark:text-white">{selectedPassenger.email}</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                  <p className="text-xs text-gray-500 dark:text-gray-400">Phone</p>
                  <p className="text-sm font-medium text-gray-800 dark:text-white">{selectedPassenger.phone}</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                  <p className="text-xs text-gray-500 dark:text-gray-400">Joined</p>
                  <p className="text-sm font-medium text-gray-800 dark:text-white">{selectedPassenger.joinDate}</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                  <p className="text-xs text-gray-500 dark:text-gray-400">Favorite Route</p>
                  <p className="text-sm font-medium text-gray-800 dark:text-white">{selectedPassenger.favoriteRoute}</p>
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                  <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{selectedPassenger.trips}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Total Trips</p>
                </div>
                <div className="text-center p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                  <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">{selectedPassenger.rating}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Rating</p>
                </div>
                <div className="text-center p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                  <p className="text-2xl font-bold text-green-600 dark:text-green-400">${selectedPassenger.totalSpent.toFixed(2)}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Total Spent</p>
                </div>
              </div>

              {/* Recent Activity */}
              <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                <h4 className="font-semibold text-gray-800 dark:text-white mb-3">Recent Activity</h4>
                <div className="space-y-2">
                  <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                        <Bus className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-800 dark:text-white">Last Trip</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{selectedPassenger.lastTrip}</p>
                      </div>
                    </div>
                    <span className="text-xs text-gray-500 dark:text-gray-400">Route {selectedPassenger.favoriteRoute}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-yellow-100 dark:bg-yellow-900/30 rounded-full flex items-center justify-center">
                        <MessageSquare className="w-4 h-4 text-yellow-600 dark:text-yellow-400" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-800 dark:text-white">Feedbacks</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{selectedPassenger.feedbacks} reviews</p>
                      </div>
                    </div>
                    <div className="flex">{renderStars(selectedPassenger.rating)}</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="sticky bottom-0 bg-white dark:bg-gray-800 p-6 border-t border-gray-200 dark:border-gray-700 flex gap-3">
              <button
                onClick={() => {
                  setShowDetailsModal(false);
                  handleEdit(selectedPassenger);
                }}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Edit className="w-4 h-4" />
                Edit Passenger
              </button>
              <button
                onClick={() => setShowDetailsModal(false)}
                className="flex-1 px-4 py-2 border border-gray-200 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && editingPassenger && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-md">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex items-start justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-800 dark:text-white">Edit Passenger</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">Update passenger information</p>
              </div>
              <button
                onClick={() => setShowEditModal(false)}
                className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Full Name</label>
                <input
                  type="text"
                  value={editingPassenger.name}
                  onChange={(e) => setEditingPassenger({ ...editingPassenger, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email</label>
                <input
                  type="email"
                  value={editingPassenger.email}
                  onChange={(e) => setEditingPassenger({ ...editingPassenger, email: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Phone</label>
                <input
                  type="text"
                  value={editingPassenger.phone}
                  onChange={(e) => setEditingPassenger({ ...editingPassenger, phone: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Status</label>
                <select
                  value={editingPassenger.status}
                  onChange={(e) => setEditingPassenger({ ...editingPassenger, status: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                  <option value="Suspended">Suspended</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Favorite Route</label>
                <input
                  type="text"
                  value={editingPassenger.favoriteRoute}
                  onChange={(e) => setEditingPassenger({ ...editingPassenger, favoriteRoute: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>
            </div>

            <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex gap-3">
              <button
                onClick={() => setShowEditModal(false)}
                className="flex-1 px-4 py-2 border border-gray-200 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveEdit}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {showDeleteModal && selectedPassenger && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-md">
            <div className="p-6 text-center">
              <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertCircle className="w-8 h-8 text-red-600 dark:text-red-400" />
              </div>
              <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-2">Delete Passenger</h2>
              <p className="text-gray-500 dark:text-gray-400">
                Are you sure you want to delete <span className="font-semibold text-gray-700 dark:text-gray-300">{selectedPassenger.name}</span>? This action cannot be undone.
              </p>
              <div className="mt-4 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg text-left">
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  <span className="font-medium">Email:</span> {selectedPassenger.email}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  <span className="font-medium">Trips:</span> {selectedPassenger.trips}
                </p>
              </div>
            </div>

            <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex gap-3">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="flex-1 px-4 py-2 border border-gray-200 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                Delete Passenger
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PassengerManagement;