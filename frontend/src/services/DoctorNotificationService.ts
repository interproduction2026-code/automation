export interface DoctorNotification {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export function createDoctorEscalationNotification(
  patientName: string,
  reason: string,
  isEmergency = false
): DoctorNotification {
  return {
    id: `notif_${Date.now()}`,
    title: isEmergency
      ? `URGENT: Emergency Concern — ${patientName}`
      : `Doctor Escalation — ${patientName}`,
    message: `${reason} Forwarded to Dr. Jeba Alan's Doctor Dashboard.`,
    isRead: false,
    createdAt: new Date().toISOString(),
  };
}
