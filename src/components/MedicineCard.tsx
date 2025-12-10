import React from 'react';

// This interface defines the structure for a single medicine object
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

interface MedicineCardProps {
  medicine: Medicine;
}

const MedicineCard: React.FC<MedicineCardProps> = ({ medicine }) => {
  return (
    <div className="bg-white rounded-2xl shadow-lg hover:shadow-xl transition-shadow duration-300 overflow-hidden flex flex-col">
      <div className="p-6 flex-grow">
        <div className="mb-4 flex justify-between items-start">
            <div>
                <h3 className="text-xl font-bold text-gray-800">{medicine.name}</h3>
                {medicine.genericName && <p className="text-sm text-gray-500">{medicine.genericName}</p>}
            </div>
            {medicine.status && (
                <span className={`text-xs font-bold px-2 py-1 rounded-full ${
                    medicine.status === 'OTC' 
                    ? 'bg-green-100 text-green-800' 
                    : 'bg-yellow-100 text-yellow-800'
                }`}>
                    {medicine.status === 'OTC' ? '✅ OTC' : '🔒 Prescription'}
                </span>
            )}
        </div>
        
        <p className="text-gray-600 text-sm mb-4 flex-grow">{medicine.description}</p>
        
        <div className="text-xs text-gray-700 space-y-2 mb-4">
          <p><span className="font-semibold">Dosage:</span> {medicine.dosage}</p>
          <p><span className="font-semibold">Form:</span> {medicine.form}</p>
        </div>

        <div>
          <h4 className="font-semibold text-sm text-gray-800 mb-2">Treats Symptoms:</h4>
          <div className="flex flex-wrap gap-2">
            {medicine.symptoms.map((symptom, index) => (
              <span key={index} className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-1 rounded-full">{symptom}</span>
            ))}
          </div>
        </div>

        {medicine.contraindications && medicine.contraindications.length > 0 && (
            <div className="mt-4">
                <h4 className="font-semibold text-sm text-red-700 mb-2">Do not use if:</h4>
                <ul className="list-disc list-inside text-red-600 text-xs space-y-1">
                    {medicine.contraindications.map((item, index) => <li key={index}>{item}</li>)}
                </ul>
            </div>
        )}
      </div>
      <div className="bg-gray-50 px-6 py-3">
        <p className="text-xs text-gray-500 font-medium mb-2">Category: {medicine.category}</p>
        
        {/* --- FIX: ADDED THIS BLOCK TO DISPLAY AVAILABILITY REGIONS --- */}
        {medicine.availabilityRegion && medicine.availabilityRegion.length > 0 && (
            <div>
                <p className="text-xs text-gray-500 font-medium mb-1">Available in:</p>
                <div className="flex flex-wrap gap-1">
                    {medicine.availabilityRegion.map((region, index) => (
                        <span key={index} className="bg-gray-200 text-gray-800 text-xs font-semibold px-2 py-0.5 rounded-full">
                            {region}
                        </span>
                    ))}
                </div>
            </div>
        )}
        {/* --- END OF FIX --- */}
      </div>
    </div>
  );
};

export default MedicineCard;
