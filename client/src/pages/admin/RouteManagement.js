import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, MapPin, X } from 'lucide-react';
import API from '../../services/api';

const RouteManagement = () => {
  const [routes, setRoutes] = useState([]);
  const [stops, setStops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingRoute, setEditingRoute] = useState(null);
  const [formData, setFormData] = useState({
    routeNumber: '',
    name: '',
    distance: 40,
    estimatedDuration: 60,
    fare: 200,
    selectedStopIds: [],
    firstDeparture: '06:00',
    lastDeparture: '22:00',
    frequency: 30,
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [routesRes, stopsRes] = await Promise.all([
        API.get('/routes'),
        API.get('/stops'),
      ]);
      setRoutes(Array.isArray(routesRes.data) ? routesRes.data : []);
      setStops(Array.isArray(stopsRes.data) ? stopsRes.data : []);
    } catch (err) {
      console.error('Error loading routes:', err);
    } finally {
      setLoading(false);
    }
  };

  const openModal = (route = null) => {
    if (route) {
      setEditingRoute(route);
      setFormData({
        routeNumber: route.routeNumber || '',
        name: route.name || '',
        distance: route.distance || 40,
        estimatedDuration: route.estimatedDuration || 60,
        fare: route.fare || 200,
        selectedStopIds: (route.stops || []).map((s) => s.stop?._id || s.stop).filter(Boolean),
        firstDeparture: route.schedule?.[0]?.firstDeparture || '06:00',
        lastDeparture: route.schedule?.[0]?.lastDeparture || '22:00',
        frequency: route.schedule?.[0]?.frequency || 30,
      });
    } else {
      setEditingRoute(null);
      setFormData({
        routeNumber: '',
        name: '',
        distance: 40,
        estimatedDuration: 60,
        fare: 200,
        selectedStopIds: [],
        firstDeparture: '06:00',
        lastDeparture: '22:00',
        frequency: 30,
      });
    }
    setShowModal(true);
  };

  const toggleStop = (stopId) => {
    setFormData((prev) => {
      const exists = prev.selectedStopIds.includes(stopId);
      return {
        ...prev,
        selectedStopIds: exists
          ? prev.selectedStopIds.filter((id) => id !== stopId)
          : [...prev.selectedStopIds, stopId],
      };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const payload = {
      routeNumber: formData.routeNumber.trim(),
      name: formData.name.trim(),
      distance: Number(formData.distance),
      estimatedDuration: Number(formData.estimatedDuration),
      fare: Number(formData.fare),
      stops: formData.selectedStopIds.map((id, idx) => ({
        stop: id,
        sequence: idx + 1,
        timeFromStart: idx * 10,
      })),
      schedule: [
        {
          day: 'weekday',
          firstDeparture: formData.firstDeparture,
          lastDeparture: formData.lastDeparture,
          frequency: Number(formData.frequency),
        },
      ],
    };

    try {
      if (editingRoute) {
        await API.put(`/routes/${editingRoute._id}`, payload);
      } else {
        await API.post('/routes', payload);
      }
      setShowModal(false);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save route');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this route?')) return;
    try {
      await API.delete(`/routes/${id}`);
      setRoutes((prev) => prev.filter((r) => r._id !== id));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete route');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
            Route Management
          </h1>
          <p className="text-sm text-gray-500">
            Manage bus routes, stops, distances, and fares
          </p>
        </div>
        <button
          onClick={() => openModal(null)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" /> Add Route
        </button>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Route</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Start → Destination</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Stops</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Distance / Duration</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fare</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {loading ? (
              <tr><td colSpan="6" className="p-6 text-center text-gray-500">Loading routes...</td></tr>
            ) : routes.length === 0 ? (
              <tr><td colSpan="6" className="p-6 text-center text-gray-500">No routes found</td></tr>
            ) : (
              routes.map((route) => {
                const start = route.stops?.[0]?.stop?.name || 'N/A';
                const end = route.stops?.[route.stops.length - 1]?.stop?.name || 'N/A';
                return (
                  <tr key={route._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="font-semibold text-gray-800">{route.routeNumber}</div>
                      <div className="text-xs text-gray-500">{route.name}</div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-700">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-blue-500" /> {start} → {end}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">{route.stops?.length || 0} stops</td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {route.distance || 0} km • {route.estimatedDuration || 0} min
                    </td>
                    <td className="px-6 py-4 text-sm font-semibold text-gray-800">Rs. {route.fare || 0}</td>
                    <td className="px-6 py-4 flex gap-2">
                      <button onClick={() => openModal(route)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded">
                        <Edit className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDelete(route._id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-lg w-full max-w-lg max-h-[90vh] overflow-y-auto p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">{editingRoute ? 'Edit Route' : 'Add New Route'}</h2>
              <button onClick={() => setShowModal(false)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Route Number</label>
                  <input
                    type="text"
                    required
                    value={formData.routeNumber}
                    onChange={(e) => setFormData({ ...formData, routeNumber: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Route Name</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Distance (km)</label>
                  <input
                    type="number"
                    value={formData.distance}
                    onChange={(e) => setFormData({ ...formData, distance: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Duration (min)</label>
                  <input
                    type="number"
                    value={formData.estimatedDuration}
                    onChange={(e) => setFormData({ ...formData, estimatedDuration: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Fare (Rs.)</label>
                  <input
                    type="number"
                    value={formData.fare}
                    onChange={(e) => setFormData({ ...formData, fare: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">First Departure</label>
                  <input
                    type="text"
                    value={formData.firstDeparture}
                    onChange={(e) => setFormData({ ...formData, firstDeparture: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Last Departure</label>
                  <input
                    type="text"
                    value={formData.lastDeparture}
                    onChange={(e) => setFormData({ ...formData, lastDeparture: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Freq (min)</label>
                  <input
                    type="number"
                    value={formData.frequency}
                    onChange={(e) => setFormData({ ...formData, frequency: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  Select Stops in Order ({formData.selectedStopIds.length} selected)
                </label>
                <div className="max-h-40 overflow-y-auto border rounded-lg p-2 space-y-1">
                  {stops.map((stop) => {
                    const idx = formData.selectedStopIds.indexOf(stop._id);
                    return (
                      <label key={stop._id} className="flex items-center gap-2 text-sm cursor-pointer">
                        <input
                          type="checkbox"
                          checked={idx !== -1}
                          onChange={() => toggleStop(stop._id)}
                        />
                        <span>{stop.name}</span>
                        {idx !== -1 && (
                          <span className="text-xs text-blue-600 font-semibold">#{idx + 1}</span>
                        )}
                      </label>
                    );
                  })}
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-2 border rounded-lg">Cancel</button>
                <button type="submit" className="flex-1 py-2 bg-blue-600 text-white rounded-lg">Save Route</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default RouteManagement;
