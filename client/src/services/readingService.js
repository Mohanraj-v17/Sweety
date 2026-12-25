import api from './api';

export async function fetchReadings(params = {}) {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
  );
  const { data } = await api.get('/readings', { params: cleanParams });
  return data.data.readings;
}

export async function fetchPaginatedReadings(params = {}) {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
  );
  const { data } = await api.get('/readings', { params: cleanParams });
  return {
    readings: data.data.readings,
    pagination: data.data.pagination,
  };
}

export async function createReading(payload) {
  const { data } = await api.post('/readings', payload);
  return data.data.reading;
}

export async function updateReading(id, payload) {
  const { data } = await api.put(`/readings/${id}`, payload);
  return data.data.reading;
}

export async function deleteReading(id) {
  const { data } = await api.delete(`/readings/${id}`);
  return data;
}

export async function importReadingsBulk(readings) {
  const { data } = await api.post('/readings/import', { readings });
  return data.data;
}
