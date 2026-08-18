import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, query, orderBy, onSnapshot, doc, deleteDoc, writeBatch, where, getDocs, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import toast from 'react-hot-toast';
import { formatCurrency } from '../lib/utils';
import { 
  Trash2, MessageCircle, Edit, RefreshCcw, Search, ShieldAlert, ShieldCheck, 
  Copy, Users, UserCheck, UserX, Phone, Home, Filter, UserPlus, History, AlertCircle, Download 
} from 'lucide-react';
import { recordActivityLog } from '../lib/activityLogger';
import { useSettings } from '../hooks/useSettings';

export default function Customers() {
  const { templates } = useSettings();
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'blocked' | 'unpaid' | 'new' | 'old' | 'duplicates'>('all');
    const [processingId, setProcessingId] = useState<string | null>(null);
  const [editCustomer, setEditCustomer] = useState<any>(null);
  const [editFormData, setEditFormData] = useState({
    customerName: '',
    phoneNumber: '',
    roomNumber: '',
    monthlyAmount: ''
  });

  const openEdit = (c: any) => {
    setEditCustomer(c);
    setEditFormData({
      customerName: c.customerName || '',
      phoneNumber: c.phoneNumber || '',
      roomNumber: c.roomNumber || '',
      monthlyAmount: (c.monthlyAmount || '').toString()
    });
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editCustomer) return;
    try {
      await updateDoc(doc(db, 'customers', editCustomer.id), {
        customerName: editFormData.customerName,
        phoneNumber: editFormData.phoneNumber,
        roomNumber: editFormData.roomNumber,
        monthlyAmount: Number(editFormData.monthlyAmount)
      });
      toast.success('Customer Updated Successfully');
      setEditCustomer(null);
    } catch (error: any) {
      toast.error('Failed to update customer: ' + error.message);
    }
  };


  useEffect(() => {
    const q = query(collection(db, 'customers'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      const custData = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setCustomers(custData);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const handleCopyNumber = (phoneNumber: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!phoneNumber) return;
    navigator.clipboard.writeText(phoneNumber);
    toast.success(`📱 Copied: ${phoneNumber}`, { icon: '📋' });
  };

  const handleToggleBlock = async (c: any) => {
    const isCurrentlyBlocked = c.status === 'blocked' || c.isBlocked === true;
    const newStatus = isCurrentlyBlocked ? 'active' : 'blocked';
    const newIsBlocked = !isCurrentlyBlocked;
    
    setProcessingId(c.id);
    try {
      await updateDoc(doc(db, 'customers', c.id), {
        status: newStatus,
        isBlocked: newIsBlocked,
        updatedAt: serverTimestamp(),
      });
      if (newIsBlocked) {
        toast.error(`🚫 ${c.customerName} has been BLOCKED`);
      } else {
        toast.success(`🟢 ${c.customerName} is now ACTIVE`);
      }

      // Record Activity Log
      await recordActivityLog({
        actionType: newIsBlocked ? 'customer_blocked' : 'customer_unblocked',
        title: newIsBlocked ? `Customer Blocked: ${c.customerName}` : `Customer Unblocked: ${c.customerName}`,
        customerName: c.customerName,
        phoneNumber: c.phoneNumber,
        roomNumber: c.roomNumber,
        previousStatus: isCurrentlyBlocked ? 'blocked' : 'active',
        newStatus: newStatus,
        previousPaid: c.totalPaid || 0,
        newPaid: c.totalPaid || 0,
        previousUnpaid: c.totalUnpaid || 0,
        newUnpaid: c.totalUnpaid || 0,
        source: 'web',
        details: `Customer status changed from ${isCurrentlyBlocked ? 'BLOCKED' : 'ACTIVE'} to ${newStatus.toUpperCase()}. Room: ${c.roomNumber}.`,
      });
    } catch (e: any) {
      toast.error('Failed to update customer status: ' + e.message);
    } finally {
      setProcessingId(null);
    }
  };

  const handleRenew = (c: any) => {
    navigate('/renew', {
      state: {
        phoneNumber: c.phoneNumber,
        customerName: c.customerName,
        roomNumber: c.roomNumber,
        amount: c.monthlyAmount || ''
      }
    });
  };

  const handleDelete = async (id: string, phoneNumber: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete ${name} and all payment history?`)) return;
    
    try {
      const q = query(collection(db, 'payments'), where('phoneNumber', '==', phoneNumber));
      const pSnap = await getDocs(q);
      
      const batch = writeBatch(db);
      pSnap.docs.forEach((d) => {
        batch.delete(doc(db, 'payments', d.id));
      });
      batch.delete(doc(db, 'customers', id));
      
      await batch.commit();

      // Record Activity Log
      await recordActivityLog({
        actionType: 'customer_deleted',
        title: `Customer Deleted: ${name}`,
        customerName: name,
        phoneNumber: phoneNumber,
        source: 'web',
        details: `Deleted customer ${name} (${phoneNumber}) along with ${pSnap.size} payment transaction records.`,
      });

      toast.success(`Deleted ${name} and payment history`);
    } catch (e) {
      toast.error('Failed to delete customer');
    }
  };

  const openWhatsApp = (c: any) => {
    const num = c.phoneNumber?.startsWith('974') ? c.phoneNumber : '974' + c.phoneNumber;
    
    let daysPassed = 0;
    if (c.lastPaymentDate) {
      const diffTime = Math.abs(new Date().getTime() - new Date(c.lastPaymentDate).getTime());
      daysPassed = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    }
    const validityDays = c.validityDays || 31;
    const isExpired = daysPassed > validityDays;
    const isUnpaid = c.paymentStatus === 'unpaid' || c.totalUnpaid > 0 || isExpired;
    
    let msg = '';
    if (isUnpaid) {
            const baseDate = c.lastPaymentDate || c.joinDate;
      const valDays = c.validityDays ? Number(c.validityDays) : 30;
      let overdue = 0;
      let startStr = '-';
      let endStr = '-';
      if (baseDate) {
        const d = new Date(baseDate);
        if (!isNaN(d.getTime())) {
          const startFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
          startStr = startFormat.format(d);
          d.setDate(d.getDate() + valDays);
          endStr = startFormat.format(d);
          const msDiff = new Date().getTime() - d.getTime();
          if (msDiff > 0) overdue = Math.floor(msDiff / (1000 * 60 * 60 * 24));
        }
      }

      msg = `Hello ${c.customerName},
Phone: ${c.phoneNumber || '-'}

This is a message from OPS WiFi.

📅 Service Start Date: ${startStr}
📅 Service End Date: ${endStr}
⏳ Overdue: ${overdue} Days

📢 Payment Reminder
Your OPS WiFi subscription has been overdue.
Kindly renew your account as soon as possible, or we will disconnect the service.
Thank you`;
    } else {
      msg = `🧾 *INVOICE DETAILS*\nPayment Confirm \nName: ${c.customerName}\nAmount: QAR ${(c.lastPaymentAmount || 0).toFixed(2)}\nStatus: PAID \nDate: ${c.lastPaymentDate || '-'} this month\nRef: ${c.lastTransactionRef || ''}\n\nThank you!`;
    }
    window.open(`https://wa.me/${num}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const isCustomerNew = (c: any) => c.userType === 'new';
  const isCustomerOld = (c: any) => c.userType === 'old';

  const totalCount = customers.length;
  const activeCount = customers.filter(c => c.status !== 'blocked' && !c.isBlocked).length;
  const blockedCount = customers.filter(c => c.status === 'blocked' || c.isBlocked).length;
  const unpaidCount = customers.filter(c => c.paymentStatus === 'unpaid' || (c.totalUnpaid || 0) > 0).length;
  const newCount = customers.filter(isCustomerNew).length;
  const oldCount = customers.filter(isCustomerOld).length;


  const duplicatePhoneNumbers = useMemo(() => {
    const phoneCounts = new Map<string, number>();
    customers.forEach(c => {
      const p = (c.phoneNumber || '').trim();
      if (p) phoneCounts.set(p, (phoneCounts.get(p) || 0) + 1);
    });
    const dupes = new Set<string>();
    phoneCounts.forEach((count, phone) => {
      if (count > 1) dupes.add(phone);
    });
    return dupes;
  }, [customers]);

  const handleExportCSV = () => {
    if (customers.length === 0) return toast.error('No customers to export');
    
    // Create CSV content
    const headers = ['Name', 'Phone Number', 'Room/OPT', 'Status', 'Total Paid', 'Total Unpaid', 'Last Payment Date'];
    const rows = filteredCustomers.map(c => [
      c.customerName || '',
      c.phoneNumber || '',
      c.roomNumber || '',
      c.status === 'blocked' ? 'Blocked' : (c.paymentStatus === 'unpaid' || c.totalUnpaid > 0 ? 'Unpaid' : 'Active'),
      c.totalPaid || 0,
      c.totalUnpaid || 0,
      c.lastPaymentDate || ''
    ]);
    
    const csvContent = [
      headers.join(','),
      ...rows.map(r => r.map(cell => `"${cell}"`).join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `customers_export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredCustomers = customers.filter(c => {

    const isBlocked = c.status === 'blocked' || c.isBlocked === true;
    const isUnpaid = c.paymentStatus === 'unpaid' || (c.totalUnpaid || 0) > 0;
    const isNew = isCustomerNew(c);
    
    if (statusFilter === 'active' && isBlocked) return false;
    if (statusFilter === 'blocked' && !isBlocked) return false;
    if (statusFilter === 'unpaid' && !isUnpaid) return false;
    if (statusFilter === 'new' && !isNew) return false;
    if (statusFilter === 'old' && isNew) return false;

    const p = (c.phoneNumber || '').trim();
    if (statusFilter === 'duplicates' && !duplicatePhoneNumbers.has(p)) return false;


    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      const matchName = String(c.customerName || '').toLowerCase().includes(term);
      const matchPhone = String(c.phoneNumber || '').toLowerCase().includes(term);
      const matchRoom = String(c.roomNumber || '').toLowerCase().includes(term);
      return matchName || matchPhone || matchRoom;
    }
    return true;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto py-6">
      {/* Header & Stats */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 tracking-tight">Customer Management</h1>
          <p className="text-sm text-slate-500 mt-1">Manage, block/unblock, and renew customer subscriptions</p>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={handleExportCSV} variant="outline" className="bg-white hover:bg-slate-50 text-slate-700 border-slate-200">
            <Download className="h-4 w-4 mr-2" /> Export
          </Button>
          <Button onClick={() => navigate('/payments/add')} className="bg-blue-600 hover:bg-blue-700 shadow-md">
            Add New Customer
          </Button>
        </div>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-3">
        <button
          onClick={() => setStatusFilter('all')}
          className={`p-4 rounded-xl border transition-all text-left flex items-center justify-between ${
            statusFilter === 'all' 
              ? 'bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-600/20' 
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-3">
            <Users className="h-5 w-5 opacity-80" />
            <div>
              <div className="text-xs uppercase font-semibold opacity-75">All Customers</div>
              <div className="text-2xl font-bold">{totalCount}</div>
            </div>
          </div>
        </button>

        <button
          onClick={() => setStatusFilter('active')}
          className={`p-4 rounded-xl border transition-all text-left flex items-center justify-between ${
            statusFilter === 'active' 
              ? 'bg-emerald-600 text-white border-emerald-600 shadow-lg shadow-emerald-600/20' 
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-3">
            <UserCheck className="h-5 w-5 opacity-80" />
            <div>
              <div className="text-xs uppercase font-semibold opacity-75">Active</div>
              <div className="text-2xl font-bold">{activeCount}</div>
            </div>
          </div>
        </button>

        <button
          onClick={() => setStatusFilter('blocked')}
          className={`p-4 rounded-xl border transition-all text-left flex items-center justify-between ${
            statusFilter === 'blocked' 
              ? 'bg-rose-600 text-white border-rose-600 shadow-lg shadow-rose-600/20' 
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-3">
            <UserX className="h-5 w-5 opacity-80" />
            <div>
              <div className="text-xs uppercase font-semibold opacity-75">Blocked</div>
              <div className="text-2xl font-bold">{blockedCount}</div>
            </div>
          </div>
        </button>

        <button
          onClick={() => setStatusFilter('unpaid')}
          className={`p-4 rounded-xl border transition-all text-left flex items-center justify-between ${
            statusFilter === 'unpaid' 
              ? 'bg-amber-500 text-white border-amber-500 shadow-lg shadow-amber-500/20' 
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-3">
            <ShieldAlert className="h-5 w-5 opacity-80" />
            <div>
              <div className="text-xs uppercase font-semibold opacity-75">Unpaid / Due</div>
              <div className="text-2xl font-bold">{unpaidCount}</div>
            </div>
          </div>
        </button>
        <button
          onClick={() => setStatusFilter('new')}
          className={`p-4 rounded-xl border transition-all text-left flex items-center justify-between ${
            statusFilter === 'new' 
              ? 'bg-violet-600 text-white border-violet-600 shadow-lg shadow-violet-600/20' 
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-3">
            <UserPlus className="h-5 w-5 opacity-80" />
            <div>
              <div className="text-xs uppercase font-semibold opacity-75">New Users</div>
              <div className="text-2xl font-bold">{newCount}</div>
            </div>
          </div>
        </button>

        <button
          onClick={() => setStatusFilter('old')}
          className={`p-4 rounded-xl border transition-all text-left flex items-center justify-between ${
            statusFilter === 'old' 
              ? 'bg-slate-600 text-white border-slate-600 shadow-lg shadow-slate-600/20' 
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-3">
            <History className="h-5 w-5 opacity-80" />
            <div>
              <div className="text-xs uppercase font-semibold opacity-75">Old Users</div>
              <div className="text-2xl font-bold">{oldCount}</div>
            </div>
          </div>
        </button>

        <button
          onClick={() => setStatusFilter('duplicates')}
          className={`p-4 rounded-xl border transition-all text-left flex items-center justify-between ${
            statusFilter === 'duplicates' 
              ? 'bg-red-600 text-white border-red-600 shadow-lg shadow-red-600/20' 
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-3">
            <AlertCircle className="h-5 w-5 opacity-80 text-red-500" />
            <div>
              <div className="text-xs uppercase font-semibold opacity-75 whitespace-nowrap">Duplicates</div>
              <div className="text-2xl font-bold">{duplicatePhoneNumbers.size}</div>
            </div>
          </div>
        </button>
      </div>

      {/* Search Bar */}
      <Card className="p-4 border-0 shadow-sm">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
          <Input 
            placeholder="Search by Name, Phone Number, Room/OPT..." 
            className="pl-11 h-12 bg-slate-50 border-slate-200 text-base"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
      </Card>

      {/* Customers Table */}
      <Card className="border-0 shadow-sm overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3.5">S.L</th>
                  <th className="px-4 py-3.5">Customer Name</th>
                  <th className="px-4 py-3.5">Phone Number (Click to copy)</th>
                  <th className="px-4 py-3.5">Room/OPT</th>
                  <th className="px-4 py-3.5">Monthly Amt</th>
                  <th className="px-4 py-3.5">Paid / Unpaid</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-center">Block Action</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {loading ? (
                  <tr><td colSpan={9} className="p-8 text-center text-slate-400">Loading customers...</td></tr>
                ) : filteredCustomers.length === 0 ? (
                  <tr><td colSpan={9} className="p-8 text-center text-slate-400">No customers found matching your criteria.</td></tr>
                ) : (
                  filteredCustomers.map((c, i) => {
                    const isBlocked = c.status === 'blocked' || c.isBlocked === true;
                    return (
                      <tr key={c.id} className={`hover:bg-slate-50/80 transition-colors ${isBlocked ? 'bg-rose-50/30' : ''}`}>
                        <td className="px-4 py-3.5 font-medium text-slate-500">{i + 1}</td>
                        <td className="px-4 py-3.5 font-semibold text-slate-900">
                          {c.customerName}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={(e) => handleCopyNumber(c.phoneNumber, e)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 rounded-lg text-xs font-mono font-medium transition-colors border border-slate-200/80 shadow-xs cursor-pointer group"
                              title="Click to copy number"
                            >
                              <Phone className="h-3 w-3 text-slate-400 group-hover:text-blue-600" />
                              <span>{c.phoneNumber || '-'}</span>
                              <Copy className="h-3 w-3 text-slate-400 group-hover:text-blue-600" />
                            </button>
                            {c.phoneNumber && (
                              <button 
                                onClick={() => openWhatsApp(c)}
                                className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                                title="Send WhatsApp Message"
                              >
                                <MessageCircle className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-slate-600 font-medium">{c.roomNumber}</td>
                        <td className="px-4 py-3.5 font-bold text-slate-800">{formatCurrency(c.monthlyAmount || 0)}</td>
                        <td className="px-4 py-3.5">
                          <div className="text-xs space-y-0.5">
                            <div className="text-emerald-700 font-semibold">Paid: {formatCurrency(c.totalPaid || 0)}</div>
                            <div className={`font-semibold ${(c.totalUnpaid || 0) > 0 ? 'text-rose-600' : 'text-slate-400'}`}>
                              Unpaid: {formatCurrency(c.totalUnpaid || 0)}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          {isBlocked ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-700 border border-rose-200">
                              <ShieldAlert className="h-3 w-3" /> BLOCKED
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700 border border-emerald-200">
                              <ShieldCheck className="h-3 w-3" /> ACTIVE
                            </span>
                          )}
                        </td>
                        {/* Block / Unblock Toggle Button */}
                        <td className="px-4 py-3.5 text-center">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={processingId === c.id}
                            onClick={() => handleToggleBlock(c)}
                            className={`h-8 px-3 text-xs font-semibold rounded-lg transition-all ${
                              isBlocked 
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100' 
                                : 'bg-rose-50 text-rose-700 border-rose-300 hover:bg-rose-100'
                            }`}
                            title={isBlocked ? "Click to Unblock Customer" : "Click to Block Customer"}
                          >
                            {isBlocked ? (
                              <span className="flex items-center gap-1">
                                <UserCheck className="h-3.5 w-3.5" /> Unblock
                              </span>
                            ) : (
                              <span className="flex items-center gap-1">
                                <UserX className="h-3.5 w-3.5" /> Block
                              </span>
                            )}
                          </Button>
                        </td>
                        {/* Other Actions */}
                        <td className="px-4 py-3.5 text-right space-x-1.5 whitespace-nowrap">
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => handleRenew(c)} 
                            className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200 h-8 px-2.5" 
                            title="Renew Customer"
                          >
                            <RefreshCcw className="h-3.5 w-3.5 mr-1" /> Renew
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => handleDelete(c.id, c.phoneNumber, c.customerName)}
                            className="border-slate-200 hover:bg-rose-50 text-slate-500 hover:text-rose-600 h-8 px-2"
                            title="Delete Customer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => openEdit(c)}
                            className="border-slate-200 hover:bg-blue-50 text-slate-500 hover:text-blue-600 h-8 px-2"
                            title="Edit Customer"
                          >
                            <Edit className="h-3.5 w-3.5" />
                          </Button>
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
    
      {/* Edit Customer Modal */}
      {editCustomer && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-800">Edit Customer</h2>
              <button onClick={() => setEditCustomer(null)} className="text-slate-400 hover:text-slate-600">
                <Trash2 className="h-5 w-5 opacity-0" /> {/* Just for spacing or close icon if added */}
              </button>
            </div>
            <div className="p-6">
              <form onSubmit={handleEditSubmit} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Customer Name</label>
                  <Input required value={editFormData.customerName} onChange={e => setEditFormData({ ...editFormData, customerName: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Phone Number</label>
                  <Input required value={editFormData.phoneNumber} onChange={e => setEditFormData({ ...editFormData, phoneNumber: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Room/OPT No.</label>
                  <Input required value={editFormData.roomNumber} onChange={e => setEditFormData({ ...editFormData, roomNumber: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Monthly Amount (QAR)</label>
                  <Input required type="number" min="0" step="0.01" value={editFormData.monthlyAmount} onChange={e => setEditFormData({ ...editFormData, monthlyAmount: e.target.value })} />
                </div>
                <div className="pt-4 flex justify-end gap-2 border-t">
                  <Button type="button" variant="outline" onClick={() => setEditCustomer(null)}>Cancel</Button>
                  <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white">Save Changes</Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
</div>
  );
}
