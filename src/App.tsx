import React, { useState, useEffect, useCallback } from 'react';
import Header from './components/Header';
import SymptomInput from './components/SymptomInput';
import MedicineCard from './components/MedicineCard';
import PrescriptionUploader from './components/PrescriptionUploader';
import Chatbot from './components/Chatbot';
import AIChatbot from './components/AIChatbot';
import SymptomSearch from './components/SymptomSearch';
import PillUpload from './components/PillUpload';
interface Medicine {
  id: number;
  name: string;
  genericName: string | null;
  description: string;
  dosage: string;
  form: string;
  category: string;
  symptoms: string[];
  contraindications: string[];
  sideEffects: string[] | null;
  activeIngredients: string[];
  availabilityRegion?: string[];
  status?: 'OTC' | 'Prescription Only';
}

const EmergencyAlert: React.FC<{ onDismiss: () => void }> = ({ onDismiss }) => (
  <div className="fixed inset-0 bg-black bg-opacity-75 flex justify-center items-center z-50 p-4">
    <div className="bg-white p-8 rounded-lg shadow-2xl max-w-lg text-center">
      <div className="text-6xl mb-4">🚑</div>
      <h2 className="text-2xl font-bold text-red-600 mb-4">Medical Emergency Warning</h2>
      <p className="text-gray-700 mb-6">
        Symptoms like "chest pain" or "trouble breathing" can be signs of a serious condition. 
        This app is not a substitute for professional medical advice.
      </p>
      <strong className="text-lg">
        Please seek immediate medical care or contact emergency services.
      </strong>
      <button 
        onClick={onDismiss} 
        className="mt-6 bg-red-600 text-white rounded-full px-8 py-3 font-semibold hover:bg-red-700 transition-colors duration-200"
      >
        I Understand
      </button>
    </div>
  </div>
);

const App: React.FC = () => {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [showEmergencyAlert, setShowEmergencyAlert] = useState<boolean>(false);
  const [clarificationQuestions, setClarificationQuestions] = useState<string[]>([]);
  const [lastSearch, setLastSearch] = useState({ region: 'All Regions', allergies: '', filter: 'All' });
  const [showAIChatbot, setShowAIChatbot] = useState(false);

  const criticalSymptoms = ['chest pain', 'trouble breathing', 'severe bleeding', 'loss of consciousness', 'seizure'];

  const fetchMedicines = useCallback(async (query: string, region: string, allergies: string, filter: string) => {
    setLoading(true);
    setError(null);
    setClarificationQuestions([]);
    setLastSearch({ region, allergies, filter });

    try {
      const response = await fetch('http://localhost:5000/api/medicines/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, region, allergies, filter }),
      });

      if (!response.ok) throw new Error('Network response was not ok');

      const data = await response.json();

      if (data.type === 'clarification') {
        setClarificationQuestions(data.questions);
        setMedicines([]);
      } else {
        setMedicines(data.medicines);
      }
    } catch (err) {
      console.error("Fetch error:", err);
      setError('Failed to fetch medicines. Please make sure the backend server is running.');
      setMedicines([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMedicines("", "All Regions", "", "All");
  }, [fetchMedicines]);

  const handleSearch = (query: string, region: string, allergies: string, filter: string) => {
    const queryLower = query.toLowerCase();
    const isCritical = criticalSymptoms.some(symptom => queryLower.includes(symptom));

    if (isCritical) {
      setShowEmergencyAlert(true);
    } else {
      fetchMedicines(query, region, allergies, filter);
    }
  };

  const handleChatbotMessage = (message: string) => {
    handleSearch(message, lastSearch.region, lastSearch.allergies, lastSearch.filter);
  };

  const LoadingSpinner: React.FC = () => (
    <div className="flex justify-center items-center p-10">
      <div className="w-16 h-16 border-4 border-dashed rounded-full animate-spin border-blue-500"></div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      {showEmergencyAlert && <EmergencyAlert onDismiss={() => setShowEmergencyAlert(false)} />}
      <Header />
      <main className="container mx-auto px-4 py-8">
        <SymptomInput onSearch={handleSearch} />
        <PrescriptionUploader />
        
        <div className="mt-8 border-t pt-8">
          <h2 className="text-2xl font-bold text-gray-800 mb-4 text-center">Search Results</h2>
          {loading ? (
            <LoadingSpinner />
          ) : error ? (
            <div className="text-center mt-6 text-red-500 font-semibold bg-red-100 p-4 rounded-lg">
              <p>{error}</p>
            </div>
          ) : clarificationQuestions.length > 0 ? (
            <Chatbot questions={clarificationQuestions} onSendMessage={handleChatbotMessage} />
          ) : medicines.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mt-6">
              {medicines.map(medicine => <MedicineCard key={medicine.id} medicine={medicine} />)}
            </div>
          ) : (
            <div className="text-center mt-6">
              <p className="text-gray-500 text-lg">No medicines found. Try adjusting your search or filters.</p>
            </div>
          )}
        </div>
        <SymptomSearch />
        <PillUpload />
      </main>
        
      {/* --- AI CHATBOT MODAL --- */}
      {showAIChatbot && (
        <AIChatbot 
          onClose={() => setShowAIChatbot(false)} 
          backendUrl="http://localhost:5000/api/chatbot" 
        />
      )}
      
      {/* --- Floating AI Assistant Button --- */}
      <button
        onClick={() => setShowAIChatbot(true)}
        className="fixed bottom-4 right-4 bg-blue-600 text-white p-4 rounded-full shadow-lg hover:bg-blue-700 transition"
        aria-label="Open AI Assistant"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-5.5-2.5a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0zM10 12a5.5 5.5 0 00-5.5 5.5A.75.75 0 005.25 18h9.5a.75.75 0 00.75-.75A5.5 5.5 0 0010 12z" clipRule="evenodd" />
        </svg>
      </button>
    </div>
  );
};

export default App;
