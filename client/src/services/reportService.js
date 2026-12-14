import api from './api';

export async function fetchDailyReport(date) {
  const { data } = await api.get('/reports/daily', { params: { date } });
  return data.data.report;
}

export async function fetchMonthToDateReport(date) {
  const { data } = await api.get('/reports/month-to-date', { params: { date } });
  return data.data.report;
}

export async function fetchMonthlyReport(date) {
  const { data } = await api.get('/reports/monthly', { params: { date } });
  return data.data.report;
}
