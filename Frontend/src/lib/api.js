import axios from 'axios';

// Hardcoded Render URL so Vercel cannot ignore it
const api = axios.create({ 
  baseURL: 'https://fullstack7-backend.onrender.com/api',
  withCredentials: true // 👈 Added this line to fix the CORS/Network Error
});

api.interceptors.request.use((cfg) => {
  const t = localStorage.getItem('token');
  if (t) cfg.headers.Authorization = 'Bearer ' + t;
  return cfg;
});

export default api;

// ─── Upload a single file with real progress tracking ───
export const uploadWithProgress = (file, onProgress) => {
  const fd = new FormData();
  fd.append('file', file);
  return api.post('/uploads', fd, {
    onUploadProgress: (e) => {
      if (e.total && onProgress) {
        onProgress(Math.round((e.loaded * 100) / e.total));
      }
    },
  });
};

// ─── Upload a block with file + metadata in one shot ───
export const createBlockWithFile = async ({ file, type, title, capability, component, tags, project }, onProgress) => {
  let fileUrl, fileMeta;
  if (file) {
    const up = await uploadWithProgress(file, onProgress);
    fileUrl = up.data.url;
    fileMeta = up.data;
  }
  const payload = {
    type, title, project: project || null,
    capability: capability || '',
    component: component || '',
    tags: tags || [],
    fileUrl, fileMeta,
  };
  const { data } = await api.post('/blocks', payload);
  return data;
};