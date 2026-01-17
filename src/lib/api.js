import axios from 'axios';

const apiClient = axios.create({
    baseURL: process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000', 
    withCredentials: true, 
});


apiClient.interceptors.response.use(
    (response) => response, 
    (error) => {

        if (error.response && error.response.status === 401) {
        }
        return Promise.reject(error); 
    }
);


export default apiClient;