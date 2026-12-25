import api from './api';

export async function login(credentials) {
  const { data } = await api.post('/auth/login', credentials);
  return data.data;
}

export async function register(payload) {
  const { data } = await api.post('/auth/register', payload);
  return data.data;
}

export async function getMe() {
  const { data } = await api.get('/auth/me');
  return data.data.user;
}

export async function updateProfile(payload) {
  const { data } = await api.put('/auth/me', payload);
  return data.data.user;
}

export async function changePassword(payload) {
  const { data } = await api.put('/auth/password', payload);
  return data;
}

export async function fetchDoctors() {
  const { data } = await api.get('/auth/doctors');
  return data.data.doctors;
}

export async function fetchCareNotes() {
  const { data } = await api.get('/auth/care-notes');
  return data.data.notes;
}
