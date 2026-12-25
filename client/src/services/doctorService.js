import api from './api';

export async function fetchDoctorPatients() {
  const { data } = await api.get('/doctor/patients');
  return data.data.patients;
}

export async function fetchPatientReports(patientId, date) {
  const { data } = await api.get(`/doctor/patients/${patientId}/reports`, {
    params: { date },
  });
  return data.data;
}

export async function fetchDoctorReminders() {
  const { data } = await api.get('/doctor/reminders');
  return data.data.reminders;
}

export async function triggerDoctorReminderRun(date) {
  const { data } = await api.post('/doctor/reminders/run', null, {
    params: { date },
  });
  return data.data;
}

export async function sendPatientCareNote(patientId, message) {
  const { data } = await api.post(`/doctor/patients/${patientId}/notes`, {
    message,
  });
  return data.data.note;
}

export async function updatePatientTargets(patientId, targets) {
  const { data } = await api.put(
    `/doctor/patients/${patientId}/targets`,
    targets
  );
  return data.data.targets;
}
