import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Clock, X } from 'lucide-react';
import API from '../../services/api';

const TripManagement = () => {
  const [trips, setTrips] = useState([]);
  const [buses, setBuses] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [conductors, setConductors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    bus: '',
    route: '',
    driver: '',
    conductor: '',
    startTime: new Date().toISOString().slice(0, 16),
    status: 'scheduled',
  });

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    try {
      const [tripsRes, busesRes, routesRes, usersRes] = await Promise.all([
        API.get('/trips'),
        API.get('/buses'),
        API.get('/routes'),
        API.get('/users'),
      ]);
      setTrips(Array.isArray(tripsRes.data) ? tripsRes.data : []);
      setBuses(Array.isArray(busesRes.data) ? busesRes.data : []);
      setRoutes(Array.isArray(routesRes.data) ? routesRes.data : []);
      const allUsers = Array.isArray(usersRes.data) ? usersRes.data : [];
      setDrivers(allUsers.filter((u) => u.role === 'driver'));
      setConductors(allUsers.filter((u) => u.role === 'conductor'));
    } catch (err) {
      console.error('Error loading trips:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await API.post('/trips', {
        ...formData,
        startTime: new Date(formData.startTime),
      });
      setShowModal(false);
      fetchAll();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create trip');
    }
  };

  const handleStatusChange = async (tripId, status) => {
    try {
      await API.put(`/trips/${tripId}/status`, { status });
      fetchAll();
    } catch (err) {
      alert('Failed to update trip status');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this trip?')) return;
    try {
      await API.delete(`/trips/${id}`);
      setTrips((prev) => prev.filter((t) => t._id !== id));
    } catch (err) {
      alert('Failed to delete trip');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Trip Management</h1>
          <p className="text-sm text-gray-500">Schedule and monitor bus trips</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" /> Create Trip
        </button>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Bus / Route</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Driver</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Conductor</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Schedule</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {loading ? (
              <tr><td colSpan="6" className="p-6 text-center text-gray-500">Loading trips...</td></tr>
            ) : trips.length === 0 ? (
              <tr><td colSpan="6" className="p-6 text-center text-gray-500">No trips scheduled yet</td></tr>
            ) : (
              trips.map((trip) => (
                <tr key={trip._id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="font-semibold text-gray-800">{trip.bus?.busNumber || 'N/A'}</div>
                    <div className="text-xs text-gray-500">{trip.route?.routeNumber} - {trip.route?.name}</div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-700">{trip.driver?.name || 'Unassigned'}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{trip.conductor?.name || 'Unassigned'}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> {new Date(trip.startTime).toLocaleString()}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <select
                      value={trip.status}
                      onChange={(e) => handleStatusChange(trip._id, e.target.value)}
                      className="px-2 py-1 border rounded text-xs font-medium"
                    >
                      <option value="scheduled">scheduled</option>
                      <option value="in-progress">in-progress</option>
                      <option value="delayed">delayed</option>
                      <option value="completed">completed</option>
                      <option value="cancelled">cancelled</option>
                    </select>
                  </td>
                  <td className="px-6 py-4">
                    <button onClick={() => handleDelete(trip._id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-lg w-full max-w-md p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Schedule New Trip</h2>
              <button onClick={() => setShowModal(false)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Bus</label>
                <select required value={formData.bus} onChange={(e) => setFormData({ ...formData, bus: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
                  <option value="">Select Bus</option>
                  {buses.map((b) => <option key={b._id} value={b._id}>{b.busNumber} ({b.plateNumber})</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Route</label>
                <select required value={formData.route} onChange={(e) => setFormData({ ...formData, route: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
                  <option value="">Select Route</option>
                  {routes.map((r) => <option key={r._id} value={r._id}>{r.routeNumber} - {r.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Driver</label>
                <select value={formData.driver} onChange={(e) => setFormData({ ...formData, driver: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
                  <option value="">Select Driver</option>
                  {drivers.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Conductor</label>
                <select value={formData.conductor} onChange={(e) => setFormData({ ...formData, conductor: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
                  <option value="">Select Conductor</option>
                  {conductors.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Departure Time</label>
                <input type="datetime-local" value={formData.startTime} onChange={(e) => setFormData({ ...formData, startTime: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-2 border rounded-lg">Cancel</button>
                <button type="submit" className="flex-1 py-2 bg-blue-600 text-white rounded-lg">Create Trip</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TripManagement;
