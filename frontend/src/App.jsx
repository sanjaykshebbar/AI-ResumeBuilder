import React from 'react';
import { BrowserRouter as Router, Routes, Route, NavLink } from 'react-router-dom';
import Settings from './components/Settings';
import ResumeForm from './components/ResumeForm';

function App() {
    return (
        <Router>
            <div className="min-h-screen">
                {/* Nav */}
                <nav className="sticky top-0 z-50 border-b border-white/10 bg-[#0f1117]/80 backdrop-blur-xl">
                    <div className="max-w-6xl mx-auto px-6 flex items-center h-16 gap-8">
                        <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-900/40">
                                <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25z" />
                                </svg>
                            </div>
                            <span className="font-bold text-white text-lg tracking-tight">ResumeAI</span>
                        </div>
                        <div className="flex gap-1">
                            <NavLink to="/" end className={({ isActive }) =>
                                `px-4 py-2 rounded-lg text-sm font-medium transition-all ${isActive ? 'bg-violet-600/20 text-violet-300' : 'text-gray-400 hover:text-gray-200 hover:bg-white/5'}`
                            }>
                                Editor
                            </NavLink>
                            <NavLink to="/settings" className={({ isActive }) =>
                                `px-4 py-2 rounded-lg text-sm font-medium transition-all ${isActive ? 'bg-violet-600/20 text-violet-300' : 'text-gray-400 hover:text-gray-200 hover:bg-white/5'}`
                            }>
                                Settings
                            </NavLink>
                        </div>
                    </div>
                </nav>

                <main className="max-w-6xl mx-auto px-6 py-10">
                    <Routes>
                        <Route path="/" element={<ResumeForm />} />
                        <Route path="/settings" element={<Settings />} />
                    </Routes>
                </main>
            </div>
        </Router>
    );
}

export default App;
