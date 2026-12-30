import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Bell,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Plus,
  RotateCcw,
  Search,
  Send,
  Settings,
  Sparkles,
  Stethoscope,
  UserCircle2,
  Users,
  Workflow,
  X,
} from 'lucide-react';
import { useAuth } from './context/AuthContext';
import LoginPage from './pages/LoginPage';
import DoctorDashboardView from './components/DoctorDashboardView';
import DoctorAppointmentsView from './components/DoctorAppointmentsView';
import PatientMasterView from './components/PatientMasterView';
import CustomerDetailsView from './components/CustomerDetailsView';
import AutomationCentreView from './components/AutomationCentreView';
import AutomationControlCentreView from './components/AutomationControlCentreView';
import {
  AutomationCampaign,
  CRM_STORAGE_KEYS,
  CustomerRecord,
  SimulationHistoryEntry,
  loadCampaigns,
  loadCustomers,
  loadSimHistory,
} from './data/crmDemoData';
import { runDateSimulation } from './services/AutomationEngineService';
import {
  DemoAppointment,
  DemoFollowUpSchedule,
  DemoPatient,
  DemoStore,
  STAGE1_WELCOME_TEXT,
  loadDemoStore,
  resetDemoStore,
  saveDemoStore,
} from './lib/demoStore';
import { processIncomingMessage } from './services/ConversationService';

type TabKey =
  | 'overview'
  | 'simulator'
  | 'doctor'
  | 'patients'
  | 'customers'
  | 'appointments'
  | 'followups'
  | 'treatments'
  | 'automation_centre'
  | 'automation_control'
  | 'templates'
  | 'automation'
  | 'notifications';

interface NavItem {
  key: TabKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'simulator', label: 'WhatsApp Simulator', icon: MessageSquare },
  { key: 'doctor', label: 'Doctor Dashboard', icon: Stethoscope },
  { key: 'patients', label: 'Patients', icon: Users },
  { key: 'customers', label: 'Customer Details', icon: UserCircle2 },
  { key: 'appointments', label: 'Appointments', icon: Calendar },
  { key: 'followups', label: 'Follow-up Scheduler', icon: Clock },
  { key: 'treatments', label: 'Treatments & Surgery', icon: ClipboardList },
  { key: 'automation_centre', label: 'Automation Centre', icon: Sparkles },
  { key: 'automation_control', label: 'Control Centre', icon: Workflow },
  { key: 'templates', label: 'Message Templates', icon: FileText },
  { key: 'automation', label: 'Automation Rules', icon: Settings },
  { key: 'notifications', label: 'Alerts & Logs', icon: Bell },
];

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    APPROVED: 'bg-teal-50 text-teal-700 border-teal-200',
    COMPLETED: 'bg-sky-50 text-sky-700 border-sky-200',
    REQUESTED: 'bg-amber-50 text-amber-700 border-amber-200',
    CANCELLED: 'bg-slate-100 text-slate-600 border-slate-200',
    PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
    SENT: 'bg-sky-50 text-sky-700 border-sky-200',
    RESPONDED: 'bg-teal-50 text-teal-700 border-teal-200',
    IN_PROGRESS: 'bg-sky-50 text-sky-700 border-sky-200',
    NEW: 'bg-sky-50 text-sky-700 border-sky-200',
    EXISTING: 'bg-teal-50 text-teal-700 border-teal-200',
    SURGERY: 'bg-rose-50 text-rose-700 border-rose-200',
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${
        map[status] || 'bg-slate-100 text-slate-600 border-slate-200'
      }`}
    >
      {status.replace(/_/g, ' ')}
    </span>
  );
}

export default function App() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [store, setStore] = useState<DemoStore>(() => loadDemoStore());
  const [customers, setCustomers] = useState<CustomerRecord[]>(() => loadCustomers());
  const [campaigns, setCampaigns] = useState<AutomationCampaign[]>(() => loadCampaigns());
  const [simHistory, setSimHistory] = useState<SimulationHistoryEntry[]>(() => loadSimHistory());
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    saveDemoStore(store);
  }, [store]);

  useEffect(() => {
    localStorage.setItem(CRM_STORAGE_KEYS.customers, JSON.stringify(customers));
  }, [customers]);

  useEffect(() => {
    localStorage.setItem(CRM_STORAGE_KEYS.campaigns, JSON.stringify(campaigns));
  }, [campaigns]);

  useEffect(() => {
    localStorage.setItem(CRM_STORAGE_KEYS.simHistory, JSON.stringify(simHistory));
  }, [simHistory]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  if (!user) return <LoginPage />;

  const handleResetDemo = () => {
    const fresh = resetDemoStore();
    setStore(fresh);
    showToast('Demo data reset to defaults.');
  };

  const handleCompleteAppointment = (apt: DemoAppointment) => {
    const thankYouMsg = `Thank you for visiting SHINE ARK Dental Clinic today, ${apt.patientName}! We hope you had a comfortable experience. Reply anytime if you need assistance.`;
    setStore((prev) => ({
      ...prev,
      appointments: prev.appointments.map((a) =>
        a.id === apt.id ? { ...a, status: 'COMPLETED', thankYouSent: true } : a
      ),
      messages: [
        ...prev.messages,
        {
          id: `msg_${Date.now()}`,
          direction: 'OUTBOUND',
          body: thankYouMsg,
          timestamp: new Date().toISOString(),
          tag: 'Post-Visit Thank-You Automation (DEMO)',
        },
      ],
      notifications: [
        {
          id: `notif_${Date.now()}`,
          title: 'Visit completed — Thank-you sent',
          message: `Demo thank-you message posted to WhatsApp Simulator for ${apt.patientName}.`,
          isRead: false,
          createdAt: new Date().toISOString(),
        },
        ...prev.notifications,
      ],
    }));
    showToast(`Marked completed! Thank-you message added to WhatsApp Simulator.`);
  };

  const handleTriggerFollowUp = (scheduleId: string, stepId: string) => {
    const sched = store.followUps.find((f) => f.id === scheduleId);
    const step = sched?.steps.find((s) => s.id === stepId);
    if (!sched || !step) return;

    setStore((prev) => ({
      ...prev,
      followUps: prev.followUps.map((f) =>
        f.id === scheduleId
          ? {
              ...f,
              steps: f.steps.map((s) =>
                s.id === stepId ? { ...s, status: 'SENT', sentAt: new Date().toISOString() } : s
              ),
            }
          : f
      ),
      messages: [
        ...prev.messages,
        {
          id: `msg_${Date.now()}`,
          direction: 'OUTBOUND',
          body: step.messagePrompt,
          timestamp: new Date().toISOString(),
          tag: `${step.label} (DEMO)`,
        },
      ],
      notifications: [
        {
          id: `notif_${Date.now()}`,
          title: `Follow-up triggered: ${step.label}`,
          message: `Demo check-in sent to ${sched.patientName} in WhatsApp Simulator.`,
          isRead: false,
          createdAt: new Date().toISOString(),
        },
        ...prev.notifications,
      ],
    }));
    showToast(`${step.label} sent to WhatsApp Simulator!`);
  };

  const handleRecordPatientResponse = (scheduleId: string, stepId: string, responseText: string) => {
    const sched = store.followUps.find((f) => f.id === scheduleId);
    if (!sched || !responseText.trim()) return;

    setStore((prev) => {
      const updatedFollowUps = prev.followUps.map((f) => {
        if (f.id !== scheduleId) return f;
        const steps = f.steps.map((s) =>
          s.id === stepId
            ? { ...s, status: 'RESPONDED' as const, patientResponse: responseText.trim() }
            : s
        );
        const allDone = steps.every((s) => s.status === 'RESPONDED');
        return { ...f, steps, status: allDone ? ('COMPLETED' as const) : f.status };
      });
      return {
        ...prev,
        followUps: updatedFollowUps,
        messages: [
          ...prev.messages,
          {
            id: `msg_${Date.now()}`,
            direction: 'INBOUND',
            body: responseText.trim(),
            timestamp: new Date().toISOString(),
            tag: `Patient Reply — ${sched.patientName}`,
          },
        ],
      };
    });
    showToast('Patient response recorded & displayed in simulator.');
  };

  return (
    <div className="min-h-screen flex bg-slate-50">
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/30 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 flex flex-col transition-transform lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-teal-600 text-white flex items-center justify-center">
              <Activity className="h-4 w-4" />
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-900 leading-tight">SHINE ARK Dental Clinic</div>
              <div className="text-[11px] text-slate-500">WhatsApp Automation</div>
            </div>
          </div>
          <button className="lg:hidden p-1 text-slate-500" onClick={() => setMobileOpen(false)}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
          {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                onClick={() => {
                  setActiveTab(key);
                  setMobileOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition ${
                  active
                    ? 'bg-sky-50 text-sky-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-sky-600' : 'text-slate-400'}`} />
                {label}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 space-y-2">
          <button
            onClick={handleResetDemo}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Demo Data
          </button>
          <div className="flex items-center justify-between pt-1">
            <div className="min-w-0">
              <div className="text-sm font-medium text-slate-900 truncate">{user.name}</div>
              <div className="text-xs text-slate-500">{user.role}</div>
            </div>
            <button
              onClick={logout}
              title="Sign out"
              className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-4 lg:px-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-base font-semibold text-slate-900">
              {NAV_ITEMS.find((i) => i.key === activeTab)?.label}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-300">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              DEMO MODE • Local Storage
            </span>
          </div>
        </header>

        {toast && (
          <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-sm px-4 py-2.5 rounded-xl shadow-lg">
            {toast}
          </div>
        )}

        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'overview' && (
            <OverviewView store={store} onOpenSimulator={() => setActiveTab('simulator')} />
          )}
          {activeTab === 'simulator' && (
            <WhatsAppSimulatorView
              store={store}
              setStore={setStore}
              customers={customers}
              campaigns={campaigns}
              simHistory={simHistory}
              setSimHistory={setSimHistory}
              showToast={showToast}
            />
          )}
          {activeTab === 'doctor' && (
            <DoctorDashboardView store={store} setStore={setStore} showToast={showToast} />
          )}
          {activeTab === 'patients' && (
            <PatientMasterView store={store} setStore={setStore} showToast={showToast} />
          )}
          {activeTab === 'customers' && (
            <CustomerDetailsView
              customers={customers}
              setCustomers={setCustomers}
              showToast={showToast}
            />
          )}
          {activeTab === 'automation_centre' && (
            <AutomationCentreView
              campaigns={campaigns}
              setCampaigns={setCampaigns}
              customers={customers}
              onTestMessage={(campaignName, customerName, body) => {
                setStore((prev) => ({
                  ...prev,
                  messages: [
                    ...prev.messages,
                    {
                      id: `test_${Date.now()}`,
                      direction: 'OUTBOUND',
                      body,
                      timestamp: new Date().toISOString(),
                      tag: `TEST • ${campaignName} → ${customerName}`,
                      senderType: 'SYSTEM',
                    },
                  ],
                }));
              }}
              showToast={showToast}
            />
          )}
          {activeTab === 'appointments' && (
            <DoctorAppointmentsView
              store={store}
              setStore={setStore}
              onComplete={handleCompleteAppointment}
              showToast={showToast}
            />
          )}
          {activeTab === 'followups' && (
            <FollowUpsView
              store={store}
              setStore={setStore}
              onTrigger={handleTriggerFollowUp}
              onRecordResponse={handleRecordPatientResponse}
              showToast={showToast}
            />
          )}
          {activeTab === 'treatments' && (
            <TreatmentsView store={store} setStore={setStore} showToast={showToast} />
          )}
          {activeTab === 'automation_control' && (
            <AutomationControlCentreView
              store={store}
              setStore={setStore}
              customers={customers}
              activeCampaignsCount={campaigns.filter((c) => c.enabled).length}
              showToast={showToast}
            />
          )}
          {activeTab === 'templates' && <TemplatesView store={store} />}
          {activeTab === 'automation' && <AutomationView store={store} setStore={setStore} />}
          {activeTab === 'notifications' && <NotificationsView store={store} setStore={setStore} />}
        </main>
      </div>
    </div>
  );
}

function OverviewView({
  store,
  onOpenSimulator,
}: {
  store: DemoStore;
  onOpenSimulator: () => void;
}) {
  const pendingApprovals = store.appointments.filter((a) => a.status === 'REQUESTED').length;
  const pendingFollowUps = store.followUps.reduce(
    (sum, f) => sum + f.steps.filter((s) => s.status === 'PENDING').length,
    0
  );
  const unreadAlerts = store.notifications.filter((n) => !n.isRead).length;

  const cards = [
    { label: 'Total Patients', value: store.patients.length, accent: 'text-sky-700 bg-sky-50' },
    { label: 'Appointments', value: store.appointments.length, accent: 'text-teal-700 bg-teal-50' },
    { label: 'Pending Approvals', value: pendingApprovals, accent: 'text-amber-700 bg-amber-50' },
    { label: 'Pending Follow-ups', value: pendingFollowUps, accent: 'text-sky-700 bg-sky-50' },
    { label: 'Simulator Messages', value: store.messages.length, accent: 'text-teal-700 bg-teal-50' },
    { label: 'Unread Staff Alerts', value: unreadAlerts, accent: 'text-amber-700 bg-amber-50' },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-sky-600 to-teal-600 rounded-2xl p-6 text-white flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-sky-100 mb-1">
            Live Interactive Prototype
          </div>
          <h2 className="text-xl font-semibold">SHINE ARK Dental Clinic — AI WhatsApp Automation</h2>
          <p className="text-sm text-sky-50 mt-1">
            No PostgreSQL or Meta API required. Try the interactive WhatsApp Simulator to book appointments live.
          </p>
        </div>
        <button
          onClick={onOpenSimulator}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-sky-700 font-semibold text-sm hover:bg-sky-50 transition"
        >
          <MessageSquare className="h-4 w-4" /> Launch WhatsApp Simulator
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs font-medium text-slate-500 mb-2">{c.label}</div>
            <div className="flex items-end justify-between">
              <div className="text-3xl font-semibold text-slate-900">{c.value}</div>
              <span className={`px-2 py-0.5 rounded-md text-xs font-medium ${c.accent}`}>Demo</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Appointments</h3>
          <div className="divide-y divide-slate-100">
            {store.appointments.slice(0, 5).map((a) => (
              <div key={a.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-medium text-slate-900">{a.patientName}</div>
                  <div className="text-xs text-slate-500">
                    {a.preferredDate} • {a.preferredTime}
                  </div>
                </div>
                <StatusBadge status={a.status} />
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Recent Conversations</h3>
          {store.messages.length === 0 ? (
            <p className="text-sm text-slate-500">
              No simulator messages yet. Open the WhatsApp Simulator and say “Hi” to begin.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {store.messages.slice(-4).reverse().map((m) => (
                <div key={m.id} className="py-2.5">
                  <div className="flex items-center justify-between text-[11px] text-slate-400 mb-0.5">
                    <span>{m.direction === 'INBOUND' ? 'Patient' : 'SHINE ARK Bot (DEMO)'}</span>
                    <span>{new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <div className="text-sm text-slate-700 line-clamp-2">{m.body}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function WhatsAppSimulatorView({
  store,
  setStore,
  customers,
  campaigns,
  simHistory,
  setSimHistory,
  showToast,
}: {
  store: DemoStore;
  setStore: React.Dispatch<React.SetStateAction<DemoStore>>;
  customers: CustomerRecord[];
  campaigns: AutomationCampaign[];
  simHistory: SimulationHistoryEntry[];
  setSimHistory: React.Dispatch<React.SetStateAction<SimulationHistoryEntry[]>>;
  showToast: (msg: string) => void;
}) {
  const [input, setInput] = useState('');
  const [simDate, setSimDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [dedupeKeys] = useState<Set<string>>(() => new Set());
  const [pendingCards, setPendingCards] = useState<
    { id: string; recipient: string; category: string; body: string; date: string; status: 'PENDING' | 'SENT' | 'FAILED' }[]
  >([]);
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [lastSimStats, setLastSimStats] = useState<{
    selectedSimulationDate: string;
    referenceDate: string;
    customersChecked: number;
    birthdayMatches: number;
    anniversaryMatches: number;
    otherMatches: number;
    messagesGenerated: number;
    eligibleCustomers: number;
    automationsTriggered: string[];
    executionTimeMs: number;
  } | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const executeSimulationForDate = (targetDate: string, showNotification = false) => {
    const freshDedupe = new Set<string>();
    const result = runDateSimulation(targetDate, campaigns, customers, freshDedupe, 'simulation');
    if (!result.valid) {
      if (showNotification) showToast(result.error || 'Invalid simulation date.');
      return;
    }
    setLastSimStats({
      selectedSimulationDate: result.selectedSimulationDate,
      referenceDate: result.referenceDate,
      customersChecked: result.customersChecked,
      birthdayMatches: result.birthdayMatches,
      anniversaryMatches: result.anniversaryMatches,
      otherMatches: result.otherMatches,
      messagesGenerated: result.messagesGenerated,
      eligibleCustomers: result.eligibleCustomerCount,
      automationsTriggered: result.automationsTriggered,
      executionTimeMs: result.executionTimeMs,
    });
    // Replace stale cards from previously selected date immediately
    const cards = result.messages.map((m) => {
      const parts = (m.tag || '').split('•')[1]?.split('→') || [];
      return {
        id: m.id,
        recipient: (parts[1] || 'Customer').trim(),
        category: (parts[0] || 'Automation').trim(),
        body: m.body,
        date: result.referenceDate,
        status: 'PENDING' as const,
      };
    });
    setPendingCards(cards);
    if (showNotification) {
      showToast(
        result.messagesGenerated > 0
          ? `[${result.referenceDate}] Generated ${result.messagesGenerated} message(s) in ${result.executionTimeMs}ms.`
          : `No matching automation found for ${result.referenceDate}.`
      );
    }
  };

  // Automatically execute whenever the selected simulation date changes (zero manual click needed)
  useEffect(() => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(simDate) || /^\d{2}-\d{2}-\d{4}$/.test(simDate)) {
      executeSimulationForDate(simDate, false);
    }
  }, [simDate, campaigns, customers]);

  const handleRunSimulation = () => {
    executeSimulationForDate(simDate, true);
  };

  const handleSendCard = (cardId: string) => {
    const card = pendingCards.find((c) => c.id === cardId);
    if (!card || card.status === 'SENT') return;
    setStore((prev) => ({
      ...prev,
      messages: [
        ...prev.messages,
        {
          id: `sent_${Date.now()}_${card.id}`,
          direction: 'OUTBOUND',
          body: card.body,
          timestamp: new Date().toISOString(),
          tag: `DEMO [${card.date}] • ${card.category} → ${card.recipient}`,
          senderType: 'SYSTEM',
        },
      ],
    }));
    setPendingCards((prev) => prev.map((c) => (c.id === cardId ? { ...c, status: 'SENT' } : c)));
    showToast(`Sent DEMO message to ${card.recipient}.`);
  };

  const handleSendAllEligible = () => {
    const toSend = pendingCards.filter((c) => c.status === 'PENDING');
    if (toSend.length === 0) {
      showToast('No pending messages to send.');
      return;
    }
    if (!window.confirm(`Send ${toSend.length} eligible DEMO message(s) to the WhatsApp Simulator?`)) {
      return;
    }
    const newMsgs = toSend.map((card, i) => ({
      id: `bulk_${Date.now()}_${i}`,
      direction: 'OUTBOUND' as const,
      body: card.body,
      timestamp: new Date().toISOString(),
      tag: `DEMO [${card.date}] • ${card.category} → ${card.recipient}`,
      senderType: 'SYSTEM' as const,
    }));
    setStore((prev) => ({ ...prev, messages: [...prev.messages, ...newMsgs] }));
    setPendingCards((prev) => prev.map((c) => ({ ...c, status: 'SENT' })));
    setSimHistory((prev) => [
      {
        id: `hist_${Date.now()}`,
        date: lastSimStats?.referenceDate || simDate,
        timestamp: new Date().toISOString(),
        messagesGenerated: toSend.length,
        eligibleCustomers: toSend.length,
        automationsTriggered: lastSimStats?.automationsTriggered || [],
      },
      ...prev,
    ]);
    showToast(`Sent ${toSend.length} DEMO message(s) to simulator!`);
  };

  const handleResetSimulation = () => {
    dedupeKeys.clear();
    setPendingCards([]);
    setLastSimStats(null);
    setSimHistory([]);
    setStore((prev) => ({ ...prev, messages: [], bookingFlow: { step: 'IDLE' }, welcomeSent: false }));
    showToast('Simulation & duplicate cache reset.');
  };

  // Stage 1: Auto-display initial welcome once per new chat session (no options yet)
  useEffect(() => {
    if (store.messages.length === 0) {
      setStore((prev) => {
        if (prev.messages.length > 0) return prev;
        return {
          ...prev,
          messages: [
            {
              id: `msg_stage1_${Date.now()}`,
              direction: 'OUTBOUND',
              body: STAGE1_WELCOME_TEXT,
              timestamp: new Date().toISOString(),
              tag: 'Automatic Welcome',
            },
          ],
          bookingFlow: { step: 'IDLE' },
          welcomeSent: false,
        };
      });
    }
  }, [store.messages.length, setStore]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [store.messages.length]);

  const sendMessage = (text: string) => {
    if (!text.trim()) return;
    setStore((prev) => processIncomingMessage(prev, text));
    setInput('');
  };

  const resetChat = () => {
    setStore((prev) => ({
      ...prev,
      messages: [],
      bookingFlow: { step: 'IDLE' },
      welcomeSent: false,
    }));
    showToast('Simulator chat cleared. Type "Hi" to start.');
  };

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      {/* Simulation Date Control Panel */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-teal-700">
              Date-Based Automation Simulator (DEMO MODE)
            </div>
            <p className="text-xs text-slate-500">
              Test Jan 1 (New Year), Jan 14 (Pongal), Jan 26 (Republic Day), Aug 15 (Independence Day), or customer birthdays/anniversaries.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={/^\d{4}-\d{2}-\d{2}$/.test(simDate) ? simDate : ''}
              onChange={(e) => setSimDate(e.target.value)}
              aria-label="Simulation Date Picker"
              className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white"
            />
            <input
              type="text"
              value={simDate}
              onChange={(e) => setSimDate(e.target.value)}
              placeholder="YYYY-MM-DD or DD-MM-YYYY"
              aria-label="Manual Simulation Date"
              className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white w-44 font-mono"
            />
            <button
              onClick={handleRunSimulation}
              className="px-3.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition"
            >
              Run Simulation
            </button>
            <button
              onClick={handleResetSimulation}
              className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-medium"
            >
              Reset Simulation
            </button>
          </div>
        </div>

        {lastSimStats && (
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-sky-50 border border-sky-200 py-2">
                <div className="text-lg font-semibold text-sky-800">{lastSimStats.messagesGenerated}</div>
                <div className="text-[11px] text-sky-700">Messages Generated</div>
              </div>
              <div className="rounded-lg bg-teal-50 border border-teal-200 py-2">
                <div className="text-lg font-semibold text-teal-800">{lastSimStats.eligibleCustomers}</div>
                <div className="text-[11px] text-teal-700">Eligible Customers</div>
              </div>
              <div className="rounded-lg bg-amber-50 border border-amber-200 py-2">
                <div className="text-lg font-semibold text-amber-800">{lastSimStats.automationsTriggered.length}</div>
                <div className="text-[11px] text-amber-700">Automations Triggered</div>
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-[11px] text-slate-600 flex flex-wrap gap-x-4 gap-y-1">
              <span><strong>Selected Date:</strong> {lastSimStats.selectedSimulationDate}</span>
              <span><strong>Reference Date:</strong> {lastSimStats.referenceDate}</span>
              <span><strong>Checked:</strong> {lastSimStats.customersChecked}</span>
              <span><strong>Birthday:</strong> {lastSimStats.birthdayMatches}</span>
              <span><strong>Anniversary:</strong> {lastSimStats.anniversaryMatches}</span>
              <span><strong>Other:</strong> {lastSimStats.otherMatches}</span>
              <span><strong>Time:</strong> {lastSimStats.executionTimeMs}ms</span>
            </div>
            {lastSimStats.birthdayMatches + lastSimStats.anniversaryMatches + lastSimStats.otherMatches === 0 && (
              <div className="text-xs text-amber-700 font-medium">
                No matching automation found for the selected date ({lastSimStats.referenceDate}).
              </div>
            )}

            {pendingCards.length > 0 && (
              <div className="pt-2 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-semibold text-slate-800">
                    Eligible Messages ({pendingCards.filter((c) => c.status === 'PENDING').length} pending •{' '}
                    {pendingCards.filter((c) => c.status === 'SENT').length} sent)
                  </div>
                  <button
                    onClick={handleSendAllEligible}
                    className="px-3 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold"
                  >
                    Send All Eligible
                  </button>
                </div>
                <div className="max-h-52 overflow-y-auto space-y-2 pr-1">
                  {pendingCards.map((card) => (
                    <div key={card.id} className="rounded-lg border border-slate-200 bg-white p-3 text-xs space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900">
                          {card.recipient} <span className="text-slate-400 font-normal">• {card.category}</span>
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                            card.status === 'SENT'
                              ? 'bg-teal-50 text-teal-700 border-teal-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          {card.status}
                        </span>
                      </div>
                      {editingCardId === card.id ? (
                        <div className="space-y-1.5">
                          <textarea
                            rows={2}
                            value={editDraft}
                            onChange={(e) => setEditDraft(e.target.value)}
                            className="w-full border border-slate-300 rounded-md px-2 py-1 text-xs"
                          />
                          <div className="flex gap-1.5">
                            <button
                              onClick={() => {
                                setPendingCards((prev) =>
                                  prev.map((c) => (c.id === card.id ? { ...c, body: editDraft } : c))
                                );
                                setEditingCardId(null);
                              }}
                              className="px-2 py-1 rounded bg-sky-600 text-white text-[11px]"
                            >
                              Save
                            </button>
                            <button
                              onClick={() => setEditingCardId(null)}
                              className="px-2 py-1 rounded border border-slate-200 text-[11px]"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-slate-600 line-clamp-2">{card.body}</p>
                      )}
                      {card.status === 'PENDING' && editingCardId !== card.id && (
                        <div className="flex gap-2 pt-0.5">
                          <button
                            onClick={() => {
                              setEditingCardId(card.id);
                              setEditDraft(card.body);
                            }}
                            className="text-sky-700 hover:underline font-medium"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleSendCard(card.id)}
                            className="text-teal-700 hover:underline font-medium"
                          >
                            Send to Simulator
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm flex flex-col h-[560px]">
        {/* WhatsApp Header */}
        <div className="bg-[#075E54] text-white px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-full bg-teal-400/30 border border-white/30 flex items-center justify-center font-semibold text-sm">
              SA
            </div>
            <div>
              <div className="text-sm font-semibold">SHINE ARK Dental Clinic</div>
              <div className="text-[11px] text-emerald-100">
                DEMO MODE • AI Assistant (Mock AI) + Dr. Jeba Alan Escalation
              </div>
            </div>
          </div>
          <button
            onClick={resetChat}
            className="text-xs px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 transition"
          >
            Reset Chat
          </button>
        </div>

        {/* Chat Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#ECE5DD]">
          {store.messages.length === 0 && (
            <div className="text-center my-10">
              <div className="inline-block bg-white/90 text-slate-700 text-xs px-4 py-2 rounded-xl shadow-sm">
                Send your first message (e.g. <strong>Hi</strong>) to trigger the automated Synark welcome menu.
              </div>
            </div>
          )}

          {store.messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.direction === 'INBOUND' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm shadow-sm whitespace-pre-line ${
                  m.direction === 'INBOUND'
                    ? 'bg-[#DCF8C6] text-slate-900 rounded-tr-sm'
                    : 'bg-white text-slate-800 rounded-tl-sm'
                }`}
              >
                {m.tag && (
                  <div
                    className={`text-[10px] font-semibold mb-1 uppercase tracking-wide ${
                      m.senderType === 'DOCTOR'
                        ? 'text-emerald-700'
                        : m.senderType === 'AI'
                        ? 'text-sky-700'
                        : 'text-teal-700'
                    }`}
                  >
                    {m.tag}
                  </div>
                )}
                <div>{m.body}</div>
                <div className="text-[10px] text-slate-400 text-right mt-1">
                  {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>

              {m.options && m.options.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5 max-w-[82%]">
                  {m.options.map((opt) => (
                    <button
                      key={opt}
                      onClick={() => sendMessage(opt)}
                      className="px-3 py-1.5 rounded-full bg-white hover:bg-sky-50 border border-sky-200 text-sky-700 text-xs font-medium shadow-sm transition"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
          <div ref={endRef} />
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="p-3 bg-[#F0F0F0] border-t border-slate-200 flex gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type a message as a patient (e.g. Hi)..."
            className="flex-1 rounded-full bg-white border border-slate-300 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#128C7E] hover:bg-[#075E54] text-white text-sm font-medium transition"
          >
            <Send className="h-4 w-4" /> Send
          </button>
        </form>
      </div>
      <p className="text-xs text-slate-500 text-center mt-2">
        DEMO MODE: Messages stay in your browser&apos;s localStorage. No real WhatsApp messages are delivered.
      </p>

      {simHistory.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
          <div className="text-xs font-semibold text-slate-700 uppercase tracking-wide">
            Simulation History ({simHistory.length})
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {simHistory.slice(0, 5).map((h) => (
              <div key={h.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium text-slate-800">Date: {h.date}</span>
                <span className="text-slate-600">
                  {h.messagesGenerated} msgs • {h.eligibleCustomers} customers •{' '}
                  {h.automationsTriggered.join(', ')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function PatientsView({
  store,
  setStore,
  showToast,
}: {
  store: DemoStore;
  setStore: React.Dispatch<React.SetStateAction<DemoStore>>;
  showToast: (msg: string) => void;
}) {
  const [q, setQ] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ fullName: '', phone: '', email: '' });

  const filtered = store.patients.filter(
    (p) =>
      p.fullName.toLowerCase().includes(q.toLowerCase()) ||
      p.phone.toLowerCase().includes(q.toLowerCase())
  );

  const addPatient = (e: React.FormEvent) => {
    e.preventDefault();
    const pat: DemoPatient = {
      id: `pat_${Date.now()}`,
      fullName: form.fullName,
      phone: form.phone,
      email: form.email || undefined,
      status: 'NEW',
      whatsappOptIn: true,
      createdAt: new Date().toISOString(),
    };
    setStore((prev) => ({ ...prev, patients: [pat, ...prev.patients] }));
    setForm({ fullName: '', phone: '', email: '' });
    setShowForm(false);
    showToast(`Demo patient ${pat.fullName} added.`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search patients by name or phone..."
            className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-lg text-sm"
          />
        </div>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium"
        >
          <Plus className="h-4 w-4" /> Add Demo Patient
        </button>
      </div>

      {showForm && (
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
            placeholder="Phone (+91...)"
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
          <button type="submit" className="bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-sm font-medium py-2">
            Save Patient
          </button>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-left text-xs font-medium text-slate-500">
            <tr>
              <th className="px-4 py-3">Patient</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Opt-In</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3 font-medium text-slate-900">{p.fullName}</td>
                <td className="px-4 py-3 text-slate-600">{p.phone}</td>
                <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                <td className="px-4 py-3 text-xs text-slate-600">{p.whatsappOptIn ? 'Opted In' : 'Opted Out'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AppointmentsView({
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
  const approve = (id: string) => {
    setStore((prev) => ({
      ...prev,
      appointments: prev.appointments.map((a) => (a.id === id ? { ...a, status: 'APPROVED' } : a)),
    }));
    showToast('Appointment approved.');
  };

  const cancel = (id: string) => {
    setStore((prev) => ({
      ...prev,
      appointments: prev.appointments.map((a) => (a.id === id ? { ...a, status: 'CANCELLED' } : a)),
    }));
    showToast('Appointment cancelled.');
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 border-b border-slate-200 text-left text-xs font-medium text-slate-500">
          <tr>
            <th className="px-4 py-3">Patient</th>
            <th className="px-4 py-3">Date &amp; Time</th>
            <th className="px-4 py-3">Source</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {store.appointments.map((a) => (
            <tr key={a.id}>
              <td className="px-4 py-3">
                <div className="font-medium text-slate-900">{a.patientName}</div>
                <div className="text-xs text-slate-500">{a.patientPhone}</div>
              </td>
              <td className="px-4 py-3 text-slate-600">
                {a.preferredDate} • {a.preferredTime}
              </td>
              <td className="px-4 py-3 text-xs text-slate-500">{a.source}</td>
              <td className="px-4 py-3"><StatusBadge status={a.status} /></td>
              <td className="px-4 py-3 flex flex-wrap gap-2">
                {a.status === 'REQUESTED' && (
                  <button
                    onClick={() => approve(a.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                  </button>
                )}
                {(a.status === 'APPROVED' || a.status === 'REQUESTED') && (
                  <button
                    onClick={() => onComplete(a)}
                    className="px-2.5 py-1 rounded-md bg-sky-600 hover:bg-sky-700 text-white text-xs font-medium"
                  >
                    Mark Completed
                  </button>
                )}
                {a.status !== 'COMPLETED' && a.status !== 'CANCELLED' && (
                  <button
                    onClick={() => cancel(a.id)}
                    className="px-2.5 py-1 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-medium"
                  >
                    Cancel
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function FollowUpsView({
  store,
  setStore,
  onTrigger,
  onRecordResponse,
  showToast,
}: {
  store: DemoStore;
  setStore: React.Dispatch<React.SetStateAction<DemoStore>>;
  onTrigger: (scheduleId: string, stepId: string) => void;
  onRecordResponse: (scheduleId: string, stepId: string, text: string) => void;
  showToast: (msg: string) => void;
}) {
  const [newName, setNewName] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const createDemoSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const patId = `pat_${Date.now()}`;
    const name = newName.trim();
    const newPat: DemoPatient = {
      id: patId,
      fullName: name,
      phone: '+91 98111 ' + String(Math.floor(10000 + Math.random() * 89999)),
      status: 'NEW',
      whatsappOptIn: true,
      createdAt: new Date().toISOString(),
    };
    const newSched: DemoFollowUpSchedule = {
      id: `fu_${Date.now()}`,
      patientId: patId,
      patientName: name,
      patientPhone: newPat.phone,
      title: '4-Week Post-Treatment Follow-Up Plan',
      status: 'IN_PROGRESS',
      steps: [
        {
          id: `s1_${Date.now()}`,
          week: 1,
          label: 'Week 1: Recovery Check-in',
          messagePrompt: `Hi ${name}, this is your Week 1 recovery check-in from Synark Dental Clinic. Are you experiencing any discomfort?`,
          status: 'PENDING',
        },
        {
          id: `s2_${Date.now()}`,
          week: 2,
          label: 'Week 2: Dental Hygiene Check-in',
          messagePrompt: `Hi ${name}, Week 2 check-in! How are your brushing habits and dental-care instructions going?`,
          status: 'PENDING',
        },
        {
          id: `s3_${Date.now()}`,
          week: 3,
          label: 'Week 3: Progress Check-in',
          messagePrompt: `Hi ${name}, Week 3 progress check-in. Do you need any assistance from our clinic team?`,
          status: 'PENDING',
        },
        {
          id: `s4_${Date.now()}`,
          week: 4,
          label: 'Week 4: Prescribed Appointment Reminder',
          messagePrompt: `Hi ${name}, reminder to book your Week 4 prescribed check-up at Synark Dental Clinic.`,
          status: 'PENDING',
        },
      ],
    };

    setStore((prev) => ({
      ...prev,
      patients: [newPat, ...prev.patients],
      followUps: [newSched, ...prev.followUps],
    }));
    setNewName('');
    showToast(`Created demo patient ${name} with 4-week follow-up plan.`);
  };

  return (
    <div className="space-y-5">
      <form
        onSubmit={createDemoSchedule}
        className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap gap-3 items-center"
      >
        <input
          required
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New demo patient name for 4-week follow-up..."
          className="flex-1 min-w-[240px] border border-slate-300 rounded-lg px-3 py-2 text-sm"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium"
        >
          <Plus className="h-4 w-4" /> Create Patient &amp; Follow-Up Plan
        </button>
      </form>

      {store.followUps.map((sched) => (
        <div key={sched.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">{sched.title}</h3>
              <p className="text-xs text-slate-500">
                {sched.patientName} • {sched.patientPhone}
              </p>
            </div>
            <StatusBadge status={sched.status} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sched.steps.map((step) => (
              <div key={step.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900">{step.label}</span>
                  <StatusBadge status={step.status} />
                </div>
                <p className="text-xs text-slate-600">{step.messagePrompt}</p>

                {step.patientResponse && (
                  <div className="rounded-lg bg-teal-50 border border-teal-200 px-3 py-2 text-xs text-teal-900">
                    <strong>Patient Response:</strong> {step.patientResponse}
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    onClick={() => onTrigger(sched.id, step.id)}
                    className="px-2.5 py-1 rounded-md bg-sky-600 hover:bg-sky-700 text-white text-xs font-medium"
                  >
                    Trigger Week {step.week} Message
                  </button>
                </div>

                {step.status === 'SENT' && (
                  <div className="flex gap-2 pt-1">
                    <input
                      value={replyDrafts[step.id] || ''}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [step.id]: e.target.value }))
                      }
                      placeholder="Simulate patient reply..."
                      className="flex-1 bg-white border border-slate-300 rounded-md px-2.5 py-1 text-xs"
                    />
                    <button
                      onClick={() => {
                        onRecordResponse(sched.id, step.id, replyDrafts[step.id] || 'Feeling much better, following care instructions.');
                        setReplyDrafts((prev) => ({ ...prev, [step.id]: '' }));
                      }}
                      className="px-2.5 py-1 rounded-md bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium"
                    >
                      Save Reply
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function TreatmentsView({
  store,
  setStore,
  showToast,
}: {
  store: DemoStore;
  setStore: React.Dispatch<React.SetStateAction<DemoStore>>;
  showToast: (msg: string) => void;
}) {
  const [title, setTitle] = useState('');
  const [patientName, setPatientName] = useState(store.patients[0]?.fullName || '');

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setStore((prev) => ({
      ...prev,
      treatments: [
        {
          id: `tr_${Date.now()}`,
          patientName: patientName || 'Demo Patient',
          title: title.trim(),
          type: 'SURGERY',
          isSurgery: true,
          doctorName: 'Dr. Jeba Alan',
          performedAt: new Date().toISOString(),
        },
        ...prev.treatments,
      ],
    }));
    setTitle('');
    showToast('Treatment record added.');
  };

  return (
    <div className="space-y-4">
      <form onSubmit={add} className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap gap-3">
        <input
          value={patientName}
          onChange={(e) => setPatientName(e.target.value)}
          placeholder="Patient name"
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
        />
        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Procedure / surgery title"
          className="flex-1 min-w-[200px] border border-slate-300 rounded-lg px-3 py-2 text-sm"
        />
        <button type="submit" className="px-4 py-2 rounded-lg bg-sky-600 text-white text-sm font-medium">
          Add Record
        </button>
      </form>
      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-left text-xs font-medium text-slate-500">
            <tr>
              <th className="px-4 py-3">Patient</th>
              <th className="px-4 py-3">Procedure</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Doctor</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {store.treatments.map((t) => (
              <tr key={t.id}>
                <td className="px-4 py-3 font-medium text-slate-900">{t.patientName}</td>
                <td className="px-4 py-3 text-slate-700">{t.title}</td>
                <td className="px-4 py-3"><StatusBadge status={t.type} /></td>
                <td className="px-4 py-3 text-slate-600">{t.doctorName}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function TemplatesView({ store }: { store: DemoStore }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {store.templates.map((t) => (
        <div key={t.id} className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-slate-900">{t.name}</span>
            <StatusBadge status={t.status} />
          </div>
          <div className="text-xs text-teal-700 font-medium mb-2">{t.category}</div>
          <p className="text-sm text-slate-600 whitespace-pre-line">{t.bodyText}</p>
        </div>
      ))}
    </div>
  );
}

function AutomationView({
  store,
  setStore,
}: {
  store: DemoStore;
  setStore: React.Dispatch<React.SetStateAction<DemoStore>>;
}) {
  const toggle = (id: string) => {
    setStore((prev) => ({
      ...prev,
      rules: prev.rules.map((r) => (r.id === id ? { ...r, isActive: !r.isActive } : r)),
    }));
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
      {store.rules.map((r) => (
        <div key={r.id} className="p-5 flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold text-slate-900">{r.name}</div>
            <div className="text-xs text-slate-500 mt-0.5">{r.description}</div>
            <div className="text-[11px] text-sky-700 mt-1">Trigger: {r.trigger}</div>
          </div>
          <button
            onClick={() => toggle(r.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
              r.isActive
                ? 'bg-teal-50 text-teal-700 border-teal-200 hover:bg-teal-100'
                : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
            }`}
          >
            {r.isActive ? 'Active' : 'Paused'}
          </button>
        </div>
      ))}
    </div>
  );
}

function NotificationsView({
  store,
  setStore,
}: {
  store: DemoStore;
  setStore: React.Dispatch<React.SetStateAction<DemoStore>>;
}) {
  const markRead = (id: string) => {
    setStore((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
    }));
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
      {store.notifications.map((n) => (
        <div key={n.id} className="p-4 flex items-start justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-slate-900">{n.title}</div>
            <div className="text-xs text-slate-500 mt-0.5">{n.message}</div>
          </div>
          {!n.isRead && (
            <button
              onClick={() => markRead(n.id)}
              className="text-xs font-medium text-sky-600 hover:text-sky-700 shrink-0"
            >
              Mark read
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
