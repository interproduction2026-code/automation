import React, { useMemo, useState } from 'react';
import { Calendar as CalIcon, CheckCircle2, List, Search } from 'lucide-react';
import { DemoAppointment, DemoStore } from '../lib/demoStore';

type FilterTab = 'all' | 'today' | 'upcoming' | 'pending' | 'confirmed' | 'completed' | 'cancelled';
type ViewMode = 'table' | 'calendar';
type CalendarRange = 'daily' | 'weekly' | 'monthly';

const BADGE_MAP: Record<DemoAppointment['status'], string> = {
  REQUESTED: 'bg-amber-50 text-amber-700 border-amber-200',
  APPROVED: 'bg-teal-50 text-teal-700 border-teal-200',
  RESCHEDULED: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  COMPLETED: 'bg-sky-50 text-sky-700 border-sky-200',
  CANCELLED: 'bg-slate-100 text-slate-600 border-slate-200',
  REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
};

const LABEL_MAP: Record<DemoAppointment['status'], string> = {
  REQUESTED: 'Pending',
  APPROVED: 'Confirmed',
  RESCHEDULED: 'Rescheduled',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
  REJECTED: 'Rejected',
};

export default function DoctorAppointmentsView({
  store,
  setStore,
  onComplete,
  showToast,
}: {
  store: DemoStore;
  setStore: React.Dispatch<React.SetStateAction<DemoStore>>;
  onComplete: (apt: DemoAppointment) => void;
  showToast: (msg: string) => void;
}) {
  const [filter, setFilter] = useState<FilterTab>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [calRange, setCalRange] = useState<CalendarRange>('weekly');
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [rescheduleTarget, setRescheduleTarget] = useState<DemoAppointment | null>(null);
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('');

  const todayStr = new Date().toISOString().slice(0, 10);

  const filtered = useMemo(() => {
    return store.appointments.filter((a) => {
      if (search && !a.patientName.toLowerCase().includes(search.toLowerCase())) return false;
      if (dateFilter && a.preferredDate !== dateFilter) return false;
      if (filter === 'today') return a.preferredDate === todayStr;
      if (filter === 'upcoming') return a.preferredDate >= todayStr && (a.status === 'APPROVED' || a.status === 'REQUESTED' || a.status === 'RESCHEDULED');
      if (filter === 'pending') return a.status === 'REQUESTED';
      if (filter === 'confirmed') return a.status === 'APPROVED' || a.status === 'RESCHEDULED';
      if (filter === 'completed') return a.status === 'COMPLETED';
      if (filter === 'cancelled') return a.status === 'CANCELLED' || a.status === 'REJECTED';
      return true;
    });
  }, [store.appointments, search, dateFilter, filter, todayStr]);

  const calendarGrouped = useMemo(() => {
    const now = new Date();
    const maxDays = calRange === 'daily' ? 1 : calRange === 'weekly' ? 7 : 31;
    const cutoff = new Date(now.getTime() + maxDays * 86400000).toISOString().slice(0, 10);
    const items = filtered.filter((a) => a.preferredDate >= todayStr && a.preferredDate <= cutoff);
    const map = new Map<string, DemoAppointment[]>();
    for (const a of items) {
      const list = map.get(a.preferredDate) || [];
      list.push(a);
      map.set(a.preferredDate, list);
    }
    return Array.from(map.entries()).sort(([d1], [d2]) => d1.localeCompare(d2));
  }, [filtered, calRange, todayStr]);

  const confirmAppointment = (apt: DemoAppointment) => {
    // Double-booking prevention against already confirmed appointments
    const conflict = store.appointments.find(
      (a) =>
        a.id !== apt.id &&
        a.status === 'APPROVED' &&
        a.preferredDate === apt.preferredDate &&
        a.preferredTime.toLowerCase() === apt.preferredTime.toLowerCase()
    );
    if (conflict) {
      showToast(
        `Slot conflict! ${conflict.patientName} is already confirmed on ${apt.preferredDate} at ${apt.preferredTime}.`
      );
      return;
    }

    const msg = `Your appointment has been confirmed!\n\nDoctor: Dr. Jeba Alan\nDate: ${apt.preferredDate}\nTime: ${apt.preferredTime}\n\nThank you for choosing SHINE ARK Dental Clinic.`;

    setStore((prev) => ({
      ...prev,
      appointments: prev.appointments.map((a) =>
        a.id === apt.id ? { ...a, status: 'APPROVED' } : a
      ),
      messages: [
        ...prev.messages,
        {
          id: `msg_conf_${Date.now()}`,
          direction: 'OUTBOUND',
          body: msg,
          timestamp: new Date().toISOString(),
          tag: 'Appointment Confirmed • Dr. Jeba Alan',
          senderType: 'DOCTOR',
        },
      ],
      notifications: [
        {
          id: `notif_${Date.now()}`,
          title: `Appointment confirmed — ${apt.patientName}`,
          message: `${apt.preferredDate} at ${apt.preferredTime} confirmed. Notification sent to WhatsApp Simulator.`,
          isRead: false,
          createdAt: new Date().toISOString(),
        },
        ...prev.notifications,
      ],
    }));
    showToast(`Confirmed! WhatsApp confirmation sent for ${apt.patientName}.`);
  };

  const updateStatus = (
    apt: DemoAppointment,
    status: DemoAppointment['status'],
    notifyTitle: string,
    whatsappBody?: string
  ) => {
    setStore((prev) => ({
      ...prev,
      appointments: prev.appointments.map((a) => (a.id === apt.id ? { ...a, status } : a)),
      messages: whatsappBody
        ? [
            ...prev.messages,
            {
              id: `msg_st_${Date.now()}`,
              direction: 'OUTBOUND',
              body: whatsappBody,
              timestamp: new Date().toISOString(),
              tag: `Appointment ${LABEL_MAP[status]}`,
              senderType: 'SYSTEM',
            },
          ]
        : prev.messages,
      notifications: [
        {
          id: `notif_${Date.now()}`,
          title: notifyTitle,
          message: `${apt.patientName} (${apt.preferredDate} • ${apt.preferredTime})`,
          isRead: false,
          createdAt: new Date().toISOString(),
        },
        ...prev.notifications,
      ],
    }));
    showToast(`${notifyTitle}.`);
  };

  const submitReschedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget || !newDate || !newTime) return;
    const conflict = store.appointments.find(
      (a) =>
        a.id !== rescheduleTarget.id &&
        a.status === 'APPROVED' &&
        a.preferredDate === newDate &&
        a.preferredTime.toLowerCase() === newTime.toLowerCase()
    );
    if (conflict) {
      showToast(`Slot conflict! ${conflict.patientName} is already confirmed at ${newTime}.`);
      return;
    }

    const msg = `Your appointment at SHINE ARK Dental Clinic has been rescheduled.\n\nDoctor: Dr. Jeba Alan\nNew Date: ${newDate}\nNew Time: ${newTime}\n\nPlease reply if you need any further assistance.`;

    setStore((prev) => ({
      ...prev,
      appointments: prev.appointments.map((a) =>
        a.id === rescheduleTarget.id
          ? { ...a, preferredDate: newDate, preferredTime: newTime, status: 'RESCHEDULED' }
          : a
      ),
      messages: [
        ...prev.messages,
        {
          id: `msg_rs_${Date.now()}`,
          direction: 'OUTBOUND',
          body: msg,
          timestamp: new Date().toISOString(),
          tag: 'Appointment Rescheduled',
          senderType: 'DOCTOR',
        },
      ],
      notifications: [
        {
          id: `notif_${Date.now()}`,
          title: `Appointment rescheduled — ${rescheduleTarget.patientName}`,
          message: `Moved to ${newDate} at ${newTime}. Patient notified in simulator.`,
          isRead: false,
          createdAt: new Date().toISOString(),
        },
        ...prev.notifications,
      ],
    }));
    setRescheduleTarget(null);
    showToast(`Rescheduled ${rescheduleTarget.patientName} to ${newDate} at ${newTime}.`);
  };

  const tabs: [FilterTab, string][] = [
    ['all', 'All'],
    ['today', "Today's"],
    ['upcoming', 'Upcoming'],
    ['pending', 'Pending'],
    ['confirmed', 'Confirmed'],
    ['completed', 'Completed'],
    ['cancelled', 'Cancelled'],
  ];

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {tabs.map(([key, label]) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                filter === key
                  ? 'bg-sky-600 text-white border-sky-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border ${
              viewMode === 'table'
                ? 'bg-teal-50 text-teal-700 border-teal-200'
                : 'bg-white text-slate-600 border-slate-200'
            }`}
          >
            <List className="h-3.5 w-3.5" /> Table
          </button>
          <button
            onClick={() => setViewMode('calendar')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border ${
              viewMode === 'calendar'
                ? 'bg-teal-50 text-teal-700 border-teal-200'
                : 'bg-white text-slate-600 border-slate-200'
            }`}
          >
            <CalIcon className="h-3.5 w-3.5" /> Calendar
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by patient name..."
            className="w-full pl-9 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm"
          />
        </div>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm"
        />
        {dateFilter && (
          <button
            onClick={() => setDateFilter('')}
            className="text-xs text-sky-600 hover:underline"
          >
            Clear date
          </button>
        )}
      </div>

      {/* Reschedule Modal / Inline Panel */}
      {rescheduleTarget && (
        <form
          onSubmit={submitReschedule}
          className="bg-indigo-50 border border-indigo-200 rounded-xl p-4 flex flex-wrap items-center gap-3"
        >
          <div className="text-sm font-medium text-indigo-900">
            Reschedule {rescheduleTarget.patientName}:
          </div>
          <input
            type="date"
            required
            value={newDate}
            onChange={(e) => setNewDate(e.target.value)}
            className="border border-indigo-300 bg-white rounded-lg px-2.5 py-1.5 text-sm"
          />
          <input
            required
            value={newTime}
            onChange={(e) => setNewTime(e.target.value)}
            placeholder="e.g. 03:30 PM"
            className="border border-indigo-300 bg-white rounded-lg px-2.5 py-1.5 text-sm w-36"
          />
          <button
            type="submit"
            className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium"
          >
            Save &amp; Notify
          </button>
          <button
            type="button"
            onClick={() => setRescheduleTarget(null)}
            className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 text-xs"
          >
            Cancel
          </button>
        </form>
      )}

      {/* Table View */}
      {viewMode === 'table' ? (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-left text-xs font-medium text-slate-500">
              <tr>
                <th className="px-4 py-3">Patient</th>
                <th className="px-4 py-3">Date &amp; Time</th>
                <th className="px-4 py-3">Reason / Treatment</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-500 text-sm">
                    No appointments match your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/50">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{a.patientName}</div>
                      <div className="text-xs text-slate-500">
                        {a.patientPhone} • ID: <code>{a.patientId}</code>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                      {a.preferredDate} • {a.preferredTime}
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-slate-800">{a.reason}</div>
                      <div className="text-xs text-slate-500">
                        {a.treatmentCategory || 'Consultation'}
                        {a.notes ? ` • ${a.notes}` : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium border ${BADGE_MAP[a.status]}`}
                      >
                        {LABEL_MAP[a.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3 flex flex-wrap gap-1.5">
                      {a.status === 'REQUESTED' && (
                        <>
                          <button
                            onClick={() => confirmAppointment(a)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Confirm
                          </button>
                          <button
                            onClick={() =>
                              updateStatus(
                                a,
                                'REJECTED',
                                `Appointment rejected — ${a.patientName}`,
                                `We’re sorry, ${a.patientName}. Your requested slot (${a.preferredDate} at ${a.preferredTime}) is unavailable. Please message us to pick another time.`
                              )
                            }
                            className="px-2 py-1 rounded-md bg-rose-50 text-rose-700 border border-rose-200 text-xs font-medium"
                          >
                            Reject
                          </button>
                        </>
                      )}
                      {a.status !== 'COMPLETED' && a.status !== 'CANCELLED' && a.status !== 'REJECTED' && (
                        <>
                          <button
                            onClick={() => {
                              setRescheduleTarget(a);
                              setNewDate(a.preferredDate);
                              setNewTime(a.preferredTime);
                            }}
                            className="px-2 py-1 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-medium"
                          >
                            Reschedule
                          </button>
                          <button
                            onClick={() => onComplete(a)}
                            className="px-2 py-1 rounded-md bg-sky-600 hover:bg-sky-700 text-white text-xs font-medium"
                          >
                            Complete
                          </button>
                          <button
                            onClick={() =>
                              updateStatus(
                                a,
                                'CANCELLED',
                                `Appointment cancelled — ${a.patientName}`,
                                `Your appointment at SHINE ARK Dental Clinic on ${a.preferredDate} at ${a.preferredTime} has been cancelled.`
                              )
                            }
                            className="px-2 py-1 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs"
                          >
                            Cancel
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        /* Calendar View */
        <div className="space-y-4">
          <div className="flex gap-2">
            {(['daily', 'weekly', 'monthly'] as CalendarRange[]).map((r) => (
              <button
                key={r}
                onClick={() => setCalRange(r)}
                className={`px-3 py-1 rounded-lg text-xs font-medium border capitalize ${
                  calRange === r
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          {calendarGrouped.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
              No appointments scheduled in this {calRange} window.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {calendarGrouped.map(([date, list]) => (
                <div key={date} className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
                  <div className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2">
                    {date}
                  </div>
                  {list.map((a) => (
                    <div key={a.id} className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900">{a.preferredTime}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${BADGE_MAP[a.status]}`}>
                          {LABEL_MAP[a.status]}
                        </span>
                      </div>
                      <div className="text-sm font-medium text-slate-800 mt-1">{a.patientName}</div>
                      <div className="text-xs text-slate-500">{a.treatmentCategory || a.reason}</div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
