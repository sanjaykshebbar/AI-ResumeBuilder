import React, { useState, useEffect } from 'react';
import api from '../api';

export default function Settings() {
    const [apiKey, setApiKey] = useState('');
    const [status, setStatus] = useState('checking');
    const [message, setMessage] = useState('');
    const [saving, setSaving] = useState(false);
    const [version, setVersion] = useState(null);
    const [updating, setUpdating] = useState(false);
    const [updateLog, setUpdateLog] = useState(null);

    useEffect(() => {
        checkStatus();
        fetchVersion();
    }, []);

    const checkStatus = async () => {
        try {
            const res = await api.get('/settings/api-key');
            setStatus(res.data.configured ? 'configured' : 'missing');
        } catch {
            setStatus('error');
        }
    };

    const fetchVersion = async () => {
        try {
            const res = await api.get('/system/version');
            setVersion(res.data);
        } catch {
            setVersion(null);
        }
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setSaving(true);
        setMessage('');
        try {
            await api.post('/settings/api-key', null, { params: { api_key: apiKey } });
            setMessage('API Key saved successfully!');
            setStatus('configured');
            setApiKey('');
        } catch (err) {
            setMessage(err.response?.data?.detail || 'Error saving API Key.');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        try {
            await api.delete('/settings/api-key');
            setStatus('missing');
            setMessage('API Key removed.');
        } catch {
            setMessage('Error removing API Key.');
        }
    };

    const handleUpdate = async () => {
        setUpdating(true);
        setUpdateLog(null);
        try {
            const res = await api.post('/system/update');
            setUpdateLog({ success: true, message: res.data.message, log: res.data.log });
            fetchVersion();
        } catch (err) {
            const detail = err.response?.data?.detail;
            setUpdateLog({
                success: false,
                message: detail?.message || 'Update failed.',
                log: detail?.log || []
            });
        } finally {
            setUpdating(false);
        }
    };

    const isConfigured = status === 'configured';

    return (
        <div className="max-w-xl mx-auto space-y-6">
            <div>
                <h1 className="text-3xl font-bold text-white mb-1">Settings</h1>
                <p className="text-gray-400 text-sm">Manage your API key and application updates.</p>
            </div>

            {/* API Key Status */}
            <div className={`glass-card p-5 flex items-center gap-4 ${isConfigured ? 'border-emerald-500/30' : 'border-amber-500/20'}`}>
                <span className={`w-3 h-3 rounded-full flex-shrink-0 ${isConfigured ? 'bg-emerald-400 shadow-lg shadow-emerald-500/50' : 'bg-amber-400 animate-pulse shadow-lg shadow-amber-500/50'}`} />
                <div>
                    <p className="text-sm font-semibold text-white">{isConfigured ? 'API Key Configured' : 'API Key Not Configured'}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{isConfigured ? 'AI optimization is available.' : 'Add your OpenAI key to enable AI features.'}</p>
                </div>
            </div>

            {/* API Key Form */}
            <div className="glass-card p-6">
                <p className="section-title">OpenAI API Key</p>
                <form onSubmit={handleSave} className="space-y-4">
                    <div>
                        <label className="field-label">API Key</label>
                        <input type="password" value={apiKey} onChange={e => setApiKey(e.target.value)}
                            className="input-field font-mono" placeholder="sk-..." required />
                        <p className="text-xs text-gray-600 mt-1.5">Encrypted and stored locally. Never shared externally.</p>
                    </div>
                    <div className="flex gap-3">
                        <button type="submit" disabled={saving} className="btn-primary">
                            {saving ? 'Saving…' : isConfigured ? 'Update Key' : 'Save Key'}
                        </button>
                        {isConfigured && (
                            <button type="button" onClick={handleDelete} className="btn-danger">Remove Key</button>
                        )}
                    </div>
                </form>
                {message && <p className="mt-4 text-sm text-gray-400">{message}</p>}
            </div>

            {/* OTA Updates */}
            <div className="glass-card p-6">
                <p className="section-title">Over-the-Air Updates</p>
                {version && (
                    <div className="mb-4 p-3 rounded-xl bg-black/30 border border-white/5 text-xs font-mono text-gray-400 space-y-1">
                        <p><span className="text-violet-400">commit</span>  {version.commit}</p>
                        {version.message && <p><span className="text-violet-400">message</span> {version.message}</p>}
                        {version.date && <p><span className="text-violet-400">date</span>   {version.date}</p>}
                    </div>
                )}
                <p className="text-xs text-gray-500 mb-4">
                    Pulls the latest code from the configured git repository.
                    Restart the container after an update to apply backend changes.
                    Frontend changes apply automatically on next build.
                </p>
                <button onClick={handleUpdate} disabled={updating} className="btn-primary">
                    {updating ? 'Pulling latest…' : '↑ Check & Pull Update'}
                </button>
                {updateLog && (
                    <div className={`mt-4 p-3 rounded-xl text-xs font-mono border ${updateLog.success ? 'bg-emerald-900/20 border-emerald-500/30 text-emerald-300' : 'bg-red-900/20 border-red-500/30 text-red-300'}`}>
                        <p className="font-semibold mb-1">{updateLog.message}</p>
                        {updateLog.log?.map((line, i) => <p key={i} className="text-gray-400">{line}</p>)}
                    </div>
                )}
            </div>

            {/* How to Get API Key */}
            <div className="glass-card p-6">
                <p className="section-title">Get an OpenAI API Key</p>
                <ol className="list-decimal list-inside space-y-2 text-sm text-gray-400">
                    <li>Visit <a href="https://platform.openai.com/api-keys" target="_blank" rel="noreferrer" className="text-violet-400 hover:underline">platform.openai.com/api-keys</a></li>
                    <li>Sign in or create an account</li>
                    <li>Click "Create new secret key"</li>
                    <li>Copy and paste it above</li>
                </ol>
            </div>
        </div>
    );
}
