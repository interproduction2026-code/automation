import React, { useMemo, useState } from 'react';
import { Plus, Search, User, X } from 'lucide-react';
import { DemoAppointment, DemoPatient, DemoStore, normalizePhone } from '../lib/demoStore';

const STATUS_BADGE: Record<string, string> = {
  REQUESTED: 'bg-amber-50 text-amber-700 border-amber-200',
  APPROVED: 'bg-teal-50 text-teal-700 border-teal-200',
  RESCHEDULED: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  COMPLETED: 'bg-sky-50 text-sky-700 border-sky-200',
  CANCELLED: 'bg-slate-100 text-slate-600 border-slate-200',
  REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
  NEW: 'bg-sky-50 text-sky-700 border-sky-200',
  EXISTING: 'bg-teal-50 text-teal-700 border-teal-200',
};

export default function PatientMasterView({
  store,
  setStore,
  showToast,
}: {
  store: DemoStore;
  setStore: React.Dispatch<React.SetStateAction<DemoStore>>;
  showToast: (msg: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'NEW' | 'EXISTING'>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ fullName: '', phone: '', email: '' });
  const [notesDraft, setNotesDraft] = useState('');

  const rows = useMemo(() => {
    return store.patients
      .map((p) => {
        const latestApt = store.appointments.find((a) => a.patientId === p.id) || null;
        return { patient: p, latestApt };
      })
      .filter(({ patient, latestApt }) => {
        if (typeFilter !== 'ALL' && patient.status !== typeFilter) return false;
        if (statusFilter !== 'ALL' && (latestApt?.status || 'NONE') !== statusFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          return (
            patient.fullName.toLowerCase().includes(q) ||
            patient.phone.toLowerCase().includes(q) ||
            patient.id.toLowerCase().includes(q)
          );
        }
        return true;
      });
  }, [store.patients, store.appointments, search, typeFilter, statusFilter]);

  const selectedPatient = store.patients.find((p) => p.id === selectedId) || null;
  const selectedAppointments = selectedPatient
    ? store.appointments.filter((a) => a.patientId === selectedPatient.id)
    : [];
  const selectedEscalations = selectedPatient
    ? store.escalations.filter((e) => e.patientId === selectedPatient.id)
    : [];

  const openProfile = (p: DemoPatient) => {
    setSelectedId(p.id);
    setNotesDraft(p.internalNotes || '');
  };

  const addPatient = (e: React.FormEvent) => {
    e.preventDefault();
    const norm = normalizePhone(form.phone);
    if (norm && store.patients.some((p) => normalizePhone(p.phone) === norm)) {
      showToast('A patient with this mobile number already exists.');
      return;
    }
    const pat: DemoPatient = {
      id: `pat_${Date.now()}`,
      fullName: form.fullName.trim(),
      phone: form.phone.trim(),
      email: form.email.trim() || undefined,
      status: 'NEW',
      whatsappOptIn: true,
      createdAt: new Date().toISOString(),
    };
    setStore((prev) => ({ ...prev, patients: [pat, ...prev.patients] }));
    setForm({ fullName: '', phone: '', email: '' });
    setShowAdd(false);
    showToast(`Added patient ${pat.fullName}.`);
  };

  const saveNotes = () => {
    if (!selectedPatient) return;
    setStore((prev) => ({
      ...prev,
      patients: prev.patients.map((p) =>
        p.id === selectedPatient.id ? { ...p, internalNotes: notesDraft } : p
      ),
    }));
    showToast('Internal notes saved.');
  };

  const updateAptStatus = (aptId: string, status: DemoAppointment['status']) => {
    setStore((prev) => ({
      ...prev,
      appointments: prev.appointments.map((a) => (a.id === aptId ? { ...a, status } : a)),
    }));
    showToast(`Appointment status updated to ${status}.`);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, mobile, or patient ID..."
              className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-lg text-sm"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'ALL' | 'NEW' | 'EXISTING')}
            className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium"
          >
            <option value="ALL">All Types</option>
            <option value="NEW">New Patients</option>
            <option value="EXISTING">Existing Patients</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium"
          >
            <option value="ALL">All Statuses</option>
            <option value="REQUESTED">Pending</option>
            <option value="APPROVED">Confirmed</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>

        <button
          onClick={() => setShowAdd((s) => !s)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium"
        >
          <Plus className="h-4 w-4" /> Add Patient
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={addPatient}
          className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-4 gap-3"
        >
          <input
            required
            placeholder="Full name"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="WhatsApp / Mobile"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
          <input
            placeholder="Email (optional)"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-sm font-medium py-2"
          >
            Save Patient
          </button>
        </form>
      )}

      {/* Patient Master Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-left text-xs font-medium text-slate-500">
            <tr>
              <th className="px-4 py-3">Patient Name</th>
              <th className="px-4 py-3">Patient ID</th>
              <th className="px-4 py-3">WhatsApp / Mobile</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Time</th>
              <th className="px-4 py-3">Reason / Treatment</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map(({ patient, latestApt }) => (
              <tr key={patient.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3">
                  <button
                    onClick={() => openProfile(patient)}
                    className="font-semibold text-sky-700 hover:underline text-left"
                  >
                    {patient.fullName}
                  </button>
                </td>
                <td className="px-4 py-3 text-xs text-slate-500 font-mono">{patient.id}</td>
                <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{patient.phone}</td>
                <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                  {latestApt?.preferredDate || '—'}
                </td>
                <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                  {latestApt?.preferredTime || '—'}
                </td>
                <td className="px-4 py-3 text-slate-700">
                  {latestApt?.treatmentCategory || latestApt?.reason || '—'}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-medium border ${STATUS_BADGE[patient.status]}`}
                  >
                    {patient.status}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {latestApt ? (
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-medium border ${STATUS_BADGE[latestApt.status] || 'bg-slate-100 text-slate-600 border-slate-200'}`}
                    >
                      {latestApt.status}
                    </span>
                  ) : (
                    <span className="text-xs text-slate-400">No Booking</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => openProfile(patient)}
                    className="px-2.5 py-1 rounded-md border border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100 text-xs font-medium whitespace-nowrap"
                  >
                    View Details
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Patient Profile Modal */}
      {selectedPatient && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center">
                  <User className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    {selectedPatient.fullName}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {selectedPatient.phone} • ID: <code>{selectedPatient.id}</code> •{' '}
                    {selectedPatient.status}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedId(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                Appointment History ({selectedAppointments.length})
              </h3>
              {selectedAppointments.length === 0 ? (
                <p className="text-xs text-slate-500">No appointments yet.</p>
              ) : (
                <div className="space-y-2">
                  {selectedAppointments.map((a) => (
                    <div
                      key={a.id}
                      className="rounded-lg border border-slate-200 bg-slate-50 p-3 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div>
                        <div className="text-sm font-medium text-slate-900">
                          {a.preferredDate} • {a.preferredTime}
                        </div>
                        <div className="text-xs text-slate-500">{a.reason}</div>
                      </div>
                      <select
                        value={a.status}
                        onChange={(e) =>
                          updateAptStatus(a.id, e.target.value as DemoAppointment['status'])
                        }
                        className="text-xs border border-slate-300 rounded-md px-2 py-1 bg-white"
                      >
                        <option value="REQUESTED">Pending</option>
                        <option value="APPROVED">Confirmed</option>
                        <option value="RESCHEDULED">Rescheduled</option>
                        <option value="COMPLETED">Completed</option>
                        <option value="CANCELLED">Cancelled</option>
                      </select>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                Previous Queries &amp; Doctor Reviews ({selectedEscalations.length})
              </h3>
              {selectedEscalations.length === 0 ? (
                <p className="text-xs text-slate-500">No escalated queries recorded.</p>
              ) : (
                <div className="space-y-2">
                  {selectedEscalations.map((esc) => (
                    <div key={esc.id} className="rounded-lg border border-amber-200 bg-amber-50/50 p-3 text-xs">
                      <div className="font-medium text-slate-900">{esc.originalQuestion}</div>
                      {esc.doctorResponse && (
                        <div className="mt-1 text-teal-800">
                          <strong>Dr. Jeba Alan:</strong> {esc.doctorResponse}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                Internal Clinic Notes (Private — Separate from AI)
              </h3>
              <textarea
                rows={3}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                placeholder="Add internal doctor or staff notes..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                onClick={saveNotes}
                className="mt-2 px-4 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium"
              >
                Save Internal Notes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
