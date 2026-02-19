import React, { useState, useEffect } from 'react';
import api from '../api';

export default function Settings() {
    const [apiKey, setApiKey] = useState('');
    const [status, setStatus] = useState('checking');
    const [message, setMessage] = useState('');

    useEffect(() => {
        checkStatus();
    }, []);

    const checkStatus = async () => {
        try {
            const res = await api.get('/settings/api-key');
            setStatus(res.data.configured ? 'configured' : 'missing');
        } catch (err) {
            console.error(err);
            setStatus('error');
        }
    };

    const handleSave = async (e) => {
        e.preventDefault();
        try {
            await api.post('/settings/api-key', null, { params: { api_key: apiKey } });
            setMessage('API Key saved successfully!');
            setStatus('configured');
            setApiKey('');
        } catch (err) {
            setMessage('Error saving API Key.');
        }
    };

    const handleDelete = async () => {
        try {
            await api.delete('/settings/api-key');
            setStatus('missing');
            setMessage('API Key removed.');
        } catch (err) {
            setMessage('Error removing API Key.');
        }
    };

    return (
        <div className="max-w-md mx-auto mt-10 p-6 bg-white rounded-lg shadow-md">
            <h2 className="text-2xl font-bold mb-4">Settings</h2>

            <div className="mb-4">
                <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${status === 'configured' ? 'bg-green-100 text-green-800' :
                        status === 'missing' ? 'bg-red-100 text-red-800' : 'bg-gray-100 text-gray-800'
                    }`}>
                    Status: {status === 'configured' ? 'API Key Configured' : 'API Key Not Configured'}
                </span>
            </div>

            <form onSubmit={handleSave} className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">OpenAI API Key</label>
                <div className="flex gap-2">
                    <input
                        type="password"
                        value={apiKey}
                        onChange={(e) => setApiKey(e.target.value)}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="sk-..."
                        required
                    />
                    <button
                        type="submit"
                        className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                        Save
                    </button>
                </div>
            </form>

            {status === 'configured' && (
                <button
                    onClick={handleDelete}
                    className="text-red-600 text-sm hover:underline"
                >
                    Remove API Key
                </button>
            )}

            {message && <p className="mt-4 text-sm text-gray-600">{message}</p>}
        </div>
    );
}
