import React, { useState } from 'react';

interface ChatbotProps {
  questions: string[];
  onSendMessage: (message: string) => void;
}

const Chatbot: React.FC<ChatbotProps> = ({ questions, onSendMessage }) => {
  const [message, setMessage] = useState('');

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim()) {
      onSendMessage(message);
      setMessage('');
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-lg p-6 mt-8 border border-gray-200">
      <div className="flex items-start gap-4">
        {/* Chatbot Icon */}
        <div className="flex-shrink-0 bg-blue-100 p-2 rounded-full">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-blue-600" viewBox="0 0 20 20" fill="currentColor">
            <path d="M10 2a5 5 0 00-5 5v1h10V7a5 5 0 00-5-5zM3 13a3 3 0 013-3h8a3 3 0 013 3v2a1 1 0 01-1 1H4a1 1 0 01-1-1v-2z" />
          </svg>
        </div>
        
        {/* Chatbot Message Content */}
        <div className="w-full">
          <h3 className="text-lg font-bold text-gray-800">Let's narrow that down...</h3>
          <p className="text-gray-600 mt-1">To give you the best recommendation, please tell me a bit more:</p>
          <ul className="list-disc list-inside mt-4 space-y-2 text-gray-700">
            {questions.map((q, index) => (
              <li key={index}>{q}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* Search Bar and Send Button */}
      <form onSubmit={handleSendMessage} className="mt-6 flex items-center gap-2">
        <input
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Type your symptom here (e.g., 'I have a fever')"
          className="w-full p-3 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
        />
        <button 
          type="submit"
          className="bg-blue-600 text-white rounded-full p-3 font-semibold hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
          </svg>
        </button>
      </form>
    </div>
  );
};

export default Chatbot;
