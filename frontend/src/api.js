import axios from 'axios';

const api = axios.create({
    baseURL: 'http://localhost:8000', // In production, this should be configurable
    headers: {
        'Content-Type': 'application/json',
    },
});

export default api;
