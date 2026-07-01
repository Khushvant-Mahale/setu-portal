'use client';

import { useState, useEffect } from 'react';
import { 
  MessageSquare, 
  Users, 
  Send, 
  CheckCircle, 
  Search, 
  Info,
  ExternalLink,
  Plus
} from 'lucide-react';
import { buildWhatsAppDeepLink, buildBrandedMessage } from '@/lib/whatsapp';

type CustomerProfile = {
  id: string;
  name: string;
  mobile: string;
};

const PREDEFINED_TEMPLATES = [
  {
    id: 'custom',
    label: 'Custom Message',
    text: 'Hello {Name}, '
  },
  {
    id: 'new_service',
    label: 'New Services Promotion',
    text: 'Dear {Name}, we have started new services at our center (Aadhaar Update, PAN Card, Income & Caste Certificates, Loans, etc.). Visit us today for fast and hassle-free assistance!'
  },
  {
    id: 'document_update',
    label: 'Document Expiry & Update Reminder',
    text: 'Hello {Name}, this is a gentle reminder to check your certificates and documents. If you need any updates, renewals, or new applications (Income, Caste, Domicile, EWS), feel free to contact us.'
  },
  {
    id: 'festival_greeting',
    label: 'Festival / Season Greeting',
    text: 'Wishing a very happy and prosperous season to you and your family, {Name}! Thank you for choosing our center for your services.'
  }
];

export default function BulkMessagePage() {
  const [customers, setCustomers] = useState<CustomerProfile[]>([]);
  const [selectedCustomerIds, setSelectedCustomerIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [manualContactsText, setManualContactsText] = useState('');
  
  const [templateId, setTemplateId] = useState('new_service');
  const [templateText, setTemplateText] = useState(PREDEFINED_TEMPLATES[1].text);
  const [senderName, setSenderName] = useState<string | null>(null);
  
  const [dispatchStatus, setDispatchStatus] = useState<Record<string, 'pending' | 'sent'>>({});
  const [isLoading, setIsLoading] = useState(true);

  // Load customers and agent details
  useEffect(() => {
    async function loadData() {
      try {
        const [custRes, meRes] = await Promise.all([
          fetch('/api/agent/customers'),
          fetch('/api/auth/me').then(res => res.ok ? res.json() : null).catch(() => null)
        ]);

        if (custRes.ok) {
          const json = await custRes.json();
          if (json?.success && Array.isArray(json.data)) {
            setCustomers(json.data);
          }
        }
        if (meRes?.user?.name) {
          setSenderName(meRes.user.name);
        }
      } catch (err) {
        console.error('Failed to load data for bulk messaging:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, []);

  // Update template body when template selection changes
  const handleTemplateChange = (id: string) => {
    setTemplateId(id);
    const found = PREDEFINED_TEMPLATES.find(t => t.id === id);
    if (found) {
      setTemplateText(found.text);
    }
  };

  // Filter customers list by search query
  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    c.mobile.includes(searchQuery)
  );

  // Toggle selection for a single customer
  const toggleCustomer = (id: string) => {
    const next = new Set(selectedCustomerIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedCustomerIds(next);
  };

  // Toggle all filtered customers
  const toggleAllFiltered = () => {
    const next = new Set(selectedCustomerIds);
    const allFilteredSelected = filteredCustomers.every(c => next.has(c.id));

    if (allFilteredSelected) {
      // Unselect all filtered
      filteredCustomers.forEach(c => next.delete(c.id));
    } else {
      // Select all filtered
      filteredCustomers.forEach(c => next.add(c.id));
    }
    setSelectedCustomerIds(next);
  };

  // Extract manual contact lines
  const getManualContacts = (): { name: string; mobile: string }[] => {
    return manualContactsText
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0)
      .map((line, idx) => {
        // format could be: Mobile or Name,Mobile
        const parts = line.split(',');
        if (parts.length >= 2) {
          return { name: parts[0].trim(), mobile: parts[1].trim().replace(/\D/g, '') };
        }
        return { name: `Guest ${idx + 1}`, mobile: line.replace(/\D/g, '') };
      })
      .filter(c => c.mobile.length === 10);
  };

  // Build the list of active recipients (selected customers + manual contacts)
  const getRecipients = () => {
    const selectedCustomersList = customers
      .filter(c => selectedCustomerIds.has(c.id))
      .map(c => ({ id: c.id, name: c.name, mobile: c.mobile }));

    const manualList = getManualContacts().map((c, idx) => ({
      id: `manual-${idx}`,
      name: c.name,
      mobile: c.mobile
    }));

    return [...selectedCustomersList, ...manualList];
  };

  const recipients = getRecipients();

  // Helper to compile template string
  const compileMessage = (name: string) => {
    const replaced = templateText.replace(/\{Name\}/gi, name);
    return buildBrandedMessage(replaced, senderName);
  };

  // Dispatch individual WhatsApp web tab
  const dispatchMessage = (id: string, name: string, mobile: string) => {
    const rawMsg = compileMessage(name);
    const link = buildWhatsAppDeepLink(mobile, rawMsg);
    window.open(link, '_blank');
    setDispatchStatus(prev => ({ ...prev, [id]: 'sent' }));
  };

  // Reset sent progress tracking
  const resetProgress = () => {
    setDispatchStatus({});
  };

  const totalFilteredCount = filteredCustomers.length;
  const isAllFilteredSelected = totalFilteredCount > 0 && filteredCustomers.every(c => selectedCustomerIds.has(c.id));

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-emerald-200/80 bg-gradient-to-r from-emerald-50/90 via-teal-50/50 to-white p-6 shadow-sm border-t-4 border-t-emerald-600">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-800">Communication Suite</p>
        <h3 className="mt-2 text-2xl font-bold text-slate-950">Bulk Promotional Messaging</h3>
        <p className="mt-2 text-sm text-slate-700 font-medium max-w-3xl">
          Dispatch promotional service templates, seasonal greetings, or bulk reminders to your contact registry. Select existing customers or paste a list of contact numbers.
        </p>
      </header>

      {isLoading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-600 shadow-sm">
          Loading contact lists...
        </div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[1.2fr_1.8fr] items-start">
          
          {/* Left Column: Select Contacts */}
          <div className="space-y-5">
            {/* Existing Customers Selection */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
              <div className="flex justify-between items-center">
                <h4 className="font-semibold text-slate-900 text-sm flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-emerald-600" />
                  Select Registered Customers
                </h4>
                <span className="bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-full px-2 py-0.5 text-xs font-bold">
                  {selectedCustomerIds.size} Selected
                </span>
              </div>

              {/* Search bar */}
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search customer name or mobile..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-10 pr-4 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white transition"
                />
              </div>

              {/* Customers selection wrapper */}
              <div className="border border-slate-100 rounded-xl overflow-hidden">
                <div className="bg-slate-50 border-b border-slate-100 px-4 py-2 flex items-center justify-between text-xs font-semibold text-slate-600">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={isAllFilteredSelected}
                      onChange={toggleAllFiltered}
                      className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    Select All Filtered ({totalFilteredCount})
                  </label>
                </div>

                <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 [scrollbar-width:thin]">
                  {filteredCustomers.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-400 italic">No matching customers found.</div>
                  ) : (
                    filteredCustomers.map(c => {
                      const isSelected = selectedCustomerIds.has(c.id);
                      return (
                        <label 
                          key={c.id} 
                          className={`flex items-center gap-3 px-4 py-2.5 text-sm cursor-pointer select-none transition ${
                            isSelected ? 'bg-emerald-50/20' : 'hover:bg-slate-50/50'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleCustomer(c.id)}
                            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                          />
                          <div className="flex-1">
                            <p className="font-semibold text-slate-800 text-xs">{c.name}</p>
                            <p className="text-[10px] text-slate-500">{c.mobile}</p>
                          </div>
                        </label>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            {/* Custom/Manual Contact Imports */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
              <h4 className="font-semibold text-slate-900 text-sm flex items-center gap-1.5">
                <Plus className="h-4 w-4 text-emerald-600" />
                Paste Custom Contacts (Optional)
              </h4>
              <p className="text-[11px] text-slate-500 leading-normal">
                Enter mobile number per line. Optionally format as: <code className="bg-slate-100 px-1 py-0.5 rounded text-[10px]">Name,Mobile</code> (e.g. Ramesh,9876543210).
              </p>
              <textarea
                rows={4}
                placeholder="Ramesh,9876543210&#10;9988776655&#10;Suresh,9123456789"
                value={manualContactsText}
                onChange={(e) => setManualContactsText(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-emerald-500 focus:bg-white placeholder:text-slate-400 font-mono transition"
              />
            </div>
          </div>

          {/* Right Column: Message template & queue dispatcher */}
          <div className="space-y-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
              <h4 className="font-semibold text-slate-900 text-sm flex items-center gap-1.5">
                <MessageSquare className="h-4.5 w-4.5 text-emerald-600" />
                Compose Promotional Template
              </h4>

              {/* Template selector */}
              <div className="grid gap-2 text-xs text-slate-700">
                <span className="font-semibold uppercase tracking-[0.08em] text-slate-500">Template Type</span>
                <select
                  value={templateId}
                  onChange={(e) => handleTemplateChange(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                >
                  {PREDEFINED_TEMPLATES.map(t => (
                    <option key={t.id} value={t.id}>{t.label}</option>
                  ))}
                </select>
              </div>

              {/* Template Body Editor */}
              <div className="grid gap-2 text-xs text-slate-700">
                <span className="font-semibold uppercase tracking-[0.08em] text-slate-500">Message Body</span>
                <textarea
                  rows={4}
                  value={templateText}
                  onChange={(e) => setTemplateText(e.target.value)}
                  placeholder="Type your template message..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                />
                <span className="text-[10px] text-slate-500 italic">
                  Tip: Use <code className="bg-slate-100 px-1 py-0.5 rounded text-[9px] font-bold font-mono">{`{Name}`}</code> in template to automatically personalize the contact name.
                </span>
              </div>

              {/* Realtime message preview block */}
              {recipients.length > 0 && (
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-500 block">
                    Message Preview (for {recipients[0].name})
                  </span>
                  <div className="rounded-lg bg-white p-3 text-xs text-slate-800 border border-slate-100 shadow-sm leading-relaxed whitespace-pre-wrap">
                    {compileMessage(recipients[0].name)}
                  </div>
                </div>
              )}
            </div>

            {/* Dispatcher Queue list */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
              <div className="flex justify-between items-center">
                <h4 className="font-semibold text-slate-900 text-sm flex items-center gap-1.5">
                  <Send className="h-4.5 w-4.5 text-emerald-600" />
                  Dispatch Queue ({recipients.length} Recipient{recipients.length !== 1 ? 's' : ''})
                </h4>
                {recipients.length > 0 && (
                  <button
                    onClick={resetProgress}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    Reset Progress
                  </button>
                )}
              </div>

              {/* Informational Alert */}
              <div className="bg-blue-50 border border-blue-100 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-blue-800">
                <Info className="h-4 w-4 shrink-0 text-blue-600 mt-0.5" />
                <div className="space-y-1">
                  <span className="font-bold">How Bulk Sending Works:</span>
                  <p className="leading-relaxed">
                    Due to browser privacy bounds, auto-sending bulk WhatsApp is locked. We queue recipients. Click <span className="font-semibold">Send</span> consecutively to dispatch deep links via WhatsApp Web.
                  </p>
                </div>
              </div>

              {/* Queue Items */}
              <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden bg-white max-h-96 overflow-y-auto">
                {recipients.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-400 italic">
                    Select customers or enter custom contacts to generate the sending queue.
                  </div>
                ) : (
                  recipients.map((rec) => {
                    const isSent = dispatchStatus[rec.id] === 'sent';
                    return (
                      <div 
                        key={rec.id} 
                        className={`flex items-center justify-between gap-4 px-4 py-3 transition ${
                          isSent ? 'bg-slate-50 opacity-60' : 'hover:bg-slate-50/30'
                        }`}
                      >
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-slate-800 text-xs truncate">{rec.name}</p>
                          <p className="text-[10px] text-slate-500 font-mono mt-0.5">{rec.mobile}</p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          {isSent ? (
                            <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-600">
                              <CheckCircle className="h-3.5 w-3.5" />
                              Sent
                            </span>
                          ) : (
                            <button
                              onClick={() => dispatchMessage(rec.id, rec.name, rec.mobile)}
                              className="flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white transition shadow-sm cursor-pointer"
                            >
                              <ExternalLink className="h-3 w-3" />
                              Send
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

        </div>
      )}
    </section>
  );
}
