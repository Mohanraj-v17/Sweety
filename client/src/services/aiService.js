import api from './api';

export async function parseNaturalReading(text) {
  const { data } = await api.post('/ai/parse-reading', { text });
  return data.data.parsed;
}

export async function askGlucoseAssistant(
  question,
  patientId = null,
  history = []
) {
  const payload = { question };
  if (patientId) payload.patientId = patientId;
  if (Array.isArray(history) && history.length > 0) {
    payload.history = history.slice(-4);
  }
  const { data } = await api.post('/ai/ask', payload);
  return data.data;
}
