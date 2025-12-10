import React, { useState } from 'react';
import MedicineCard from './MedicineCard';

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

// This interface defines the structure for the analysis result from the server
interface AnalysisResult {
    extractedText: string;
    foundMedicines: Medicine[];
    extractedDosages: string[];
    extractedFrequencies: string[];
}

const PrescriptionUploader: React.FC = () => {
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [isUploading, setIsUploading] = useState<boolean>(false);
    const [result, setResult] = useState<AnalysisResult | null>(null);
    const [error, setError] = useState<string | null>(null);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.files) {
            setSelectedFile(event.target.files[0]);
        }
    };

    const handleUpload = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!selectedFile) {
            setError('Please select a file first.');
            return;
        }

        setIsUploading(true);
        setError(null);
        setResult(null);

        const formData = new FormData();
        formData.append('prescription', selectedFile);

        try {
            const response = await fetch('http://localhost:5000/api/upload-prescription', {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                throw new Error('Failed to upload and process file.');
            }

            const data = await response.json();
            setResult(data);

        } catch (err) {
            setError('An error occurred during upload. Please try again.');
            console.error(err);
        } finally {
            setIsUploading(false);
        }
    };

    return (
        <div className="bg-white rounded-2xl shadow-lg p-6 mt-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Scan Your Prescription</h2>
            <p className="text-gray-600 mb-4">Upload an image of your prescription to find medicine availability.</p>
            
            <form onSubmit={handleUpload}>
                <div className="flex items-center gap-4">
                    <input 
                        type="file" 
                        onChange={handleFileChange} 
                        accept="image/*" 
                        className="block w-full text-sm text-slate-500
                                   file:mr-4 file:py-2 file:px-4
                                   file:rounded-full file:border-0
                                   file:text-sm file:font-semibold
                                   file:bg-blue-50 file:text-blue-700
                                   hover:file:bg-blue-100"
                    />
                    <button 
                        type="submit" 
                        disabled={isUploading || !selectedFile}
                        className="bg-blue-600 text-white rounded-full px-6 py-2 font-semibold hover:bg-blue-700 disabled:bg-gray-400"
                    >
                        {isUploading ? 'Analyzing...' : 'Analyze'}
                    </button>
                </div>
            </form>

            {error && <p className="text-red-500 mt-4">{error}</p>}
            
            {result && (
                <div className="mt-6 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="bg-gray-50 p-4 rounded-lg">
                            <h4 className="font-semibold text-gray-700">Extracted Dosages:</h4>
                            {result.extractedDosages.length > 0 ? (
                                result.extractedDosages.map((dosage, i) => <span key={i} className="bg-green-100 text-green-800 text-sm font-medium mr-2 px-2.5 py-0.5 rounded">{dosage}</span>)
                            ) : <p className="text-sm text-gray-500">None found</p>}
                        </div>
                        <div className="bg-gray-50 p-4 rounded-lg">
                            <h4 className="font-semibold text-gray-700">Extracted Frequencies:</h4>
                             {result.extractedFrequencies.length > 0 ? (
                                result.extractedFrequencies.map((freq, i) => <span key={i} className="bg-purple-100 text-purple-800 text-sm font-medium mr-2 px-2.5 py-0.5 rounded">{freq}</span>)
                            ) : <p className="text-sm text-gray-500">None found</p>}
                        </div>
                    </div>

                    <div className="bg-gray-50 p-4 rounded-lg">
                        <h4 className="font-semibold text-gray-700">Full Extracted Text:</h4>
                        <p className="text-sm text-gray-600 whitespace-pre-wrap mt-2">{result.extractedText || "No text found."}</p>
                    </div>

                    <div>
                        <h4 className="font-semibold text-gray-700 mb-2">Matching Medicines Found:</h4>
                        {result.foundMedicines.length > 0 ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                {result.foundMedicines.map(med => <MedicineCard key={med.id} medicine={med} />)}
                            </div>
                        ) : (
                            <p className="text-sm text-gray-500">No matching medicines were found in our database.</p>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default PrescriptionUploader;
