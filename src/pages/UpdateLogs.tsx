import React, { useState, useMemo } from 'react';
import { useActivityLogs, useCustomers } from '../hooks/useData';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { 
  ClipboardList, Search, Filter, PlusCircle, ArrowRight, 
  Phone, MessageCircle, Copy, Download, RefreshCw, 
  ShieldAlert, ShieldCheck, Trash2, Edit3, UserCheck, 
  CreditCard, CheckCircle2, Clock, Sparkles, Send,
  FileSpreadsheet, ArrowUpRight, ArrowDownRight, Layers
} from 'lucide-react';
import toast from 'react-hot-toast';
import { formatCurrency, formatDate } from '../lib/utils';
import { recordActivityLog, ActivityActionType } from '../lib/activityLogger';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export default function UpdateLogs() {
  const { logs, loading } = useActivityLogs();
  const { customers } = useCustomers();

  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState<string>('all');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [selectedDate, setSelectedDate] = useState<string>('');
  
  // Manual Log Entry Modal/Form state
  const [isManualLogOpen, setIsManualLogOpen] = useState(false);
  const [manualTitle, setManualTitle] = useState('');
  const [manualCustomer, setManualCustomer] = useState('');
  const [manualPhone, setManualPhone] = useState('');
  const [manualRoom, setManualRoom] = useState('');
  const [manualAmount, setManualAmount] = useState('');
  const [manualPrevPaid, setManualPrevPaid] = useState('');
  const [manualNewPaid, setManualNewPaid] = useState('');
  const [manualDetails, setManualDetails] = useState('');
  const [submittingManual, setSubmittingManual] = useState(false);

  const handleCopyNumber = (phoneNumber?: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!phoneNumber || phoneNumber === '-') return;
    navigator.clipboard.writeText(phoneNumber);
    toast.success(`📱 Copied: ${phoneNumber}`, { icon: '📋' });
  };

  const handleSelectCustomer = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const custId = e.target.value;
    if (!custId) {
      setManualCustomer('');
      setManualPhone('');
      setManualRoom('');
      setManualPrevPaid('');
      setManualNewPaid('');
      return;
    }
    const found = customers.find(c => c.id === custId);
    if (found) {
      setManualCustomer(found.customerName || '');
      setManualPhone(found.phoneNumber || '');
      setManualRoom(found.roomNumber || '');
      setManualPrevPaid(String(found.totalPaid || 0));
      setManualNewPaid(String(found.totalPaid || 0));
    }
  };

  const handleSaveManualLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTitle.trim()) {
      toast.error('Please enter a title or log summary');
      return;
    }

    setSubmittingManual(true);
    try {
      await recordActivityLog({
        actionType: 'manual_note',
        title: manualTitle.trim(),
        customerName: manualCustomer.trim() || 'General Log / Admin Note',
        phoneNumber: manualPhone.trim(),
        roomNumber: manualRoom.trim(),
        amount: Number(manualAmount) || 0,
        previousPaid: Number(manualPrevPaid) || 0,
        newPaid: Number(manualNewPaid) || Number(manualPrevPaid) || 0,
        source: 'web',
        details: manualDetails.trim() || 'Admin manual update / note',
      });

      toast.success('Log entry added successfully!');
      setIsManualLogOpen(false);
      setManualTitle('');
      setManualCustomer('');
      setManualPhone('');
      setManualRoom('');
      setManualAmount('');
      setManualPrevPaid('');
      setManualNewPaid('');
      setManualDetails('');
    } catch (err: any) {
      toast.error('Failed to save log: ' + err.message);
    } finally {
      setSubmittingManual(false);
    }
  };

  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      const search = searchTerm.toLowerCase();
      const matchesSearch = 
        !search ||
        String(log.title || '').toLowerCase().includes(search) ||
        String(log.customerName || '').toLowerCase().includes(search) ||
        String(log.phoneNumber || '').toLowerCase().includes(search) ||
        String(log.roomNumber || '').toLowerCase().includes(search) ||
        String(log.transactionId || '').toLowerCase().includes(search) ||
        String(log.details || '').toLowerCase().includes(search) ||
        String(log.notes || '').toLowerCase().includes(search);

      const matchesAction = actionFilter === 'all' || log.actionType === actionFilter;
      const matchesSource = sourceFilter === 'all' || log.source === sourceFilter;
      const matchesDate = !selectedDate || log.date === selectedDate;

      return matchesSearch && matchesAction && matchesSource && matchesDate;
    });
  }, [logs, searchTerm, actionFilter, sourceFilter, selectedDate]);

  // Statistics
  const stats = useMemo(() => {
    let newCustomers = 0;
    let paymentsCount = 0;
    let renewalsCount = 0;
    let blockCount = 0;
    let totalVolume = 0;

    logs.forEach(l => {
      if (l.actionType === 'customer_created') newCustomers++;
      if (l.actionType === 'payment_added') paymentsCount++;
      if (l.actionType === 'renewal') renewalsCount++;
      if (l.actionType === 'customer_blocked' || l.actionType === 'customer_unblocked') blockCount++;
      if (l.amount) totalVolume += Number(l.amount);
    });

    return { newCustomers, paymentsCount, renewalsCount, blockCount, totalVolume, totalLogs: logs.length };
  }, [logs]);

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text('PayManage - Activity & Update Logs Report', 14, 20);
    doc.setFontSize(10);
    doc.text(`Generated on: ${new Date().toLocaleString()} | Total Logs: ${filteredLogs.length}`, 14, 28);

    const tableData = filteredLogs.map((l, i) => [
      i + 1,
      l.date + ' ' + (l.time || ''),
      l.title || l.actionType,
      l.customerName + (l.phoneNumber ? `\n(${l.phoneNumber})` : ''),
      l.roomNumber || '-',
      l.amount ? `QAR ${l.amount}` : '-',
      `Paid: ${l.previousPaid || 0} -> ${l.newPaid || 0}`,
      l.source === 'telegram' ? 'Telegram' : 'Web App',
    ]);

    autoTable(doc, {
      startY: 34,
      head: [['#', 'Date & Time', 'Action / Title', 'Customer (Phone)', 'Room', 'Amount', 'Paid (Before->After)', 'Source']],
      body: tableData,
      theme: 'grid',
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [11, 20, 55] }
    });

    doc.save(`Update_Logs_${new Date().toISOString().split('T')[0]}.pdf`);
    toast.success('PDF report exported');
  };

  const exportCSV = () => {
    const headers = ['#', 'Date', 'Time', 'Action Type', 'Title', 'Customer Name', 'Phone Number', 'Room', 'Amount', 'Previous Paid', 'New Paid', 'Previous Unpaid', 'New Unpaid', 'Status Before', 'Status After', 'Source', 'Ref', 'Details'];
    const rows = filteredLogs.map((l, i) => [
      i + 1,
      l.date,
      l.time || '',
      l.actionType,
      `"${(l.title || '').replace(/"/g, '""')}"`,
      `"${(l.customerName || '').replace(/"/g, '""')}"`,
      l.phoneNumber || '',
      l.roomNumber || '',
      l.amount || 0,
      l.previousPaid ?? 0,
      l.newPaid ?? 0,
      l.previousUnpaid ?? 0,
      l.newUnpaid ?? 0,
      l.previousStatus || '',
      l.newStatus || '',
      l.source || 'web',
      l.transactionId || '',
      `"${(l.details || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `PayManage_Update_Logs_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('CSV log report exported');
  };

  const getActionBadge = (type: ActivityActionType) => {
    switch (type) {
      case 'customer_created':
        return <Badge className="bg-emerald-500 hover:bg-emerald-600 text-white font-medium gap-1">🆕 New Customer</Badge>;
      case 'payment_added':
        return <Badge className="bg-blue-600 hover:bg-blue-700 text-white font-medium gap-1">💳 Payment Added</Badge>;
      case 'renewal':
        return <Badge className="bg-teal-600 hover:bg-teal-700 text-white font-medium gap-1">🔄 Renewal</Badge>;
      case 'customer_blocked':
        return <Badge className="bg-red-600 hover:bg-red-700 text-white font-medium gap-1">🚫 Blocked</Badge>;
      case 'customer_unblocked':
        return <Badge className="bg-green-600 hover:bg-green-700 text-white font-medium gap-1">🟢 Unblocked</Badge>;
      case 'payment_updated':
        return <Badge className="bg-amber-500 hover:bg-amber-600 text-white font-medium gap-1">✏️ Payment Updated</Badge>;
      case 'customer_updated':
        return <Badge className="bg-orange-500 hover:bg-orange-600 text-white font-medium gap-1">👤 Profile Updated</Badge>;
      case 'payment_deleted':
      case 'customer_deleted':
        return <Badge className="bg-rose-700 hover:bg-rose-800 text-white font-medium gap-1">🗑️ Deleted</Badge>;
      case 'manual_note':
      default:
        return <Badge className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium gap-1">📝 Custom Note / Log</Badge>;
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
              Update Logs
            </h1>
            <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
              Live Real-Time
            </Badge>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Complete audit trail of every customer addition, update, payment, status change, and balance calculation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button 
            onClick={() => setIsManualLogOpen(!isManualLogOpen)}
            className="bg-blue-600 hover:bg-blue-700 text-white font-medium shadow-sm"
          >
            <PlusCircle className="h-4 w-4 mr-2" />
            Write Custom Log / Note
          </Button>
          <Button variant="outline" onClick={exportCSV} className="bg-white hover:bg-slate-50">
            <FileSpreadsheet className="h-4 w-4 mr-1.5 text-emerald-600" />
            CSV
          </Button>
          <Button variant="outline" onClick={exportPDF} className="bg-white hover:bg-slate-50">
            <Download className="h-4 w-4 mr-1.5 text-blue-600" />
            PDF
          </Button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <Card className="bg-white border-0 shadow-sm p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Logs</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{stats.totalLogs}</p>
          <span className="text-[11px] text-blue-600 font-medium">All recorded updates</span>
        </Card>

        <Card className="bg-white border-0 shadow-sm p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">New Added</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{stats.newCustomers}</p>
          <span className="text-[11px] text-emerald-600 font-medium">New registrations</span>
        </Card>

        <Card className="bg-white border-0 shadow-sm p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Payments</p>
          <p className="text-2xl font-bold text-blue-600 mt-1">{stats.paymentsCount}</p>
          <span className="text-[11px] text-blue-600 font-medium">Payment events</span>
        </Card>

        <Card className="bg-white border-0 shadow-sm p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Renewals</p>
          <p className="text-2xl font-bold text-teal-600 mt-1">{stats.renewalsCount}</p>
          <span className="text-[11px] text-teal-600 font-medium">Monthly renewals</span>
        </Card>

        <Card className="bg-white border-0 shadow-sm p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Block Events</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">{stats.blockCount}</p>
          <span className="text-[11px] text-amber-600 font-medium">Status updates</span>
        </Card>

        <Card className="bg-white border-0 shadow-sm p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Volume</p>
          <p className="text-xl font-bold text-slate-900 mt-1 truncate">QAR {stats.totalVolume.toFixed(0)}</p>
          <span className="text-[11px] text-slate-500 font-medium">Recorded money</span>
        </Card>
      </div>

      {/* Manual Log Entry Collapsible Form */}
      {isManualLogOpen && (
        <Card className="border-2 border-blue-500 shadow-md bg-white">
          <CardHeader className="bg-blue-50/50 pb-3 border-b">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-blue-600" />
                <CardTitle className="text-lg font-bold text-slate-900">
                  Write Custom Log / Manual Update Note
                </CardTitle>
              </div>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => setIsManualLogOpen(false)}
                className="text-slate-500 hover:text-slate-700"
              >
                Cancel
              </Button>
            </div>
            <p className="text-xs text-slate-500">
              Add any custom remark, manual calculation adjustment, cash entry, or record note to the total activity log.
            </p>
          </CardHeader>
          <CardContent className="pt-4">
            <form onSubmit={handleSaveManualLog} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Log Title / Summary *
                  </label>
                  <Input 
                    placeholder="e.g. Manual Cash Collection / Customer Discount Given / Room Changed"
                    value={manualTitle}
                    onChange={e => setManualTitle(e.target.value)}
                    required
                    className="bg-slate-50"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Select Existing Customer (Optional)
                  </label>
                  <select 
                    onChange={handleSelectCustomer}
                    className="flex h-10 w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">-- Choose customer --</option>
                    {customers.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.customerName} ({c.phoneNumber || c.roomNumber})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Customer Name</label>
                  <Input 
                    placeholder="Customer name"
                    value={manualCustomer}
                    onChange={e => setManualCustomer(e.target.value)}
                    className="bg-slate-50"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Phone Number</label>
                  <Input 
                    placeholder="Phone number"
                    value={manualPhone}
                    onChange={e => setManualPhone(e.target.value)}
                    className="bg-slate-50 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Room / OPT No.</label>
                  <Input 
                    placeholder="Room/OPT"
                    value={manualRoom}
                    onChange={e => setManualRoom(e.target.value)}
                    className="bg-slate-50"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Amount (QAR)</label>
                  <Input 
                    type="number"
                    placeholder="Amount"
                    value={manualAmount}
                    onChange={e => setManualAmount(e.target.value)}
                    className="bg-slate-50"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">New Total Paid</label>
                  <Input 
                    type="number"
                    placeholder="New Paid"
                    value={manualNewPaid}
                    onChange={e => setManualNewPaid(e.target.value)}
                    className="bg-slate-50"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Detailed Notes / Remarks
                </label>
                <textarea
                  rows={2}
                  placeholder="Explain the update, what changed, reasons, previous vs new amounts, etc."
                  value={manualDetails}
                  onChange={e => setManualDetails(e.target.value)}
                  className="w-full rounded-md border border-slate-200 bg-slate-50 p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsManualLogOpen(false)}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={submittingManual}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  <Send className="h-4 w-4 mr-2" />
                  {submittingManual ? 'Saving Log...' : 'Save into Update Logs'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Filters Bar */}
      <Card className="border-0 shadow-sm p-4 bg-white">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-center">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input 
              placeholder="Search logs by name, phone, room, ref, note..." 
              className="pl-9 bg-slate-50 border-slate-200"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>

          <div>
            <select
              value={actionFilter}
              onChange={e => setActionFilter(e.target.value)}
              className="flex h-10 w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            >
              <option value="all">🔍 All Action Types ({logs.length})</option>
              <option value="customer_created">🆕 New Customers</option>
              <option value="payment_added">💳 Payment Added</option>
              <option value="renewal">🔄 Subscriptions Renewed</option>
              <option value="payment_updated">✏️ Payment Updates</option>
              <option value="customer_blocked">🚫 Customers Blocked</option>
              <option value="customer_unblocked">🟢 Customers Unblocked</option>
              <option value="customer_deleted">🗑️ Deletions</option>
              <option value="manual_note">📝 Custom Notes</option>
            </select>
          </div>

          <div>
            <select
              value={sourceFilter}
              onChange={e => setSourceFilter(e.target.value)}
              className="flex h-10 w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            >
              <option value="all">🌐 All Channels (Web & Bot)</option>
              <option value="web">💻 Web Application</option>
              <option value="telegram">📱 Telegram Bot</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Input 
              type="date"
              value={selectedDate}
              onChange={e => setSelectedDate(e.target.value)}
              className="bg-slate-50 border-slate-200 text-xs"
            />
            {(searchTerm || actionFilter !== 'all' || sourceFilter !== 'all' || selectedDate) && (
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => {
                  setSearchTerm('');
                  setActionFilter('all');
                  setSourceFilter('all');
                  setSelectedDate('');
                }}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Reset
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Logs Feed / Table */}
      <Card className="border-0 shadow-sm overflow-hidden bg-white">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2">
            <ClipboardList className="h-5 w-5 text-blue-600" />
            <h3 className="font-bold text-slate-800 text-base">
              Activity & Update Stream
            </h3>
            <span className="text-xs font-semibold px-2 py-0.5 bg-slate-200 text-slate-700 rounded-full">
              {filteredLogs.length} events
            </span>
          </div>
          <span className="text-xs text-slate-500 hidden sm:inline">
            Sorted newest first (Auto-updating)
          </span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-500 flex flex-col items-center justify-center">
            <RefreshCw className="h-8 w-8 animate-spin text-blue-600 mb-2" />
            <p>Loading activity logs...</p>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <Layers className="h-12 w-12 text-slate-300 mx-auto mb-3" />
            <p className="font-semibold text-slate-700">No logs found matching your criteria</p>
            <p className="text-sm mt-1 text-slate-400">
              Try adjusting your filters or write a custom log entry using the button above.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredLogs.map((log, index) => {
              const num = log.phoneNumber?.startsWith('974') ? log.phoneNumber : '974' + log.phoneNumber;
              const waLink = log.phoneNumber ? `https://wa.me/${num}` : '#';
              const hasFinancialChange = (log.previousPaid !== undefined && log.newPaid !== undefined) || log.amount;

              return (
                <div 
                  key={log.id || index}
                  className="p-4 md:p-5 hover:bg-slate-50/80 transition-colors flex flex-col gap-3"
                >
                  {/* Top Bar: Action badge, Channel, Date */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {getActionBadge(log.actionType)}
                      
                      {log.source === 'telegram' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-sky-50 text-sky-700 border border-sky-200 px-2 py-0.5 rounded-full">
                          📱 Telegram Bot
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 px-2 py-0.5 rounded-full">
                          💻 Web App
                        </span>
                      )}

                      <h4 className="font-bold text-slate-800 text-sm md:text-base">
                        {log.title}
                      </h4>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      <span>{log.date}</span>
                      <span>•</span>
                      <span>{log.time || '12:00 PM'}</span>
                    </div>
                  </div>

                  {/* Middle Content: Customer, Phone, Room, and Before/After values */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center bg-slate-50/70 p-3 rounded-xl border border-slate-100">
                    {/* Customer Info */}
                    <div className="md:col-span-5 flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800 text-sm">
                          {log.customerName}
                        </span>
                        {log.roomNumber && (
                          <span className="text-xs bg-white px-2 py-0.5 rounded border border-slate-200 text-slate-600 font-medium">
                            Room: {log.roomNumber}
                          </span>
                        )}
                      </div>

                      {log.phoneNumber && (
                        <div className="flex items-center gap-2 mt-0.5">
                          <button
                            onClick={(e) => handleCopyNumber(log.phoneNumber, e)}
                            className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-white hover:bg-blue-50 hover:text-blue-700 text-slate-700 rounded text-xs font-mono font-medium border border-slate-200 transition-colors"
                            title="Click to copy number"
                          >
                            <Copy className="h-3 w-3 text-slate-400" />
                            <span>{log.phoneNumber}</span>
                          </button>

                          <a
                            href={waLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded text-xs font-medium border border-emerald-200 transition-colors"
                          >
                            <MessageCircle className="h-3 w-3" />
                            <span>Chat</span>
                          </a>
                        </div>
                      )}
                    </div>

                    {/* Financial Before -> After (`koto taka cilo koto holo`) */}
                    <div className="md:col-span-7 flex flex-wrap items-center gap-3">
                      {log.amount !== undefined && log.amount > 0 && (
                        <div className="bg-white px-3 py-1.5 rounded-lg border border-slate-200 text-xs">
                          <span className="text-slate-500 block text-[10px] uppercase font-semibold">Amount</span>
                          <span className="font-bold text-slate-900">QAR {Number(log.amount).toFixed(2)}</span>
                        </div>
                      )}

                      {log.previousPaid !== undefined && log.newPaid !== undefined && (
                        <div className="bg-white px-3 py-1.5 rounded-lg border border-slate-200 text-xs flex items-center gap-2">
                          <div>
                            <span className="text-slate-500 block text-[10px] uppercase font-semibold">Paid Before</span>
                            <span className="font-semibold text-slate-700">QAR {Number(log.previousPaid).toFixed(0)}</span>
                          </div>
                          <ArrowRight className="h-3.5 w-3.5 text-blue-500 shrink-0" />
                          <div>
                            <span className="text-blue-600 block text-[10px] uppercase font-semibold">Paid After</span>
                            <span className="font-bold text-emerald-600">QAR {Number(log.newPaid).toFixed(0)}</span>
                          </div>
                        </div>
                      )}

                      {log.previousUnpaid !== undefined && log.newUnpaid !== undefined && (log.previousUnpaid > 0 || log.newUnpaid > 0) && (
                        <div className="bg-white px-3 py-1.5 rounded-lg border border-slate-200 text-xs flex items-center gap-2">
                          <div>
                            <span className="text-slate-500 block text-[10px] uppercase font-semibold">Unpaid Before</span>
                            <span className="font-semibold text-red-500">QAR {Number(log.previousUnpaid).toFixed(0)}</span>
                          </div>
                          <ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                          <div>
                            <span className="text-slate-700 block text-[10px] uppercase font-semibold">Unpaid After</span>
                            <span className="font-bold text-slate-800">QAR {Number(log.newUnpaid).toFixed(0)}</span>
                          </div>
                        </div>
                      )}

                      {log.previousStatus && log.newStatus && log.previousStatus !== log.newStatus && (
                        <div className="bg-white px-3 py-1.5 rounded-lg border border-slate-200 text-xs flex items-center gap-2">
                          <span className="text-slate-500 uppercase font-mono text-[11px] line-through">{log.previousStatus}</span>
                          <ArrowRight className="h-3 w-3 text-slate-400 shrink-0" />
                          <span className="font-bold text-blue-600 uppercase font-mono text-[11px]">{log.newStatus}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Details / Notes / Ref */}
                  {(log.details || log.notes || log.transactionId) && (
                    <div className="text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2 px-1">
                      <p className="text-slate-600">
                        {log.details || log.notes}
                      </p>
                      {log.transactionId && (
                        <span className="font-mono text-[11px] text-slate-400 bg-slate-100 px-2 py-0.5 rounded">
                          Ref: {log.transactionId}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
