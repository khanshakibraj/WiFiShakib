import React from 'react';
import { usePayments, useRooms, useCustomers } from '../hooks/useData';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { formatCurrency, formatDate } from '../lib/utils';
import { 
  Wallet, CheckCircle2, XCircle, Home, Users,
  Calendar as CalendarIcon, ChevronRight, Eye, Edit, Trash2, Plus, Download, FileText, MessageSquare
} from 'lucide-react';
import { format, isToday } from 'date-fns';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { doc, deleteDoc, updateDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import toast from 'react-hot-toast';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { recordActivityLog } from '../lib/activityLogger';

export default function Dashboard() {
  const { payments, loading: paymentsLoading } = usePayments();
  const { rooms, loading: roomsLoading } = useRooms();
  const { customers, loading: customersLoading } = useCustomers();

  const [editPayment, setEditPayment] = useState<any>(null);
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [editFormData, setEditFormData] = useState({
    amount: '', status: '', date: '', time: '', transactionId: '', notes: ''
  });

  const openEdit = (payment: any) => {
    setEditPayment(payment);
    setEditFormData({
      amount: payment.amount.toString(), status: payment.status, date: payment.date,
      time: payment.time || '', transactionId: payment.transactionId || '', notes: payment.notes || ''
    });
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editPayment) return;
    try {
      const amount = Number(editFormData.amount);
      const oldAmount = Number(editPayment.amount);
      const isPaid = editFormData.status === 'paid';
      const wasPaid = editPayment.status === 'paid';
      
      await updateDoc(doc(db, 'payments', editPayment.id), { ...editFormData, amount, createdAt: serverTimestamp() });
      
      if (editPayment.customerId) {
         const custRef = doc(db, 'customers', editPayment.customerId);
         const custDoc = await getDoc(custRef);
         if(custDoc.exists()) {
             const cData = custDoc.data();
             let totalPaid = cData.totalPaid || 0;
             let totalUnpaid = cData.totalUnpaid || 0;
             let totalPayment = cData.totalPayment || 0;
             if(wasPaid) { totalPaid -= oldAmount; totalPayment -= oldAmount; totalUnpaid += oldAmount; }
             if(isPaid) {
                 totalPaid += amount; totalPayment += amount; totalUnpaid = Math.max(0, totalUnpaid - amount);
             } else {
                 totalUnpaid += amount; totalPayment += amount;
             }
             await updateDoc(custRef, {
                 totalPaid, totalUnpaid, totalPayment, paymentStatus: editFormData.status,
                 lastPaymentDate: editFormData.date, lastPaymentAmount: amount, updatedAt: new Date()
             });

             // Record Activity Log
             await recordActivityLog({
               actionType: 'payment_updated',
               title: `Payment Updated: ${editPayment.customerName}`,
               customerName: editPayment.customerName,
               phoneNumber: editPayment.phoneNumber,
               roomNumber: editPayment.roomNumber,
               amount: amount,
               previousPaid: cData.totalPaid || 0,
               newPaid: totalPaid,
               previousUnpaid: cData.totalUnpaid || 0,
               newUnpaid: totalUnpaid,
               previousStatus: editPayment.status,
               newStatus: editFormData.status,
               source: 'web',
               date: editFormData.date,
               transactionId: editFormData.transactionId,
               details: `Payment updated from dashboard. Amount: QAR ${amount} (was QAR ${oldAmount}). Status: ${editPayment.status?.toUpperCase()} -> ${editFormData.status?.toUpperCase()}. Paid balance: QAR ${cData.totalPaid || 0} -> QAR ${totalPaid}. Unpaid balance: QAR ${cData.totalUnpaid || 0} -> QAR ${totalUnpaid}.`,
             });
         }
      }
      toast.success('Payment Updated Successfully');
      setEditPayment(null);
    } catch (error: any) {
      toast.error('Failed to update payment: ' + error.message);
    }
  };

  const handleDelete = async (paymentId: string) => {
    const payment = payments.find(p => p.id === paymentId);
    try {
      await deleteDoc(doc(db, 'payments', paymentId));

      if (payment) {
        await recordActivityLog({
          actionType: 'payment_deleted',
          title: `Payment Deleted: ${payment.customerName}`,
          customerName: payment.customerName,
          phoneNumber: payment.phoneNumber,
          roomNumber: payment.roomNumber,
          amount: payment.amount,
          source: 'web',
          date: payment.date,
          transactionId: payment.transactionId,
          details: `Deleted payment record of QAR ${payment.amount} (Ref: ${payment.transactionId || '-'}) for ${payment.customerName}.`,
        });
      }

      toast.success('Payment Deleted Successfully');
    } catch (error) {
      toast.error('Failed to delete payment');
    }
  };

  const navigate = useNavigate();

  if (paymentsLoading || roomsLoading || customersLoading) {
    return <div className="flex items-center justify-center h-full">Loading...</div>;
  }

  // Calculations
  const totalPayment = payments.reduce((sum, p) => sum + p.amount, 0);
  const totalPaid = payments.filter(p => p.status === 'paid').reduce((sum, p) => sum + p.amount, 0);
  const totalUnpaid = payments.filter(p => p.status === 'unpaid').reduce((sum, p) => sum + p.amount, 0);
  
  const todayCustomers = customers.filter(c => {
    if (c.createdAt && typeof c.createdAt.toDate === 'function') {
      const ds = c.createdAt.toDate().toISOString().split('T')[0];
      if (ds === selectedDate) return true;
    }
    if (c.createdAt && typeof c.createdAt === 'string' && c.createdAt.startsWith(selectedDate)) return true;
    if (c.joinDate === selectedDate) return true;
    return false;
  });
  const todayNewCustomers = todayCustomers.filter(c => c.userType === 'new').length;
  const todayOldCustomers = todayCustomers.filter(c => c.userType === 'old').length;
  const todayPayments = payments.filter(p => {
    if (p.date === selectedDate) return true;
    if (p.createdAt && typeof p.createdAt.toDate === 'function') {
      const ds = p.createdAt.toDate().toISOString().split('T')[0];
      if (ds === selectedDate) return true;
    }
    if (p.createdAt && typeof p.createdAt === 'string' && p.createdAt.startsWith(selectedDate)) return true;
    return false;
  });
  
  const todayRenewCustomers = todayPayments.filter(p => !todayCustomers.some(c => c.name === p.customerName || c.id === p.customerId)).length;
  const todayTotalPayment = todayPayments.reduce((sum, p) => sum + p.amount, 0);
  const todayPaid = todayPayments.filter(p => p.status === 'paid').reduce((sum, p) => sum + p.amount, 0);
  const todayUnpaid = todayPayments.filter(p => p.status === 'unpaid').reduce((sum, p) => sum + p.amount, 0);

  const handleCopyNumber = (phoneNumber: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!phoneNumber || phoneNumber === '-') return;
    navigator.clipboard.writeText(phoneNumber);
    toast.success(`📱 Copied: ${phoneNumber}`, { icon: '📋' });
  };

  const recentPayments = [...payments].sort((a: any, b: any) => {
    const timeA = a.updatedAt?.toMillis?.() || a.createdAt?.toMillis?.() || new Date(a.date + ' ' + (a.time || '00:00')).getTime() || 0;
    const timeB = b.updatedAt?.toMillis?.() || b.createdAt?.toMillis?.() || new Date(b.date + ' ' + (b.time || '00:00')).getTime() || 0;
    return timeB - timeA;
  }).slice(0, 10);
  
  const paidPercentage = totalPayment === 0 ? 0 : Math.round((totalPaid / totalPayment) * 100);
  const unpaidPercentage = totalPayment === 0 ? 0 : Math.round((totalUnpaid / totalPayment) * 100);

  const pieData = [
    { name: 'Paid', value: totalPaid, color: '#10b981' },
    { name: 'Unpaid', value: totalUnpaid, color: '#ef4444' }
  ];

  return (
    <div className="space-y-6">
      {/* Dashboard Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 mb-1">Dashboard</h2>
          <div className="flex items-center text-sm text-slate-500">
            <span>Home</span>
            <ChevronRight className="h-4 w-4 mx-1" />
            <span className="text-blue-600 font-medium">Dashboard</span>
          </div>
        </div>
        <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-xl shadow-sm border border-slate-100">
          <div className="bg-blue-50 p-2 rounded-lg">
            <CalendarIcon className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-700">{format(new Date(), 'dd MMMM yyyy')}</p>
            <p className="text-xs text-slate-500">{format(new Date(), 'EEEE, hh:mm a')}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        <div className="xl:col-span-3 space-y-6">
          {/* Main Top Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="bg-gradient-to-br from-indigo-500 to-purple-600 text-white border-0 shadow-lg shadow-purple-500/30 overflow-hidden relative">
              <div className="absolute -right-6 -top-6 w-24 h-24 bg-white/10 rounded-full blur-xl"></div>
              <CardContent className="p-6 relative z-10">
                <div className="flex justify-between items-start mb-4">
                  <div className="bg-white/20 p-3 rounded-2xl backdrop-blur-sm">
                    <Wallet className="h-6 w-6 text-white" />
                  </div>
                </div>
                <p className="text-white/80 text-sm font-medium mb-1">Total Payment</p>
                <h3 className="text-2xl font-bold">{formatCurrency(totalPayment)}</h3>
                <p className="text-white/60 text-xs mt-3">All Transactions</p>
              </CardContent>
            </Card>
            
            <Card className="bg-gradient-to-br from-emerald-400 to-teal-500 text-white border-0 shadow-lg shadow-emerald-500/30 overflow-hidden relative">
              <div className="absolute -right-6 -top-6 w-24 h-24 bg-white/10 rounded-full blur-xl"></div>
              <CardContent className="p-6 relative z-10">
                <div className="flex justify-between items-start mb-4">
                  <div className="bg-white/20 p-3 rounded-2xl backdrop-blur-sm">
                    <CheckCircle2 className="h-6 w-6 text-white" />
                  </div>
                </div>
                <p className="text-white/80 text-sm font-medium mb-1">Total Paid</p>
                <h3 className="text-2xl font-bold">{formatCurrency(totalPaid)}</h3>
                <p className="text-white/60 text-xs mt-3">{paidPercentage}% of Total</p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-rose-400 to-red-500 text-white border-0 shadow-lg shadow-red-500/30 overflow-hidden relative">
              <div className="absolute -right-6 -top-6 w-24 h-24 bg-white/10 rounded-full blur-xl"></div>
              <CardContent className="p-6 relative z-10">
                <div className="flex justify-between items-start mb-4">
                  <div className="bg-white/20 p-3 rounded-2xl backdrop-blur-sm">
                    <XCircle className="h-6 w-6 text-white" />
                  </div>
                </div>
                <p className="text-white/80 text-sm font-medium mb-1">Total Unpaid</p>
                <h3 className="text-2xl font-bold">{formatCurrency(totalUnpaid)}</h3>
                <p className="text-white/60 text-xs mt-3">{unpaidPercentage}% of Total</p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-0 shadow-lg shadow-blue-500/30 overflow-hidden relative">
              <div className="absolute -right-6 -top-6 w-24 h-24 bg-white/10 rounded-full blur-xl"></div>
              <CardContent className="p-6 relative z-10">
                <div className="flex justify-between items-start mb-4">
                  <div className="bg-white/20 p-3 rounded-2xl backdrop-blur-sm">
                    <Users className="h-6 w-6 text-white" />
                  </div>
                </div>
                <p className="text-white/80 text-sm font-medium mb-1">Total Customers</p>
                <h3 className="text-2xl font-bold">{customers.length}</h3>
                
              </CardContent>
            </Card>
          </div>



          {/* Today's Summary */}
          <Card className="border-0 shadow-sm">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between flex-wrap gap-4">
              <h3 className="text-base font-bold text-slate-800">Daily Summary</h3>
              <div className="flex items-center gap-2">
                 <span className="text-sm font-medium text-slate-500">Filter Date:</span>
                 <input 
                   type="date" 
                   className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-700 bg-slate-50"
                   value={selectedDate}
                   onChange={e => setSelectedDate(e.target.value)}
                 />
              </div>
            </div>
            <CardContent className="p-0">
              <div className="grid grid-cols-1 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-slate-100">
                <div className="p-6 flex items-center gap-4">
                  <div className="h-12 w-12 rounded-full bg-blue-50 flex items-center justify-center shrink-0">
                    <Users className="h-6 w-6 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-500 mb-1">
                      Customers {selectedDate === format(new Date(), 'yyyy-MM-dd') ? 'Added Today' : `Added on ${format(new Date(selectedDate), 'MMM d')}`}
                    </p>
                    <div className="flex items-center gap-1.5 flex-wrap">
                       <span className="text-[11px] font-bold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">New: {todayNewCustomers}</span>
                       <span className="text-[11px] font-bold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">Old: {todayOldCustomers}</span>
                       <span className="text-[11px] font-bold text-slate-700 bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded">Renew: {todayRenewCustomers}</span>
                    </div>
                  </div>
                </div>
                <div className="p-6 flex items-center gap-4">
                  <div className="h-12 w-12 rounded-full bg-indigo-50 flex items-center justify-center shrink-0">
                    <Wallet className="h-6 w-6 text-indigo-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-500 mb-1">Daily Total Payment</p>
                    <h3 className="text-xl font-bold text-indigo-700">{formatCurrency(todayTotalPayment)}</h3>
                  </div>
                </div>
                <div className="p-6 flex items-center gap-4">
                  <div className="h-12 w-12 rounded-full bg-emerald-50 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="h-6 w-6 text-emerald-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-500 mb-1">Daily Paid</p>
                    <h3 className="text-xl font-bold text-emerald-600">{formatCurrency(todayPaid)}</h3>
                  </div>
                </div>
                <div className="p-6 flex items-center gap-4">
                  <div className="h-12 w-12 rounded-full bg-rose-50 flex items-center justify-center shrink-0">
                    <XCircle className="h-6 w-6 text-rose-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-500 mb-1">Daily Unpaid</p>
                    <h3 className="text-xl font-bold text-rose-600">{formatCurrency(todayUnpaid)}</h3>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Recent Payments Mini List */}
          <Card className="border-0 shadow-sm">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-800">Recent Payments</h3>
              <button onClick={() => navigate('/history')} className="text-xs font-semibold text-blue-600 hover:text-blue-700">View All</button>
            </div>
            <CardContent className="p-0">
              <div className="divide-y divide-slate-100">
                {recentPayments.slice(0, 5).map((payment) => (
                  <div key={payment.id} className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${
                        payment.status === 'paid' ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'
                      }`}>
                        {payment.status === 'paid' ? <CheckCircle2 className="h-5 w-5" /> : <XCircle className="h-5 w-5" />}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-800">{payment.roomNumber} - {payment.customerName}</p>
                        <p className="text-[11px] text-slate-500">{payment.status === 'paid' ? 'Paid' : 'Unpaid'} • {payment.time}</p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <div className={`text-sm font-bold ${payment.status === 'paid' ? 'text-emerald-600' : 'text-slate-700'}`}>
                        {formatCurrency(payment.amount)}
                      </div>
                      <button onClick={(e) => {
                              e.stopPropagation();
                              const text = `Hello ${payment.customerName}, your payment of ${payment.amount} QAR has been received. Status: ${payment.status === 'paid' ? 'Paid' : 'Unpaid'}. Room: ${payment.roomNumber}. Thanks!`;
                              const url = `https://wa.me/${payment.phoneNumber?.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(text)}`;
                              window.open(url, '_blank');
                            }} className="flex items-center gap-1 p-1 text-xs font-medium text-green-600 hover:bg-green-50 rounded-md transition-colors" title="Send WhatsApp SMS">
                              <MessageSquare className="h-3 w-3" /> SMS
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card></div>

        {/* Right Sidebar */}
        <div className="space-y-6">
          {/* Payment Overview Chart */}
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-2 border-b border-slate-100">
              <CardTitle className="text-base">Payment Overview</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="flex items-center">
                <div className="w-32 h-32 relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={40}
                        outerRadius={55}
                        paddingAngle={5}
                        dataKey="value"
                        stroke="none"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => formatCurrency(value as number)} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-xl font-bold text-slate-800">{paidPercentage}%</span>
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider">Paid</span>
                  </div>
                </div>
                <div className="flex-1 ml-4 space-y-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
                      <span className="text-sm font-medium text-slate-700">Paid</span>
                    </div>
                    <p className="text-xs text-slate-500 ml-5">{formatCurrency(totalPaid)} ({paidPercentage}%)</p>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-3 h-3 rounded-full bg-rose-500"></div>
                      <span className="text-sm font-medium text-slate-700">Unpaid</span>
                    </div>
                    <p className="text-xs text-slate-500 ml-5">{formatCurrency(totalUnpaid)} ({unpaidPercentage}%)</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-4 border-b border-slate-100">
              <CardTitle className="text-base">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-slate-100">
                <button onClick={() => navigate('/payments/add')} className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors text-left group">
                  <div>
                    <p className="text-sm font-bold text-slate-800 mb-0.5 group-hover:text-blue-600 transition-colors">Add New Payment</p>
                    <p className="text-xs text-slate-500">Add a new payment record</p>
                  </div>
                  <div className="h-8 w-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 group-hover:bg-blue-100 transition-colors">
                    <Plus className="h-4 w-4" />
                  </div>
                </button>
                <button onClick={() => navigate('/reports')} className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors text-left group">
                  <div>
                    <p className="text-sm font-bold text-slate-800 mb-0.5 group-hover:text-blue-600 transition-colors">Download PDF Report</p>
                    <p className="text-xs text-slate-500">Download payment history PDF</p>
                  </div>
                  <div className="h-8 w-8 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 group-hover:bg-indigo-100 transition-colors">
                    <Download className="h-4 w-4" />
                  </div>
                </button>
                <button onClick={() => navigate('/history')} className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors text-left group">
                  <div>
                    <p className="text-sm font-bold text-slate-800 mb-0.5 group-hover:text-blue-600 transition-colors">View Payment History</p>
                    <p className="text-xs text-slate-500">View all payment history</p>
                  </div>
                  <div className="h-8 w-8 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600 group-hover:bg-emerald-100 transition-colors">
                    <FileText className="h-4 w-4" />
                  </div>
                </button>
                <button onClick={() => navigate('/rooms')} className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors text-left group">
                  <div>
                    <p className="text-sm font-bold text-slate-800 mb-0.5 group-hover:text-blue-600 transition-colors">Manage Rooms</p>
                    <p className="text-xs text-slate-500">Add, edit or remove rooms</p>
                  </div>
                  <div className="h-8 w-8 rounded-full bg-purple-50 flex items-center justify-center text-purple-600 group-hover:bg-purple-100 transition-colors">
                    <Home className="h-4 w-4" />
                  </div>
                </button>
              </div>
            </CardContent>
          </Card>

          {/* Recent Transactions Table */}
          <Card className="border-0 shadow-sm">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-800">Recent Transactions</h3>
              <button onClick={() => navigate('/payments')} className="text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 px-4 py-1.5 rounded-lg transition-colors">
                View All
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-100">
                  <tr>
                    <th className="px-6 py-4 font-semibold">S.L</th>
                    <th className="px-6 py-4 font-semibold">Customer Name</th>
                    <th className="px-6 py-4 font-semibold">Phone (Click to copy)</th>
                    <th className="px-6 py-4 font-semibold">Room/OPT No.</th>
                    <th className="px-6 py-4 font-semibold">Amount</th>
                    <th className="px-6 py-4 font-semibold">Status</th>
                    <th className="px-6 py-4 font-semibold">Date</th>
                    <th className="px-6 py-4 font-semibold">Ref</th>
                    <th className="px-6 py-4 font-semibold text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {recentPayments.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-6 py-8 text-center text-slate-500">
                        No recent payments found.
                      </td>
                    </tr>
                  ) : (
                    recentPayments.map((payment, index) => (
                      <tr key={payment.id} className="hover:bg-slate-50/80 transition-colors group">
                        <td className="px-6 py-4 font-medium text-slate-500">{index + 1}</td>
                        <td className="px-6 py-4 font-medium text-slate-800">{payment.customerName}</td>
                        <td className="px-6 py-4">
                          <button
                            onClick={(e) => handleCopyNumber(payment.phoneNumber, e)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 rounded text-xs font-mono font-medium transition-colors border border-slate-200 cursor-pointer"
                            title="Click to copy number"
                          >
                            <span>{payment.phoneNumber || '-'}</span>
                          </button>
                        </td>
                        <td className="px-6 py-4 text-slate-600">{payment.roomNumber}</td>
                        <td className="px-6 py-4 font-semibold text-slate-800">{formatCurrency(payment.amount)}</td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold ${
                            payment.status === 'paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                          }`}>
                            {payment.status === 'paid' ? 'Paid' : 'Unpaid'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-slate-600 whitespace-nowrap">
                          {formatDate(payment.date)}
                        </td>
                        <td className="px-6 py-4 text-slate-500 font-mono text-xs max-w-[100px] truncate" title={payment.transactionId}>
                          {payment.transactionId || '-'}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <button onClick={() => {
                              const text = `Hello ${payment.customerName}, your payment of ${payment.amount} QAR has been received. Status: ${payment.status === 'paid' ? 'Paid' : 'Unpaid'}. Room: ${payment.roomNumber}. Thanks!`;
                              const url = `https://wa.me/${payment.phoneNumber?.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(text)}`;
                              window.open(url, '_blank');
                            }} className="p-1.5 text-green-600 hover:bg-green-50 rounded-md transition-colors" title="Send WhatsApp SMS">
                              <MessageSquare className="h-4 w-4" />
                            </button>
                            <button onClick={() => navigate(`/receipt/${payment.id}`)} className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-md transition-colors" title="Send Receipt">
                              <FileText className="h-4 w-4" />
                            </button>
                            <button onClick={() => navigate(`/payments/${payment.id}`)} className="p-1.5 text-blue-500 hover:bg-blue-50 rounded-md transition-colors" title="View Details">
                              <Eye className="h-4 w-4" />
                            </button>
                            <button onClick={() => openEdit(payment)} className="p-1.5 text-amber-500 hover:bg-amber-50 rounded-md transition-colors" title="Edit">
                              <Edit className="h-4 w-4" />
                            </button>
                            <button onClick={() => handleDelete(payment.id)} className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-md transition-colors" title="Delete">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        
        </div>
      </div>

      {editPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-4 border-b bg-slate-50">
              <h3 className="font-semibold text-lg flex items-center gap-2 text-slate-800">
                Edit Payment
              </h3>
              <button onClick={() => setEditPayment(null)} className="text-slate-400 hover:text-slate-600 p-1">
                ✕
              </button>
            </div>
            <div className="p-5">
              <form onSubmit={handleEditSubmit} className="space-y-4 text-left">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Payment Amount (QAR)</label>
                  <Input required type="number" min="0" step="0.01" value={editFormData.amount} onChange={e => setEditFormData({ ...editFormData, amount: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Status</label>
                  <select required value={editFormData.status} onChange={e => setEditFormData({ ...editFormData, status: e.target.value })} className="flex h-10 w-full rounded-md border border-slate-300 bg-transparent px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="paid">✅ PAID</option>
                    <option value="unpaid">❌ UNPAID</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Date</label>
                  <Input required type="date" value={editFormData.date} onChange={e => setEditFormData({ ...editFormData, date: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Time</label>
                  <Input required type="time" value={editFormData.time} onChange={e => setEditFormData({ ...editFormData, time: e.target.value })} />
                </div>
                <div className="pt-4 flex justify-end gap-2 border-t">
                  <Button type="button" variant="outline" onClick={() => setEditPayment(null)}>Cancel</Button>
                  <Button type="submit" className="bg-amber-500 hover:bg-amber-600 text-white">Update</Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
