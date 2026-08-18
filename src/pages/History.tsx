import React, { useState, useEffect } from 'react';
import { usePayments, useCustomers } from '../hooks/useData';
import { useSettings } from '../hooks/useSettings';
import { generateWhatsAppMessage } from '../lib/whatsapp';
import { Card, CardContent } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { formatCurrency, formatDate } from '../lib/utils';
import { 
  Search, Filter, Download, FileSpreadsheet, Phone, Copy, 
  MessageCircle, RefreshCw, Smartphone, Monitor, ShieldAlert, 
  ShieldCheck, UserX, UserCheck, Calendar, Activity, CheckCircle2, XCircle
} from 'lucide-react';
import toast from 'react-hot-toast';
import { initAuth, googleSignIn, getAccessToken } from '../lib/googleAuth';
import { createSpreadsheet, updateSpreadsheet } from '../lib/sheets';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';

export default function History() {
  const { payments, loading } = usePayments();
  const { customers } = useCustomers();
  
  const [searchTerm, setSearchTerm] = useState('');
  const { templates } = useSettings();
  const [statusFilter, setStatusFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [needsAuth, setNeedsAuth] = useState(false);
  const [processingPhone, setProcessingPhone] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = initAuth(
      () => setNeedsAuth(false),
      () => setNeedsAuth(true)
    );
    return () => unsubscribe();
  }, []);

  const handleCopyNumber = (phoneNumber: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!phoneNumber || phoneNumber === '-') return;
    navigator.clipboard.writeText(phoneNumber);
    toast.success(`📱 Copied: ${phoneNumber}`, { icon: '📋' });
  };

  const getCustomerObj = (phoneNumber: string) => {
    if (!phoneNumber) return null;
    return customers.find(c => c.phoneNumber === phoneNumber);
  };

  const handleToggleBlock = async (phoneNumber: string, custName: string) => {
    const cust = getCustomerObj(phoneNumber);
    if (!cust) {
      toast.error('Customer profile not found');
      return;
    }

    const isCurrentlyBlocked = cust.status === 'blocked' || cust.isBlocked === true;
    const newStatus = isCurrentlyBlocked ? 'active' : 'blocked';
    const newIsBlocked = !isCurrentlyBlocked;

    setProcessingPhone(phoneNumber);
    try {
      await updateDoc(doc(db, 'customers', cust.id), {
        status: newStatus,
        isBlocked: newIsBlocked,
        updatedAt: serverTimestamp(),
      });
      if (newIsBlocked) {
        toast.error(`🚫 ${custName || cust.customerName} has been BLOCKED`);
      } else {
        toast.success(`🟢 ${custName || cust.customerName} is now ACTIVE`);
      }
    } catch (e: any) {
      toast.error('Failed to update status: ' + e.message);
    } finally {
      setProcessingPhone(null);
    }
  };

  const openWhatsApp = (payment: any) => {
    const phone = payment.phoneNumber;
    if (!phone) return;
    const num = phone.startsWith('974') ? phone : '974' + phone;
    
    let msg = '';
    if (payment.status === 'unpaid') {
            const valDays = payment.validityDays ? Number(payment.validityDays) : 30;
      let overdue = 0;
      let startStr = '-';
      let endStr = '-';
      if (payment.date) {
        const d = new Date(payment.date);
        if (!isNaN(d.getTime())) {
          const startFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
          startStr = startFormat.format(d);
          d.setDate(d.getDate() + valDays);
          endStr = startFormat.format(d);
          const msDiff = new Date().getTime() - d.getTime();
          if (msDiff > 0) overdue = Math.floor(msDiff / (1000 * 60 * 60 * 24));
        }
      }

      msg = `Hello ${payment.customerName},
Phone: ${payment.phoneNumber || '-'}

This is a message from OPS WiFi.

📅 Service Start Date: ${startStr}
📅 Service End Date: ${endStr}
⏳ Overdue: ${overdue} Days

📢 Payment Reminder
Your OPS WiFi subscription has been overdue.
Kindly renew your account as soon as possible, or we will disconnect the service.
Thank you`;
    } else {
      const validityDays = payment.validityDays ? Number(payment.validityDays) : 30;
      const takingDate = new Date(payment.date);
      const finishDate = new Date(takingDate);
      finishDate.setDate(finishDate.getDate() + validityDays);
      const formattedFinishDate = finishDate.toISOString().split('T')[0];

      msg = `🧾 *PAYMENT RECEIPT*\n\n` +
        `Hello ${payment.customerName},\n` +
        `Thank you for your payment! 🙏\n\n` +
        `*Amount:* QAR ${Number(payment.amount).toFixed(2)}\n` +
        `*Room/OPT:* ${payment.roomNumber || '-'}\n` +
        `*Status:* ${payment.status.toUpperCase()}\n` +
        `*Taking Date:* ${payment.date}\n` +
        `*Finish Date:* ${formattedFinishDate}\n` +
        `*Total Days:* ${validityDays} Days\n` +
        `*Ref:* ${payment.transactionId || payment.id.substring(0, 8).toUpperCase()}\n\n` +
        `OPS WiFi`;
    }
    window.open(`https://wa.me/${num}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  // Determine source of each transaction: Telegram vs Web App vs Renewal vs New
  const getSourceBadge = (p: any) => {
    const isBot = p.notes?.includes('Telegram') || p.transactionId?.startsWith('BOT-') || p.source === 'telegram';
    const isRenewal = p.paymentType === 'renewal' || p.notes?.toLowerCase().includes('renew');
    const isNew = p.paymentType === 'new';

    if (isBot) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-sky-100 text-sky-700 border border-sky-200">
          <Smartphone className="h-3 w-3" /> Telegram Bot
        </span>
      );
    }
    if (isRenewal) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-purple-100 text-purple-700 border border-purple-200">
          <RefreshCw className="h-3 w-3" /> Renewal
        </span>
      );
    }
    if (isNew) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-100 text-emerald-700 border border-emerald-200">
          🆕 New Customer
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
        <Monitor className="h-3 w-3" /> Web App
      </span>
    );
  };

  const filteredPayments = payments.filter(p => {
    const term = searchTerm.toLowerCase();
    const matchesSearch = 
      String(p.roomNumber || '').toLowerCase().includes(term) ||
      String(p.customerName || '').toLowerCase().includes(term) ||
      String(p.phoneNumber || '').toLowerCase().includes(term) ||
      String(p.transactionId || '').toLowerCase().includes(term) ||
      String(p.notes || '').toLowerCase().includes(term);
    
    if (!matchesSearch) return false;
    if (statusFilter !== 'all' && p.status !== statusFilter) return false;
    if (dateFilter && p.date !== dateFilter) return false;

    if (sourceFilter !== 'all') {
      const isBot = p.notes?.includes('Telegram') || p.transactionId?.startsWith('BOT-') || p.source === 'telegram';
      const isRenewal = p.paymentType === 'renewal' || p.notes?.toLowerCase().includes('renew');
      const isNew = p.paymentType === 'new';

      if (sourceFilter === 'telegram' && !isBot) return false;
      if (sourceFilter === 'web' && isBot) return false;
      if (sourceFilter === 'renewal' && !isRenewal) return false;
      if (sourceFilter === 'new' && !isNew) return false;
    }
    
    return true;
  });

  // Calculate metrics
  const totalAmount = filteredPayments.reduce((acc, p) => acc + (Number(p.amount) || 0), 0);
  const paidAmount = filteredPayments.filter(p => p.status === 'paid').reduce((acc, p) => acc + (Number(p.amount) || 0), 0);
  const unpaidAmount = filteredPayments.filter(p => p.status === 'unpaid').reduce((acc, p) => acc + (Number(p.amount) || 0), 0);
  const telegramCount = payments.filter(p => p.notes?.includes('Telegram') || p.transactionId?.startsWith('BOT-') || p.source === 'telegram').length;
  const webCount = payments.length - telegramCount;

  const exportToSheets = async () => {
    setIsExporting(true);
    let token = await getAccessToken();

    try {
      if (!token) {
        const result = await googleSignIn();
        if (result) {
          token = result.accessToken;
          setNeedsAuth(false);
        } else {
          throw new Error('Authentication failed');
        }
      }

      const dateStr = new Date().toISOString().split('T')[0];
      const spreadsheetTitle = `A_to_Z_Payment_History_${dateStr}`;
      
      const spreadsheet = await createSpreadsheet(spreadsheetTitle, token);
      
      const values = [
        ["S.L", "Customer Name", "Phone Number", "Room/OPT No.", "Amount (QAR)", "Status", "Source/Type", "Date", "Time", "Ref/TxID", "Notes"],
        ...filteredPayments.map((p, i) => [
          i + 1,
          p.customerName,
          p.phoneNumber || '-',
          p.roomNumber,
          p.amount,
          p.status?.toUpperCase(),
          p.notes?.includes('Telegram') ? 'Telegram Bot' : (p.paymentType || 'Web App'),
          p.date,
          p.time || '-',
          p.transactionId || '-',
          p.notes || '-'
        ])
      ];

      await updateSpreadsheet(spreadsheet.spreadsheetId, 'Sheet1!A1', values, token);
      
      toast.success(
        <div className="flex flex-col gap-1">
          <span>Exported A-to-Z History to Google Sheets!</span>
          <a href={spreadsheet.spreadsheetUrl} target="_blank" rel="noreferrer" className="text-blue-600 underline text-sm font-medium">
            Open Spreadsheet
          </a>
        </div>,
        { duration: 6000 }
      );
    } catch (error: any) {
      console.error(error);
      toast.error('Failed to export to Google Sheets');
      if (error.message?.includes('Auth') || error.message?.includes('401')) {
        setNeedsAuth(true);
      }
    } finally {
      setIsExporting(false);
    }
  };

  const downloadPDF = () => {
    import('../lib/pdfGenerator').then(({ generatePDFReport }) => {
      generatePDFReport(filteredPayments, 'A TO Z PAYMENT & ACTIVITY HISTORY REPORT');
      toast.success('PDF Generated Successfully');
    });
  };

  if (loading) return <div className="p-8 text-center text-slate-400">Loading history logs...</div>;

  return (
    <div className="space-y-6 max-w-7xl mx-auto py-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">A to Z Payment & Activity History</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800">
              Live Feed
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Complete real-time records of all payments, renewals, and updates from Web App & Telegram Bot
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button onClick={exportToSheets} disabled={isExporting} className="bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm">
            <FileSpreadsheet className="mr-2 h-4 w-4" />
            {isExporting ? 'Exporting...' : needsAuth ? 'Connect Google Sheets' : 'Export Sheets'}
          </Button>
          <Button onClick={downloadPDF} className="bg-blue-600 text-white hover:bg-blue-700 shadow-sm">
            <Download className="mr-2 h-4 w-4" />
            Download PDF
          </Button>
        </div>
      </div>

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs font-semibold text-slate-400 uppercase">Total Records</div>
          <div className="text-2xl font-bold text-slate-800 mt-1">{filteredPayments.length}</div>
          <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-2">
            <span>📱 Bot: {telegramCount}</span>
            <span>💻 App: {webCount}</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs font-semibold text-slate-400 uppercase">Total Volume</div>
          <div className="text-2xl font-bold text-slate-800 mt-1">{formatCurrency(totalAmount)}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Across {filteredPayments.length} payments</div>
        </div>

        <div className="bg-emerald-50/60 p-4 rounded-xl border border-emerald-200 shadow-xs">
          <div className="text-xs font-semibold text-emerald-700 uppercase flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5" /> Total Paid
          </div>
          <div className="text-2xl font-bold text-emerald-800 mt-1">{formatCurrency(paidAmount)}</div>
          <div className="text-[11px] text-emerald-600 mt-0.5">Cleared balances</div>
        </div>

        <div className="bg-rose-50/60 p-4 rounded-xl border border-rose-200 shadow-xs">
          <div className="text-xs font-semibold text-rose-700 uppercase flex items-center gap-1">
            <XCircle className="h-3.5 w-3.5" /> Total Unpaid
          </div>
          <div className="text-2xl font-bold text-rose-800 mt-1">{formatCurrency(unpaidAmount)}</div>
          <div className="text-[11px] text-rose-600 mt-0.5">Pending collection</div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <Card className="p-4 border-0 shadow-sm">
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input 
              placeholder="Search by Name, Phone Number, Room, TxID, Notes..." 
              className="pl-9 h-11 bg-slate-50 border-slate-200 text-sm"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-2 min-w-[150px]">
            <Filter className="h-4 w-4 text-slate-400 shrink-0" />
            <select 
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="h-11 w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-700"
            >
              <option value="all">All Status</option>
              <option value="paid">🟢 Paid Only</option>
              <option value="unpaid">🔴 Unpaid Only</option>
            </select>
          </div>

          {/* Source / Type Filter */}
          <div className="flex items-center gap-2 min-w-[170px]">
            <select 
              value={sourceFilter}
              onChange={e => setSourceFilter(e.target.value)}
              className="h-11 w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-700"
            >
              <option value="all">🌐 All Channels</option>
              <option value="telegram">📱 Telegram Bot Only</option>
              <option value="web">💻 Web App Only</option>
              <option value="renewal">🔄 Renewals Only</option>
              <option value="new">🆕 New Customers Only</option>
            </select>
          </div>

          {/* Date Filter */}
          <div className="flex items-center gap-2">
            <Input 
              type="date"
              value={dateFilter}
              onChange={e => setDateFilter(e.target.value)}
              className="h-11 w-auto bg-slate-50 border-slate-200 text-sm"
            />
            {dateFilter && (
              <Button variant="ghost" onClick={() => setDateFilter('')} className="h-11 px-3 text-slate-500 hover:text-slate-900">
                Clear
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* History Records Table */}
      <Card className="border-0 shadow-sm overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-100 font-semibold">
                <tr>
                  <th className="px-4 py-3.5">S.L</th>
                  <th className="px-4 py-3.5">Customer Name</th>
                  <th className="px-4 py-3.5">Phone (Click to copy)</th>
                  <th className="px-4 py-3.5">Room/OPT</th>
                  <th className="px-4 py-3.5">Amount</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Source / Type</th>
                  <th className="px-4 py-3.5">Date & Time</th>
                  <th className="px-4 py-3.5">Ref/TxID</th>
                  <th className="px-4 py-3.5 text-center">Block Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filteredPayments.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-6 py-12 text-center text-slate-400">
                      No activity history records found matching your filters.
                    </td>
                  </tr>
                ) : (
                  filteredPayments.map((payment, index) => {
                    const cust = getCustomerObj(payment.phoneNumber);
                    const isBlocked = cust?.status === 'blocked' || cust?.isBlocked === true;

                    return (
                      <tr key={payment.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-4 py-3.5 font-medium text-slate-400">{index + 1}</td>
                        <td className="px-4 py-3.5 font-semibold text-slate-900">
                          {payment.customerName}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={(e) => handleCopyNumber(payment.phoneNumber, e)}
                              className="inline-flex items-center gap-1 px-2 py-1 bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 rounded-md text-xs font-mono font-medium transition-colors border border-slate-200 cursor-pointer group"
                              title="Click to copy number"
                            >
                              <Phone className="h-3 w-3 text-slate-400 group-hover:text-blue-600" />
                              <span>{payment.phoneNumber || '-'}</span>
                              <Copy className="h-3 w-3 text-slate-400 group-hover:text-blue-600" />
                            </button>
                            {payment.phoneNumber && (
                              <button 
                                onClick={() => openWhatsApp(payment)}
                                className="p-1 text-emerald-600 hover:bg-emerald-50 rounded transition-colors"
                                title="Send WhatsApp Message"
                              >
                                <MessageCircle className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-slate-600 font-medium">{payment.roomNumber}</td>
                        <td className="px-4 py-3.5 font-bold text-slate-900">{formatCurrency(payment.amount)}</td>
                        <td className="px-4 py-3.5">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            payment.status === 'paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                          }`}>
                            {payment.status === 'paid' ? 'PAID' : 'UNPAID'}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          {getSourceBadge(payment)}
                        </td>
                        <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">
                          <div className="font-medium">{formatDate(payment.date)}</div>
                          <div className="text-[11px] text-slate-400">{payment.time || '-'}</div>
                        </td>
                        <td className="px-4 py-3.5 text-slate-500 font-mono text-xs max-w-[120px] truncate" title={payment.transactionId}>
                          {payment.transactionId || '-'}
                        </td>
                        {/* Direct Block / Unblock Action */}
                        <td className="px-4 py-3.5 text-center">
                          {payment.phoneNumber ? (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={processingPhone === payment.phoneNumber}
                              onClick={() => handleToggleBlock(payment.phoneNumber, payment.customerName)}
                              className={`h-7 px-2.5 text-[11px] font-semibold rounded-md transition-all ${
                                isBlocked 
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100' 
                                  : 'bg-rose-50 text-rose-700 border-rose-300 hover:bg-rose-100'
                              }`}
                              title={isBlocked ? "Unblock Customer" : "Block Customer"}
                            >
                              {isBlocked ? (
                                <span className="flex items-center gap-1">
                                  <UserCheck className="h-3 w-3" /> Unblock
                                </span>
                              ) : (
                                <span className="flex items-center gap-1">
                                  <UserX className="h-3 w-3" /> Block
                                </span>
                              )}
                            </Button>
                          ) : (
                            <span className="text-xs text-slate-300">-</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
