import React, { useState, useEffect } from 'react';
import './SearchBar.css';

const SearchBar = ({ buses, onSearchResults, onSelectBus }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [searchType, setSearchType] = useState('all');
  const [results, setResults] = useState([]);
  const [showResults, setShowResults] = useState(false);
  const [searchHistory, setSearchHistory] = useState([]);

  useEffect(() => {
    const saved = localStorage.getItem('searchHistory');
    if (saved) setSearchHistory(JSON.parse(saved));
    console.log('📊 SearchBar - Buses available:', buses?.length || 0);
  }, [buses]);

  const handleSearch = () => {
    console.log('🔍 Search term:', searchTerm);
    console.log('🔍 Buses in search:', buses);
    
    if (!searchTerm || searchTerm.trim() === '') {
      setResults([]);
      setShowResults(false);
      if (onSearchResults) onSearchResults([]);
      return;
    }

    const term = searchTerm.toLowerCase().trim();
    const busList = buses || [];

    console.log('🔍 Searching in', busList.length, 'buses');

    let filtered = [];

    switch(searchType) {
      case 'bus':
        filtered = busList.filter(b => {
          const busNumber = String(b.busNumber || '').toLowerCase();
          return busNumber.includes(term);
        });
        break;
      case 'route':
        filtered = busList.filter(b => {
          const routeNumber = String(b.route?.routeNumber || '').toLowerCase();
          const routeName = String(b.route?.name || '').toLowerCase();
          return routeNumber.includes(term) || routeName.includes(term);
        });
        break;
      case 'plate':
        filtered = busList.filter(b => {
          const plateNumber = String(b.plateNumber || '').toLowerCase();
          return plateNumber.includes(term);
        });
        break;
      default:
        filtered = busList.filter(b => {
          const busData = JSON.stringify(b).toLowerCase();
          return busData.includes(term);
        });
    }

    console.log('🔍 Found:', filtered.length, 'results');
    setResults(filtered);
    setShowResults(true);
    if (onSearchResults) onSearchResults(filtered);

    if (filtered.length > 0) {
      const newHistory = [searchTerm, ...searchHistory.filter(h => h !== searchTerm)].slice(0, 10);
      setSearchHistory(newHistory);
      localStorage.setItem('searchHistory', JSON.stringify(newHistory));
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') handleSearch();
  };

  const clearSearch = () => {
    setSearchTerm('');
    setResults([]);
    setShowResults(false);
    if (onSearchResults) onSearchResults([]);
  };

  const selectResult = (bus) => {
    setSearchTerm(bus.busNumber);
    setShowResults(false);
    if (onSelectBus) onSelectBus(bus);
  };

  return (
    <div className="search-bar-component">
      <div className="search-input-wrapper">
        <span className="search-icon">🔍</span>
        <input
          type="text"
          placeholder={`Search by bus number, route, or plate... (${buses?.length || 0} buses available)`}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          onKeyPress={handleKeyPress}
          className="search-input-field"
        />
        <div className="search-actions">
          <select value={searchType} onChange={(e) => setSearchType(e.target.value)} className="search-type-select">
            <option value="all">All</option>
            <option value="bus">Bus Number</option>
            <option value="route">Route</option>
            <option value="plate">Plate</option>
          </select>
          <button className="search-btn" onClick={handleSearch}>Search</button>
          {searchTerm && <button className="clear-search-btn" onClick={clearSearch}>✕</button>}
        </div>
      </div>

      {searchHistory.length > 0 && !showResults && !searchTerm && (
        <div className="search-history">
          <span className="history-label">Recent:</span>
          {searchHistory.slice(0, 5).map((item, index) => (
            <button key={index} className="history-item" onClick={() => { setSearchTerm(item); setTimeout(handleSearch, 100); }}>
              {item}
            </button>
          ))}
        </div>
      )}

      {showResults && (
        <div className="search-results-dropdown">
          <div className="results-header">
            <span>Found {results.length} bus{results.length !== 1 ? 'es' : ''}</span>
            <button className="close-results" onClick={clearSearch}>✕</button>
          </div>
          {results.length === 0 ? (
            <div className="no-results">
              <span>🔍</span>
              <p>No buses found matching "{searchTerm}"</p>
              <p className="no-results-hint">Available buses: {buses?.map(b => b.busNumber).join(', ') || 'None'}</p>
            </div>
          ) : (
            <div className="results-list">
              {results.map(bus => (
                <div key={bus._id} className="result-item" onClick={() => selectResult(bus)}>
                  <span className="result-bus">🚌 {bus.busNumber}</span>
                  <span className="result-route">{bus.route?.routeNumber || 'N/A'}</span>
                  <span className="result-status">{bus.status}</span>
                  <span className="result-speed">⚡ {Math.round(bus.speed || 0)} km/h</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SearchBar;