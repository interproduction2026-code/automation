import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bell,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Send,
  Trash2,
  Workflow,
} from 'lucide-react';
import { CustomerRecord } from '../data/crmDemoData';
import { DemoStore } from '../lib/demoStore';
import {
  ADVANCED_STORAGE_KEYS,
  ExecutionLogEntry,
  INITIAL_WAITLIST,
  INITIAL_WORKFLOWS,
  LANGUAGE_TEMPLATES,
  MessageLanguage,
  VisualWorkflow,
  WaitlistEntry,
  analyzeFeedback,
  buildMorningReport,
  detectSmartReply,
  findInactiveCustomers,
} from '../services/AdvancedAutomationService';

type SectionTab = 'automations' | 'builder' | 'logs';

export default function AutomationControlCentreView({
  store,
  setStore,
  customers,
  activeCampaignsCount,
  showToast,
}: {
  store: DemoStore;
  setStore: React.Dispatch<React.SetStateAction<DemoStore>>;
  customers: CustomerRecord[];
  activeCampaignsCount: number;
  showToast: (msg: string) => void;
}) {
  const [section, setSection] = useState<SectionTab>('automations');
  const [paused, setPaused] = useState<boolean>(() => localStorage.getItem(ADVANCED_STORAGE_KEYS.paused) === 'true');
  const [waitlist, setWaitlist] = useState<WaitlistEntry[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(ADVANCED_STORAGE_KEYS.waitlist) || '') || INITIAL_WAITLIST;
    } catch {
      return INITIAL_WAITLIST;
    }
  });
  const [workflows, setWorkflows] = useState<VisualWorkflow[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(ADVANCED_STORAGE_KEYS.workflows) || '') || INITIAL_WORKFLOWS;
    } catch {
      return INITIAL_WORKFLOWS;
    }
  });
  const [logs, setLogs] = useState<ExecutionLogEntry[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(ADVANCED_STORAGE_KEYS.logs) || '') || [];
    } catch {
      return [];
    }
  });

  const [inactiveDays, setInactiveDays] = useState(90);
  const [language, setLanguage] = useState<MessageLanguage>('English');
  const [smartReplyInput, setSmartReplyInput] = useState('CONFIRM');
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [newWf, setNewWf] = useState({ name: '', trigger: 'Appointment Created', condition: 'Opted-in customer', delay: 'Immediate', action: 'Send WhatsApp reminder' });

  useEffect(() => localStorage.setItem(ADVANCED_STORAGE_KEYS.paused, String(paused)), [paused]);
  useEffect(() => localStorage.setItem(ADVANCED_STORAGE_KEYS.waitlist, JSON.stringify(waitlist)), [waitlist]);
  useEffect(() => localStorage.setItem(ADVANCED_STORAGE_KEYS.workflows, JSON.stringify(workflows)), [workflows]);
  useEffect(() => localStorage.setItem(ADVANCED_STORAGE_KEYS.logs, JSON.stringify(logs)), [logs]);

  const addLog = (entry: Omit<ExecutionLogEntry, 'id' | 'timestamp'>) => {
    setLogs((prev) => [{ ...entry, id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`, timestamp: new Date().toISOString() }, ...prev]);
  };

  const pushSimulatorMessage = (tag: string, body: string) => {
    setStore((prev) => ({
      ...prev,
      messages: [
        ...prev.messages,
        { id: `adv_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`, direction: 'OUTBOUND', body, timestamp: new Date().toISOString(), tag, senderType: 'SYSTEM' },
      ],
    }));
  };

  const guardPaused = () => {
    if (paused) {
      showToast('Automations are PAUSED. Click Resume All first.');
      return true;
    }
    return false;
  };

  // 1 & 7. Smart Waiting List & Cancelled Slot Recovery
  const runSlotRecovery = () => {
    if (guardPaused()) return;
    const eligible = waitlist.filter((w) => w.optedIn && !w.notified);
    if (eligible.length === 0) {
      showToast('No unnotified opted-in waiting-list customers available.');
      return;
    }
    const target = eligible[0];
    const body = LANGUAGE_TEMPLATES[target.language].slotOpen
      .replace('{{name}}', target.customerName)
      .replace('{{time}}', target.preferredTime);
    pushSimulatorMessage(`DEMO • Slot Recovery (${target.language}) → ${target.customerName}`, body);
    setWaitlist((prev) => prev.map((w) => (w.id === target.id ? { ...w, notified: true } : w)));
    addLog({ automationName: 'Slot Recovery / Waitlist', recipient: target.customerName, status: 'SUCCESS', attempts: 1, maxRetries: 3, message: `Notified for ${target.preferredTime} (${target.language}).` });
    showToast(`Notified ${target.customerName} in WhatsApp Simulator!`);
  };

  // 2. Inactive Customer Recovery
  const runInactiveRecovery = () => {
    if (guardPaused()) return;
    const inactive = findInactiveCustomers(customers, inactiveDays).slice(0, 2);
    if (inactive.length === 0) {
      showToast(`No customers inactive for > ${inactiveDays} days.`);
      return;
    }
    inactive.forEach((c) => {
      const body = LANGUAGE_TEMPLATES[language].checkup.replace('{{name}}', c.fullName);
      pushSimulatorMessage(`DEMO • Inactive Recovery (${language}) → ${c.fullName}`, body);
      addLog({ automationName: 'Inactive Customer Recovery', recipient: c.fullName, status: 'SUCCESS', attempts: 1, maxRetries: 3, message: `Last visit: ${c.lastVisit}.` });
    });
    showToast(`Sent ${inactive.length} recovery invite(s) in ${language}.`);
  };

  // 3. Smart Reply Automation
  const testSmartReply = () => {
    if (guardPaused()) return;
    const intent = detectSmartReply(smartReplyInput);
    const body =
      intent === 'CONFIRM'
        ? 'Smart Reply Detected: CONFIRM ✅\nAppointment status updated to Confirmed (DEMO).'
        : intent === 'CANCEL'
        ? 'Smart Reply Detected: CANCEL ❌\nAppointment cancelled. Slot Recovery queued for waiting list (DEMO).'
        : intent === 'RESCHEDULE'
        ? 'Smart Reply Detected: RESCHEDULE 📅\nOur clinic team will share available slots shortly (DEMO).'
        : 'No CONFIRM / CANCEL / RESCHEDULE keyword detected.';
    pushSimulatorMessage(`DEMO • Smart Reply (${intent})`, body);
    addLog({ automationName: 'Smart Reply Automation', recipient: 'Patient Simulator', status: 'SUCCESS', attempts: 1, maxRetries: 3, message: `Detected: ${intent}` });
    showToast(`Smart Reply executed: ${intent}`);
  };

  // 4. Follow-up Escalation
  const runFollowUpEscalation = () => {
    if (guardPaused()) return;
    const pendingSteps = store.followUps.flatMap((f) =>
      f.steps.filter((s) => s.status === 'PENDING' || s.status === 'SENT').map((s) => ({ patient: f.patientName, step: s.label }))
    );
    const taskCount = pendingSteps.length;
    setStore((prev) => ({
      ...prev,
      notifications: [
        {
          id: `notif_esc_${Date.now()}`,
          title: `Follow-up Escalation (${taskCount} unanswered)`,
          message: taskCount > 0 ? `Staff task created for ${pendingSteps[0].patient} (${pendingSteps[0].step}).` : 'No overdue follow-ups found.',
          isRead: false,
          createdAt: new Date().toISOString(),
        },
        ...prev.notifications,
      ],
    }));
    addLog({ automationName: 'Follow-up Escalation', recipient: 'Clinic Staff', status: 'SUCCESS', attempts: 1, maxRetries: 3, message: `Created task for ${taskCount} open follow-up(s).` });
    showToast(`Staff escalation task created (${taskCount} open follow-ups).`);
  };

  // 5. Daily Morning Report
  const generateMorningReport = () => {
    const report = buildMorningReport({
      patientsCount: store.patients.length,
      customersCount: customers.length,
      appointments: store.appointments,
      followUps: store.followUps,
      escalationsCount: store.escalations.filter((e) => e.status === 'PENDING').length,
      activeAutomations: activeCampaignsCount + workflows.filter((w) => w.enabled).length,
    });
    pushSimulatorMessage('DEMO • Daily Morning Clinic Report', report);
    addLog({ automationName: 'Daily Morning Report', recipient: 'Administrator', status: 'SUCCESS', attempts: 1, maxRetries: 3, message: 'Summary posted to simulator.' });
    showToast('Daily Morning Report generated!');
  };

  // 8. Feedback-Based Automation
  const submitFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (guardPaused()) return;
    const sentiment = analyzeFeedback(feedbackText, feedbackRating);
    if (sentiment === 'NEGATIVE') {
      setStore((prev) => ({
        ...prev,
        notifications: [
          {
            id: `notif_fb_${Date.now()}`,
            title: `Negative Feedback Alert (${feedbackRating}/5)`,
            message: feedbackText || 'Customer submitted negative feedback.',
            isRead: false,
            createdAt: new Date().toISOString(),
          },
          ...prev.notifications,
        ],
      }));
      addLog({ automationName: 'Feedback Router', recipient: 'Administrator', status: 'SUCCESS', attempts: 1, maxRetries: 3, message: `Negative feedback (${feedbackRating}/5) escalated.` });
      showToast('Negative feedback routed to Administrator alerts.');
    } else {
      const body = LANGUAGE_TEMPLATES[language].review.replace('{{name}}', 'Valued Patient');
      pushSimulatorMessage(`DEMO • Review Request (${language})`, body);
      addLog({ automationName: 'Feedback Router', recipient: 'Happy Customer', status: 'SUCCESS', attempts: 1, maxRetries: 3, message: `Positive feedback (${feedbackRating}/5) — review requested.` });
      showToast('Positive feedback! Review request sent to simulator.');
    }
    setFeedbackText('');
  };

  // 10. Simulate failure & retry
  const simulateFailure = () => {
    addLog({
      automationName: 'Appointment Reminder',
      recipient: 'Arjun Subramanian',
      status: 'FAILED',
      attempts: 1,
      maxRetries: 3,
      message: 'Simulated temporary gateway timeout (DEMO).',
    });
    showToast('Simulated failed execution logged. Click Retry to recover.');
  };

  const retryLog = (id: string) => {
    setLogs((prev) =>
      prev.map((l) =>
        l.id === id ? { ...l, status: 'SUCCESS', attempts: l.attempts + 1, message: 'Recovered successfully on retry (DEMO).' } : l
      )
    );
    showToast('Retry succeeded!');
  };

  const failedCount = logs.filter((l) => l.status === 'FAILED').length;
  const successCount = logs.filter((l) => l.status === 'SUCCESS').length;

  return (
    <div className="space-y-5">
      {/* Control Centre Header + KPIs */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Automation Control Centre</h2>
          <p className="text-xs text-slate-500">
            Advanced DEMO MODE engine — Waiting List, Inactive Recovery, Smart Replies, Reports, Feedback &amp; Visual Builder.
          </p>
        </div>
        <button
          onClick={() => {
            setPaused((p) => !p);
            showToast(!paused ? 'All advanced automations PAUSED.' : 'All advanced automations RESUMED.');
          }}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition ${
            paused ? 'bg-teal-600 hover:bg-teal-700 text-white' : 'bg-amber-50 text-amber-800 border border-amber-300 hover:bg-amber-100'
          }`}
        >
          {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          {paused ? 'Resume All' : 'Pause All'}
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: 'Active Automations', value: activeCampaignsCount + workflows.filter((w) => w.enabled).length, cls: 'text-teal-700' },
          { label: 'Waitlist Customers', value: waitlist.filter((w) => !w.notified).length, cls: 'text-sky-700' },
          { label: 'Generated Logs', value: successCount, cls: 'text-slate-900' },
          { label: 'Failed Executions', value: failedCount, cls: failedCount > 0 ? 'text-rose-600' : 'text-slate-500' },
          { label: 'Visual Workflows', value: workflows.length, cls: 'text-indigo-700' },
        ].map((k) => (
          <div key={k.label} className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-[11px] text-slate-500">{k.label}</div>
            <div className={`text-2xl font-semibold mt-1 ${k.cls}`}>{k.value}</div>
          </div>
        ))}
      </div>

      {/* Section Tabs */}
      <div className="flex gap-2">
        {([
          ['automations', 'Smart Automations', Activity],
          ['builder', 'Visual Workflow Builder', Workflow],
          ['logs', `Execution Logs (${logs.length})`, AlertTriangle],
        ] as [SectionTab, string, React.ComponentType<{ className?: string }>][]).map(([key, label, Icon]) => (
          <button
            key={key}
            onClick={() => setSection(key)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border ${
              section === key ? 'bg-sky-600 text-white border-sky-600' : 'bg-white text-slate-600 border-slate-200'
            }`}
          >
            <Icon className="h-3.5 w-3.5" /> {label}
          </button>
        ))}
      </div>

      {section === 'automations' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Language Selector */}
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs font-semibold text-slate-700">
              Active Messaging Language (English / Tamil / Tanglish)
            </div>
            <div className="flex gap-2">
              {(['English', 'Tamil', 'Tanglish'] as MessageLanguage[]).map((lang) => (
                <button
                  key={lang}
                  onClick={() => setLanguage(lang)}
                  className={`px-3 py-1 rounded-full text-xs font-medium border ${
                    language === lang ? 'bg-teal-600 text-white border-teal-600' : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">1. Waiting List &amp; Cancelled Slot Recovery</h3>
            <p className="text-xs text-slate-500">Notifies the next opted-in waiting-list customer (respects opt-out automatically).</p>
            <button onClick={runSlotRecovery} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-600 text-white text-xs font-medium">
              <Send className="h-3.5 w-3.5" /> Notify Next Waitlist Customer
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">2. Inactive Customer Recovery</h3>
            <div className="flex items-center gap-2 text-xs">
              <span>Inactive for &gt;</span>
              <input type="number" value={inactiveDays} onChange={(e) => setInactiveDays(Number(e.target.value) || 30)} className="w-20 border border-slate-300 rounded px-2 py-1" />
              <span>days</span>
            </div>
            <button onClick={runInactiveRecovery} className="px-3.5 py-2 rounded-lg bg-teal-600 text-white text-xs font-medium">
              Send {language} Recovery Invites
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">3. Smart Reply Automation</h3>
            <div className="flex gap-2">
              <input value={smartReplyInput} onChange={(e) => setSmartReplyInput(e.target.value)} className="flex-1 border border-slate-300 rounded-lg px-3 py-1.5 text-sm" />
              <button onClick={testSmartReply} className="px-3.5 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-medium">
                Simulate Reply
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">4. Follow-up Escalation &amp; 5. Morning Report</h3>
            <div className="flex flex-wrap gap-2">
              <button onClick={runFollowUpEscalation} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-50 border border-amber-300 text-amber-800 text-xs font-medium">
                <Bell className="h-3.5 w-3.5" /> Escalate Unanswered Follow-ups
              </button>
              <button onClick={generateMorningReport} className="px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium">
                Generate Daily Morning Report
              </button>
            </div>
          </div>

          <form onSubmit={submitFeedback} className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">8. Feedback-Based Automation Router</h3>
            <div className="flex flex-wrap gap-3 items-center">
              <select value={feedbackRating} onChange={(e) => setFeedbackRating(Number(e.target.value))} className="border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <option value={5}>5 ★ Positive</option>
                <option value={4}>4 ★ Good</option>
                <option value={3}>3 ★ Neutral</option>
                <option value={2}>2 ★ Poor</option>
                <option value={1}>1 ★ Urgent Issue</option>
              </select>
              <input value={feedbackText} onChange={(e) => setFeedbackText(e.target.value)} placeholder="Type customer feedback message..." className="flex-1 min-w-[220px] border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              <button type="submit" className="px-4 py-2 rounded-lg bg-teal-600 text-white text-xs font-medium">
                Route Feedback
              </button>
            </div>
          </form>
        </div>
      )}

      {section === 'builder' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-6 gap-2 text-xs">
            <input placeholder="Workflow Name" value={newWf.name} onChange={(e) => setNewWf({ ...newWf, name: e.target.value })} className="border border-slate-300 rounded-lg px-2.5 py-2" />
            <input placeholder="Trigger" value={newWf.trigger} onChange={(e) => setNewWf({ ...newWf, trigger: e.target.value })} className="border border-slate-300 rounded-lg px-2.5 py-2" />
            <input placeholder="Condition" value={newWf.condition} onChange={(e) => setNewWf({ ...newWf, condition: e.target.value })} className="border border-slate-300 rounded-lg px-2.5 py-2" />
            <input placeholder="Delay" value={newWf.delay} onChange={(e) => setNewWf({ ...newWf, delay: e.target.value })} className="border border-slate-300 rounded-lg px-2.5 py-2" />
            <input placeholder="Action" value={newWf.action} onChange={(e) => setNewWf({ ...newWf, action: e.target.value })} className="border border-slate-300 rounded-lg px-2.5 py-2" />
            <button
              onClick={() => {
                if (!newWf.name.trim()) return;
                setWorkflows((prev) => [{ ...newWf, id: `wf_${Date.now()}`, enabled: true }, ...prev]);
                setNewWf({ name: '', trigger: 'Appointment Created', condition: 'Opted-in customer', delay: 'Immediate', action: 'Send WhatsApp reminder' });
                showToast('Visual workflow created.');
              }}
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-sky-600 text-white font-medium px-3 py-2"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </div>

          {workflows.map((wf) => (
            <div key={wf.id} className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-900">{wf.name}</span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setWorkflows((prev) => prev.map((w) => (w.id === wf.id ? { ...w, enabled: !w.enabled } : w)))}
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${wf.enabled ? 'bg-teal-50 text-teal-700 border-teal-200' : 'bg-slate-100 text-slate-500 border-slate-200'}`}
                  >
                    {wf.enabled ? 'Active' : 'Paused'}
                  </button>
                  <button onClick={() => setWorkflows((prev) => prev.filter((w) => w.id !== wf.id))} className="text-rose-500 p-1">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-3 py-1.5 rounded-lg bg-sky-50 border border-sky-200 text-sky-800"><strong>Trigger:</strong> {wf.trigger}</span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                <span className="px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800"><strong>Condition:</strong> {wf.condition}</span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                <span className="px-3 py-1.5 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-800"><strong>Delay:</strong> {wf.delay}</span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                <span className="px-3 py-1.5 rounded-lg bg-teal-50 border border-teal-200 text-teal-800"><strong>Action:</strong> {wf.action}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {section === 'logs' && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <button onClick={simulateFailure} className="px-3 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              Simulate Failed Execution
            </button>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {logs.length === 0 ? (
              <div className="p-6 text-sm text-slate-500 text-center">No execution logs yet. Run an automation above to see logs.</div>
            ) : (
              logs.map((l) => (
                <div key={l.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="font-semibold text-slate-900">{l.automationName} → {l.recipient}</div>
                    <div className="text-slate-500">{l.message} (Attempts: {l.attempts}/{l.maxRetries})</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded-full font-medium border ${l.status === 'SUCCESS' ? 'bg-teal-50 text-teal-700 border-teal-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                      {l.status}
                    </span>
                    {l.status === 'FAILED' && (
                      <button onClick={() => retryLog(l.id)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-sky-600 text-white font-medium">
                        <RefreshCw className="h-3 w-3" /> Retry
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
