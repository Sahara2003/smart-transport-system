import React, { useState } from 'react';

const BusSearch = ({ buses, onSearchResults }) => {
  const [searchTerm, setSearchTerm] = useState('');

  const handleSearch = (e) => {
    const term = e.target.value;
    setSearchTerm(term);
    
    if (!term || term.trim() === '') {
      onSearchResults(buses);
      return;
    }
    
    const filtered = buses.filter(bus => {
      const search = term.toLowerCase().trim();
      return (bus.busNumber || '').toLowerCase().includes(search) ||
             (bus.route?.routeNumber || '').toLowerCase().includes(search) ||
             (bus.plateNumber || '').toLowerCase().includes(search) ||
             (bus.route?.name || '').toLowerCase().includes(search);
    });
    
    onSearchResults(filtered);
  };

  return (
    <div className="search-bar">
      <span className="search-icon">🔍</span>
      <input
        type="text"
        placeholder="Search by bus number, route, or plate..."
        value={searchTerm}
        onChange={handleSearch}
        className="search-input"
      />
      {searchTerm && (
        <button className="clear-search" onClick={() => {
          setSearchTerm('');
          onSearchResults(buses);
        }}>
          ✕
        </button>
      )}
    </div>
  );
};

export default BusSearch;