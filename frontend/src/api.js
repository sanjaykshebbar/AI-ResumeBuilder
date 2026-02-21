import axios from 'axios';

const api = axios.create({
    baseURL: 'http://localhost:8000',
    headers: {
        'Content-Type': 'application/json',
    },
    // Long timeout for AI optimization (many concurrent OpenAI calls can still take ~30-60s)
    timeout: 120000,  // 2 minutes
});

export default api;
