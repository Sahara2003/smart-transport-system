import React, { useState } from 'react';
import axios from 'axios';
import './ExportButton.css';

const ExportButton = ({ type, label, icon }) => {
  const [loading, setLoading] = useState(false);

  const handleExport = async () => {
    setLoading(true);
    try {
      // Get token from localStorage
      const token = localStorage.getItem('token');
      
      if (!token) {
        alert('Please login first to export data');
        setLoading(false);
        return;
      }

      const baseUrl = process.env.REACT_APP_API_URL || 'http://localhost:5050/api';
      // Make request with token in headers
      const response = await axios.get(`${baseUrl}/export/${type}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        },
        responseType: 'blob'
      });

      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      
      let filename = `${type}_${new Date().toISOString().slice(0, 10)}.csv`;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
    } catch (error) {
      console.error('Export error:', error);
      
      if (error.response?.status === 403) {
        alert('⚠️ Admin access required. Please login as admin.');
      } else if (error.response?.status === 401) {
        alert('⚠️ Session expired. Please login again.');
      } else {
        alert('❌ Failed to export data. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <button 
      className="export-btn"
      onClick={handleExport}
      disabled={loading}
    >
      {loading ? (
        <span className="export-spinner"></span>
      ) : (
        <span className="export-icon">{icon || '📊'}</span>
      )}
      {loading ? 'Exporting...' : label || 'Export CSV'}
    </button>
  );
};

export default ExportButton;