import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, X } from 'lucide-react';
import API from '../../services/api';

const StaffManagement = () => {
  const [roleTab, setRoleTab] = useState('driver'); // 'driver' | 'conductor'
  const [staff, setStaff] = useState([]);
  const [buses, setBuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    assignedBus: '',
  });

  useEffect(() => {
    fetchData();
  }, [roleTab]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [usersRes, busesRes] = await Promise.all([
        API.get(`/users?role=${roleTab}`),
        API.get('/buses'),
      ]);
      setStaff(Array.isArray(usersRes.data) ? usersRes.data : []);
      setBuses(Array.isArray(busesRes.data) ? busesRes.data : []);
    } catch (err) {
      console.error('Error loading staff:', err);
    } finally {
      setLoading(false);
    }
  };

  const openModal = (member = null) => {
    if (member) {
      setEditing(member);
      setFormData({
        name: member.name || '',
        email: member.email || '',
        phone: member.phone || '',
        password: '',
        assignedBus: member.assignedBus?._id || member.assignedBus || '',
      });
    } else {
      setEditing(null);
      setFormData({ name: '', email: '', phone: '', password: '', assignedBus: '' });
    }
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      let savedUser;
      if (editing) {
        const res = await API.put(`/users/${editing._id}`, {
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          assignedBus: formData.assignedBus || null,
        });
        savedUser = res.data;
      } else {
        const res = await API.post('/users', {
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          password: formData.password,
          role: roleTab,
          assignedBus: formData.assignedBus || null,
        });
        savedUser = res.data;
      }

      // Sync assignment on Bus document if a bus was selected
      if (formData.assignedBus && savedUser?._id) {
        const busUpdate =
          roleTab === 'driver'
            ? { driver: savedUser._id }
            : { conductor: savedUser._id };
        await API.put(`/buses/${formData.assignedBus}`, busUpdate).catch(() => {});
      }

      setShowModal(false);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save staff member');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(`Delete this ${roleTab}?`)) return;
    try {
      await API.delete(`/users/${id}`);
      setStaff((prev) => prev.filter((s) => s._id !== id));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
            Drivers & Conductors
          </h1>
          <p className="text-sm text-gray-500">
            Manage drivers, conductors, and bus assignments
          </p>
        </div>
        <button
          onClick={() => openModal(null)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" /> Add {roleTab === 'driver' ? 'Driver' : 'Conductor'}
        </button>
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => setRoleTab('driver')}
          className={`px-4 py-2 rounded-lg font-medium ${
            roleTab === 'driver' ? 'bg-blue-600 text-white' : 'bg-white border text-gray-700'
          }`}
        >
          🚗 Drivers
        </button>
        <button
          onClick={() => setRoleTab('conductor')}
          className={`px-4 py-2 rounded-lg font-medium ${
            roleTab === 'conductor' ? 'bg-blue-600 text-white' : 'bg-white border text-gray-700'
          }`}
        >
          👨‍✈️ Conductors
        </button>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Phone</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Assigned Bus</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {loading ? (
              <tr><td colSpan="5" className="p-6 text-center text-gray-500">Loading...</td></tr>
            ) : staff.length === 0 ? (
              <tr><td colSpan="5" className="p-6 text-center text-gray-500">No {roleTab}s found</td></tr>
            ) : (
              staff.map((m) => (
                <tr key={m._id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 font-medium text-gray-800">{m.name}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{m.email}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{m.phone || 'N/A'}</td>
                  <td className="px-6 py-4 text-sm text-blue-600 font-medium">
                    {m.assignedBus?.busNumber || 'Unassigned'}
                  </td>
                  <td className="px-6 py-4 flex gap-2">
                    <button onClick={() => openModal(m)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded">
                      <Edit className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleDelete(m._id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded">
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
              <h2 className="text-xl font-bold capitalize">
                {editing ? `Edit ${roleTab}` : `Add ${roleTab}`}
              </h2>
              <button onClick={() => setShowModal(false)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Full Name</label>
                <input type="text" required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Email</label>
                <input type="email" required value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Phone</label>
                <input type="text" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
              </div>
              {!editing && (
                <div>
                  <label className="block text-sm font-medium mb-1">Password</label>
                  <input type="password" required minLength={6} value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
                </div>
              )}
              <div>
                <label className="block text-sm font-medium mb-1">Assign to Bus</label>
                <select value={formData.assignedBus} onChange={(e) => setFormData({ ...formData, assignedBus: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
                  <option value="">Unassigned</option>
                  {buses.map((b) => (
                    <option key={b._id} value={b._id}>{b.busNumber} ({b.plateNumber})</option>
                  ))}
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-2 border rounded-lg">Cancel</button>
                <button type="submit" className="flex-1 py-2 bg-blue-600 text-white rounded-lg">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default StaffManagement;
