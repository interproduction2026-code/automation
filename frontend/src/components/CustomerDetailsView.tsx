import React, { useMemo, useState } from 'react';
import { Edit2, Eye, Plus, Search, Trash2, X } from 'lucide-react';
import { CustomerRecord, CustomerType } from '../data/crmDemoData';

const TYPE_BADGE: Record<CustomerType, string> = {
  VIP: 'bg-amber-50 text-amber-700 border-amber-200',
  Regular: 'bg-sky-50 text-sky-700 border-sky-200',
  New: 'bg-teal-50 text-teal-700 border-teal-200',
  'Follow-Up': 'bg-indigo-50 text-indigo-700 border-indigo-200',
};

const EMPTY_FORM: Omit<CustomerRecord, 'id'> = {
  fullName: '',
  mobile: '',
  email: '',
  dob: '',
  anniversary: '',
  lastVisit: new Date().toISOString().slice(0, 10),
  nextAppointment: '',
  customerType: 'New',
};

export default function CustomerDetailsView({
  customers,
  setCustomers,
  showToast,
}: {
  customers: CustomerRecord[];
  setCustomers: React.Dispatch<React.SetStateAction<CustomerRecord[]>>;
  showToast: (msg: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | CustomerType>('ALL');
  const [sortBy, setSortBy] = useState<'name' | 'lastVisit' | 'dob'>('name');
  const [editing, setEditing] = useState<CustomerRecord | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<Omit<CustomerRecord, 'id'>>(EMPTY_FORM);
  const [viewing, setViewing] = useState<CustomerRecord | null>(null);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return customers
      .filter((c) => {
        if (typeFilter !== 'ALL' && c.customerType !== typeFilter) return false;
        if (q && !c.fullName.toLowerCase().includes(q) && !c.mobile.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'name') return a.fullName.localeCompare(b.fullName);
        if (sortBy === 'lastVisit') return (b.lastVisit || '').localeCompare(a.lastVisit || '');
        return (a.dob || '').localeCompare(b.dob || '');
      });
  }, [customers, search, typeFilter, sortBy]);

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  };

  const openEdit = (c: CustomerRecord) => {
    setEditing(c);
    setForm({
      fullName: c.fullName,
      mobile: c.mobile,
      email: c.email,
      dob: c.dob,
      anniversary: c.anniversary,
      lastVisit: c.lastVisit,
      nextAppointment: c.nextAppointment,
      customerType: c.customerType,
    });
    setShowForm(true);
  };

  const saveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) {
      setCustomers((prev) =>
        prev.map((c) => (c.id === editing.id ? { ...form, id: editing.id } : c))
      );
      showToast(`Updated customer ${form.fullName}.`);
    } else {
      const nextNum = 1001 + customers.length + Math.floor(Math.random() * 90);
      const record: CustomerRecord = { ...form, id: `CUS-${nextNum}` };
      setCustomers((prev) => [record, ...prev]);
      showToast(`Added customer ${record.fullName}.`);
    }
    setShowForm(false);
    setEditing(null);
  };

  const deleteCustomer = (c: CustomerRecord) => {
    if (!window.confirm(`Delete customer "${c.fullName}" (${c.id})?`)) return;
    setCustomers((prev) => prev.filter((item) => item.id !== c.id));
    showToast(`Deleted customer ${c.fullName}.`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customers by name or mobile..."
              className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-lg text-sm"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'ALL' | CustomerType)}
            className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium"
          >
            <option value="ALL">All Types ({customers.length})</option>
            <option value="VIP">VIP</option>
            <option value="Regular">Regular</option>
            <option value="New">New</option>
            <option value="Follow-Up">Follow-Up</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'name' | 'lastVisit' | 'dob')}
            className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium"
          >
            <option value="name">Sort: Name</option>
            <option value="lastVisit">Sort: Last Visit</option>
            <option value="dob">Sort: Date of Birth</option>
          </select>
        </div>

        <button
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium"
        >
          <Plus className="h-4 w-4" /> Add Customer
        </button>
      </div>

      <div className="text-xs text-slate-500">
        DEMO CRM DATA — {filtered.length} of {customers.length} fictional customer records (separate from the Patients module).
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-left text-xs font-medium text-slate-500">
            <tr>
              <th className="px-4 py-3">Customer Name</th>
              <th className="px-4 py-3">Customer ID</th>
              <th className="px-4 py-3">Mobile Number</th>
              <th className="px-4 py-3">Email Address</th>
              <th className="px-4 py-3">DOB</th>
              <th className="px-4 py-3">Anniversary</th>
              <th className="px-4 py-3">Last Visit</th>
              <th className="px-4 py-3">Next Appt</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3 font-semibold text-slate-900 whitespace-nowrap">{c.fullName}</td>
                <td className="px-4 py-3 text-xs font-mono text-slate-500 whitespace-nowrap">{c.id}</td>
                <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{c.mobile}</td>
                <td className="px-4 py-3 text-slate-600 text-xs">{c.email}</td>
                <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">{c.dob || '—'}</td>
                <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">{c.anniversary || '—'}</td>
                <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">{c.lastVisit || '—'}</td>
                <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">{c.nextAppointment || '—'}</td>
                <td className="px-4 py-3">
                  <span className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-medium border ${TYPE_BADGE[c.customerType]}`}>
                    {c.customerType}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1.5">
                    <button onClick={() => setViewing(c)} title="View" className="p-1.5 rounded-md hover:bg-sky-50 text-sky-600">
                      <Eye className="h-4 w-4" />
                    </button>
                    <button onClick={() => openEdit(c)} title="Edit" className="p-1.5 rounded-md hover:bg-teal-50 text-teal-600">
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button onClick={() => deleteCustomer(c)} title="Delete" className="p-1.5 rounded-md hover:bg-rose-50 text-rose-600">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <form onSubmit={saveForm} className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-6 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-semibold text-slate-900">
                {editing ? 'Edit Customer' : 'Add New Customer'}
              </h3>
              <button type="button" onClick={() => setShowForm(false)} className="p-1 text-slate-400 hover:bg-slate-100 rounded-lg">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <input required placeholder="Full Name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="border border-slate-300 rounded-lg px-3 py-2 sm:col-span-2" />
              <input required placeholder="Mobile Number" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="border border-slate-300 rounded-lg px-3 py-2" />
              <input required type="email" placeholder="Email Address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="border border-slate-300 rounded-lg px-3 py-2" />
              <div>
                <label className="text-[11px] text-slate-500">Date of Birth</label>
                <input type="date" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
              </div>
              <div>
                <label className="text-[11px] text-slate-500">Wedding Anniversary</label>
                <input type="date" value={form.anniversary} onChange={(e) => setForm({ ...form, anniversary: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
              </div>
              <div>
                <label className="text-[11px] text-slate-500">Last Visit</label>
                <input type="date" value={form.lastVisit} onChange={(e) => setForm({ ...form, lastVisit: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
              </div>
              <div>
                <label className="text-[11px] text-slate-500">Next Appointment</label>
                <input type="date" value={form.nextAppointment} onChange={(e) => setForm({ ...form, nextAppointment: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
              </div>
              <select value={form.customerType} onChange={(e) => setForm({ ...form, customerType: e.target.value as CustomerType })} className="border border-slate-300 rounded-lg px-3 py-2 sm:col-span-2">
                <option value="New">New</option>
                <option value="Regular">Regular</option>
                <option value="VIP">VIP</option>
                <option value="Follow-Up">Follow-Up</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm text-slate-600">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium">Save Customer</button>
            </div>
          </form>
        </div>
      )}

      {/* View Profile Modal */}
      {viewing && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-3">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">{viewing.fullName}</h3>
                <p className="text-xs text-slate-500 font-mono">{viewing.id}</p>
              </div>
              <button onClick={() => setViewing(null)} className="p-1 text-slate-400 hover:bg-slate-100 rounded-lg">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div><span className="text-slate-500">Mobile:</span><div className="font-medium text-slate-800">{viewing.mobile}</div></div>
              <div><span className="text-slate-500">Email:</span><div className="font-medium text-slate-800">{viewing.email}</div></div>
              <div><span className="text-slate-500">DOB:</span><div className="font-medium text-slate-800">{viewing.dob || '—'}</div></div>
              <div><span className="text-slate-500">Anniversary:</span><div className="font-medium text-slate-800">{viewing.anniversary || '—'}</div></div>
              <div><span className="text-slate-500">Last Visit:</span><div className="font-medium text-slate-800">{viewing.lastVisit || '—'}</div></div>
              <div><span className="text-slate-500">Next Appt:</span><div className="font-medium text-slate-800">{viewing.nextAppointment || '—'}</div></div>
            </div>
            <div className="pt-2">
              <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium border ${TYPE_BADGE[viewing.customerType]}`}>
                {viewing.customerType} Customer
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
