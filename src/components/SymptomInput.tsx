import React, { useState } from 'react';

// The onSearch prop is updated to include the new 'filter' parameter
interface SymptomInputProps {
  onSearch: (query: string, region: string, allergies: string, filter: string) => void;
}

const SymptomInput: React.FC<SymptomInputProps> = ({ onSearch }) => {
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState('All Regions');
  const [allergies, setAllergies] = useState('');
  const [filter, setFilter] = useState('All'); // State to manage the active filter

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    // Pass the current filter state when searching
    onSearch(query, region, allergies, filter);
  };
  
  // A helper component to keep the button styling clean
  const FilterButton: React.FC<{
    label: string;
    value: string;
    currentFilter: string;
    setFilter: (value: string) => void;
  }> = ({ label, value, currentFilter, setFilter }) => (
    <button
      type="button"
      onClick={() => setFilter(value)}
      className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors duration-200 ${
        currentFilter === value
          ? 'bg-blue-600 text-white shadow'
          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="max-w-4xl mx-auto p-4">
        <form onSubmit={handleSearch} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Enter symptoms..." className="w-full p-3 rounded-full shadow-lg focus:outline-none focus:ring-2 focus:ring-blue-500"/>
                <input value={allergies} onChange={(e) => setAllergies(e.target.value)} placeholder="Allergies (e.g., penicillin)" className="w-full p-3 rounded-full shadow-lg focus:outline-none focus:ring-2 focus:ring-blue-500"/>
            </div>
            
            {/* --- FILTER BUTTONS ADDED HERE --- */}
            <div className="flex items-center justify-center gap-2 p-2">
                <FilterButton label="All" value="All" currentFilter={filter} setFilter={setFilter} />
                <FilterButton label="✅ OTC" value="OTC" currentFilter={filter} setFilter={setFilter} />
                <FilterButton label="🔒 Prescription" value="Prescription Only" currentFilter={filter} setFilter={setFilter} />
            </div>
            
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <select value={region} onChange={(e) => setRegion(e.target.value)} className="w-full sm:w-48 p-3 bg-white rounded-full shadow-lg focus:outline-none text-center appearance-none focus:ring-2 focus:ring-blue-500">
                    <option>All Regions</option>
                    <option>Pasadena, TX</option>
                    <option>Baytown, TX</option>
                    <option>Sugar Land, TX</option>
                    <option>Pearland, TX</option>
                    <option>League City, TX</option>
                    <option>The Woodlands, TX</option>
                    <option>Katy, TX</option>
                </select>

                <button type="submit" className="bg-blue-600 text-white rounded-full px-10 py-3 font-semibold hover:bg-blue-700 transition-colors duration-200 w-full sm:w-auto shadow-lg">
                    Search
                </button>
            </div>
        </form>
    </div>
  );
};

export default SymptomInput;
