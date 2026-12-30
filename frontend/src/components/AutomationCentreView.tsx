import React, { useState } from 'react';
import {
  ArrowLeft,
  Award,
  BellRing,
  Cake,
  CalendarCheck,
  CalendarHeart,
  CloudSun,
  Flag,
  Flame,
  Gift,
  Heart,
  Send,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Sun,
  Tag,
} from 'lucide-react';
import { AutomationCampaign, CustomerRecord } from '../data/crmDemoData';
import { renderTemplate } from '../services/AutomationEngineService';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Cake,
  Heart,
  Sparkles,
  Sun,
  Flame,
  Flag,
  Award,
  CalendarHeart,
  CloudSun,
  BellRing,
  Gift,
  ShieldCheck,
  CalendarCheck,
  Stethoscope,
  Tag,
};

export default function AutomationCentreView({
  campaigns,
  setCampaigns,
  customers,
  onTestMessage,
  showToast,
}: {
  campaigns: AutomationCampaign[];
  setCampaigns: React.Dispatch<React.SetStateAction<AutomationCampaign[]>>;
  customers: CustomerRecord[];
  onTestMessage: (campaignName: string, customerName: string, body: string) => void;
  showToast: (msg: string) => void;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const activeCampaign = campaigns.find((c) => c.id === selectedId) || null;
  const [draft, setDraft] = useState<AutomationCampaign | null>(null);

  const openConfig = (c: AutomationCampaign) => {
    setSelectedId(c.id);
    setDraft({ ...c, selectedCustomerIds: [...c.selectedCustomerIds] });
  };

  const toggleEnabled = (id: string) => {
    setCampaigns((prev) => prev.map((c) => (c.id === id ? { ...c, enabled: !c.enabled } : c)));
  };

  const saveConfig = () => {
    if (!draft) return;
    setCampaigns((prev) => prev.map((c) => (c.id === draft.id ? draft : c)));
    showToast(`Saved configuration for "${draft.name}".`);
  };

  const testAutomation = () => {
    if (!draft) return;
    const sample = customers[0] || {
      id: 'CUS-SAMPLE',
      fullName: 'Arjun Subramanian',
      mobile: '+91 98000 00101',
      email: 'arjun.s@example.com',
      dob: '',
      anniversary: '',
      lastVisit: '',
      nextAppointment: '',
      customerType: 'VIP' as const,
    };
    const rendered = renderTemplate(draft.template, sample);
    onTestMessage(draft.name, sample.fullName, rendered);
    showToast(`Test message for "${draft.name}" sent to WhatsApp Simulator!`);
  };

  if (activeCampaign && draft) {
    const sampleCustomer = customers[0];
    const preview = sampleCustomer ? renderTemplate(draft.template, sampleCustomer) : draft.template;

    return (
      <div className="space-y-5 max-w-4xl">
        <button
          onClick={() => {
            setSelectedId(null);
            setDraft(null);
          }}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-sky-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Automation Centre
        </button>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">{draft.name}</h2>
              <p className="text-xs text-slate-500">{draft.description}</p>
            </div>
            <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={draft.enabled}
                onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })}
                className="h-4 w-4 accent-teal-600"
              />
              {draft.enabled ? 'Enabled' : 'Disabled'}
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Schedule Date (MM-DD for annual)
              </label>
              <input
                value={draft.scheduleDate}
                onChange={(e) => setDraft({ ...draft, scheduleDate: e.target.value })}
                placeholder="e.g. 01-14 or leave blank"
                className="w-full border border-slate-300 rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Schedule Time</label>
              <input
                type="time"
                value={draft.scheduleTime}
                onChange={(e) => setDraft({ ...draft, scheduleTime: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Repeat Frequency</label>
              <select
                value={draft.frequency}
                onChange={(e) =>
                  setDraft({ ...draft, frequency: e.target.value as AutomationCampaign['frequency'] })
                }
                className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"
              >
                <option value="Once">Once</option>
                <option value="Daily">Daily</option>
                <option value="Weekly">Weekly</option>
                <option value="Monthly">Monthly</option>
                <option value="Yearly">Yearly</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Customer Selection
            </label>
            <div className="flex gap-4 text-sm mb-2">
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="radio"
                  checked={draft.targetAll}
                  onChange={() => setDraft({ ...draft, targetAll: true })}
                />
                All Eligible Customers ({customers.length})
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="radio"
                  checked={!draft.targetAll}
                  onChange={() => setDraft({ ...draft, targetAll: false })}
                />
                Selected Customers ({draft.selectedCustomerIds.length})
              </label>
            </div>
            {!draft.targetAll && (
              <div className="max-h-36 overflow-y-auto border border-slate-200 rounded-lg p-2 grid grid-cols-1 sm:grid-cols-2 gap-1 text-xs">
                {customers.map((c) => {
                  const checked = draft.selectedCustomerIds.includes(c.id);
                  return (
                    <label key={c.id} className="flex items-center gap-2 px-2 py-1 hover:bg-slate-50 rounded">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setDraft({
                            ...draft,
                            selectedCustomerIds: checked
                              ? draft.selectedCustomerIds.filter((id) => id !== c.id)
                              : [...draft.selectedCustomerIds, c.id],
                          })
                        }
                      />
                      <span>{c.fullName}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              WhatsApp Message Template (use <code>{'{{name}}'}</code> for dynamic customer name)
            </label>
            <textarea
              rows={4}
              value={draft.template}
              onChange={(e) => setDraft({ ...draft, template: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>

          <div className="rounded-xl bg-[#ECE5DD] p-4">
            <div className="text-[11px] font-semibold text-slate-600 uppercase mb-2">
              Live WhatsApp Message Preview (DEMO MODE)
            </div>
            <div className="bg-white rounded-2xl rounded-tl-sm px-4 py-3 text-sm text-slate-800 shadow-sm max-w-md whitespace-pre-line">
              {preview}
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              onClick={saveConfig}
              className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium"
            >
              Save Configuration
            </button>
            <button
              onClick={testAutomation}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium"
            >
              <Send className="h-4 w-4" /> Test Automation
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-600">
          Configure all <strong>15 automated WhatsApp marketing &amp; care campaigns</strong>. Active campaigns run automatically inside the WhatsApp Simulator when you choose a Simulation Date.
        </p>
        <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
          {campaigns.filter((c) => c.enabled).length} / {campaigns.length} Active
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {campaigns.map((c) => {
          const Icon = ICON_MAP[c.icon] || Sparkles;
          const targetCount = c.targetAll ? customers.length : c.selectedCustomerIds.length;
          return (
            <div
              key={c.id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-sky-300 transition"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="h-10 w-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
                    <Icon className="h-5 w-5" />
                  </div>
                  <button
                    onClick={() => toggleEnabled(c.id)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${
                      c.enabled
                        ? 'bg-teal-50 text-teal-700 border-teal-200'
                        : 'bg-slate-100 text-slate-500 border-slate-200'
                    }`}
                  >
                    {c.enabled ? 'Active' : 'Inactive'}
                  </button>
                </div>
                <h3 className="text-sm font-semibold text-slate-900">{c.name}</h3>
                <p className="text-xs text-slate-500 leading-relaxed">{c.description}</p>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <span className="text-[11px] text-slate-500">
                  {targetCount} scheduled customer{targetCount === 1 ? '' : 's'}
                </span>
                <button
                  onClick={() => openConfig(c)}
                  className="px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-medium"
                >
                  Configure
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
