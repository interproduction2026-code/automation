import React, { useState } from 'react';
import { CheckCircle2, Send, Stethoscope, UserCheck } from 'lucide-react';
import { DemoStore } from '../lib/demoStore';
import {
  EscalationStatus,
  formatDoctorVerifiedReply,
} from '../services/EscalationService';

type DoctorSection = 'all' | 'pending' | 'completed';

const STATUS_BADGE: Record<EscalationStatus, string> = {
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  REVIEWING: 'bg-sky-50 text-sky-700 border-sky-200',
  RESPONDED: 'bg-teal-50 text-teal-700 border-teal-200',
  COMPLETED: 'bg-slate-100 text-slate-700 border-slate-200',
};

export default function DoctorDashboardView({
  store,
  setStore,
  showToast,
}: {
  store: DemoStore;
  setStore: React.Dispatch<React.SetStateAction<DemoStore>>;
  showToast: (msg: string) => void;
}) {
  const [section, setSection] = useState<DoctorSection>('all');
  const [selectedId, setSelectedId] = useState<string | null>(store.escalations[0]?.id || null);
  const [replyText, setReplyText] = useState('');

  const filtered = store.escalations.filter((e) => {
    if (section === 'pending') return e.status === 'PENDING' || e.status === 'REVIEWING';
    if (section === 'completed') return e.status === 'COMPLETED';
    return true;
  });

  const active = store.escalations.find((e) => e.id === selectedId) || filtered[0] || null;

  const updateStatus = (id: string, status: EscalationStatus) => {
    setStore((prev) => ({
      ...prev,
      escalations: prev.escalations.map((e) => (e.id === id ? { ...e, status } : e)),
    }));
    showToast(`Escalation status updated to ${status}.`);
  };

  const sendDoctorReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!active || !replyText.trim()) return;
    const formatted = formatDoctorVerifiedReply(replyText);

    setStore((prev) => ({
      ...prev,
      escalations: prev.escalations.map((item) =>
        item.id === active.id
          ? {
              ...item,
              status: 'RESPONDED',
              doctorResponse: replyText.trim(),
              respondedAt: new Date().toISOString(),
            }
          : item
      ),
      messages: [
        ...prev.messages,
        {
          id: `msg_doc_${Date.now()}`,
          direction: 'OUTBOUND',
          body: formatted,
          timestamp: new Date().toISOString(),
          tag: 'Verified Doctor Response • Dr. Jeba Alan',
          senderType: 'DOCTOR',
        },
      ],
      notifications: [
        {
          id: `notif_doc_${Date.now()}`,
          title: `Dr. Jeba Alan responded to ${active.patientName}`,
          message: 'Verified doctor reply sent to the simulated WhatsApp conversation.',
          isRead: false,
          createdAt: new Date().toISOString(),
        },
        ...prev.notifications,
      ],
    }));

    setReplyText('');
    showToast('Verified response from Dr. Jeba Alan sent to WhatsApp Simulator!');
  };

  const pendingCount = store.escalations.filter(
    (e) => e.status === 'PENDING' || e.status === 'REVIEWING'
  ).length;
  const completedCount = store.escalations.filter((e) => e.status === 'COMPLETED').length;

  return (
    <div className="space-y-6">
      {/* Doctor Profile Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="h-12 w-12 rounded-xl bg-teal-600 text-white flex items-center justify-center">
            <Stethoscope className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900">Dr. Jeba</h2>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-teal-50 text-teal-700 border border-teal-200">
                <UserCheck className="h-3 w-3" /> Verified Doctor Profile
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Dr. Jeba Alan • SHINE ARK Dental Clinic • AI Escalations &amp; Patient Queries
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          {([
            ['all', `All (${store.escalations.length})`],
            ['pending', `Pending (${pendingCount})`],
            ['completed', `Completed (${completedCount})`],
          ] as [DoctorSection, string][]).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setSection(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                section === key
                  ? 'bg-sky-50 text-sky-700 border-sky-200'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Escalations Split View */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="p-5 text-sm text-slate-500">No escalations in this view.</div>
          ) : (
            filtered.map((item) => (
              <button
                key={item.id}
                onClick={() => setSelectedId(item.id)}
                className={`w-full text-left p-4 transition hover:bg-slate-50 ${
                  active?.id === item.id ? 'bg-sky-50' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-sm font-semibold text-slate-900 truncate">
                    {item.patientName}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${STATUS_BADGE[item.status]}`}
                  >
                    {item.status}
                  </span>
                </div>
                <div className="text-xs text-slate-600 line-clamp-2">{item.originalQuestion}</div>
                <div className="text-[11px] text-slate-400 mt-1">
                  {new Date(item.createdAt).toLocaleString()}
                </div>
              </button>
            ))
          )}
        </div>

        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          {!active ? (
            <div className="text-sm text-slate-500">Select an escalation request to review.</div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">{active.patientName}</h3>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {active.patientPhone} • Patient ID: <code>{active.patientId}</code> •{' '}
                    {new Date(active.createdAt).toLocaleString()}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={active.status}
                    onChange={(e) => updateStatus(active.id, e.target.value as EscalationStatus)}
                    className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                  >
                    <option value="PENDING">Pending</option>
                    <option value="REVIEWING">Reviewing</option>
                    <option value="RESPONDED">Responded</option>
                    <option value="COMPLETED">Completed</option>
                  </select>
                  {active.status !== 'COMPLETED' && (
                    <button
                      onClick={() => updateStatus(active.id, 'COMPLETED')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-medium"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Complete
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="rounded-lg bg-amber-50/70 border border-amber-200 p-3">
                  <div className="text-[11px] font-semibold text-amber-800 uppercase mb-1">
                    Escalation Reason
                  </div>
                  <div className="text-xs text-slate-800">{active.reason}</div>
                </div>
                <div className="rounded-lg bg-sky-50/70 border border-sky-200 p-3">
                  <div className="text-[11px] font-semibold text-sky-800 uppercase mb-1">
                    AI Summary (DEMO)
                  </div>
                  <div className="text-xs text-slate-800">{active.aiSummary}</div>
                </div>
              </div>

              <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                <div className="text-[11px] font-semibold text-slate-600 uppercase mb-1">
                  Original Patient Question
                </div>
                <div className="text-sm text-slate-900">{active.originalQuestion}</div>
              </div>

              {active.doctorResponse && (
                <div className="rounded-lg bg-teal-50 border border-teal-200 p-3">
                  <div className="text-[11px] font-semibold text-teal-800 uppercase mb-1">
                    Verified Doctor Response — Dr. Jeba Alan
                  </div>
                  <div className="text-sm text-teal-950">{active.doctorResponse}</div>
                </div>
              )}

              <form onSubmit={sendDoctorReply} className="space-y-2.5 pt-2 border-t border-slate-100">
                <label className="block text-xs font-semibold text-slate-700">
                  Send Verified Response as Dr. Jeba Alan (delivers to WhatsApp Simulator)
                </label>
                <textarea
                  rows={3}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Type your clinical response for the patient..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium"
                >
                  <Send className="h-4 w-4" /> Send Verified Doctor Reply
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
