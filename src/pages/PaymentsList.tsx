import React from 'react';
import { useState } from 'react';
import { usePayments } from '../hooks/useData';
import { Card } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { formatCurrency, formatDate } from '../lib/utils';
import { Search, Filter, Eye, Edit, Trash2, Plus, FileText, Download } from 'lucide-react';
import { doc, deleteDoc, updateDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { jsPDF } from 'jspdf';
import { X } from 'lucide-react';
import { db } from '../lib/firebase';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { recordActivityLog } from '../lib/activityLogger';

export default function PaymentsList() {
  const { payments, loading } = usePayments();
  const navigate = useNavigate();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  
  const [editPayment, setEditPayment] = useState<any>(null);
  const [editFormData, setEditFormData] = useState({
    amount: '',
    status: '',
    userType: 'new',
    date: '',
    time: '',
    transactionId: '',
    notes: ''
  });

  const openEdit = (payment: any) => {
    setEditPayment(payment);
    setEditFormData({
      amount: payment.amount?.toString() || '',
      status: payment.status || 'paid',
      userType: payment.userType || 'new',
      date: payment.date || '',
      time: payment.time || '',
      transactionId: payment.transactionId || '',
      notes: payment.notes || ''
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
      
      await updateDoc(doc(db, 'payments', editPayment.id), {
        ...editFormData,
        amount,
        createdAt: serverTimestamp()
      });
      
      // Sync with customer
      if (editPayment.customerId) {
         const custRef = doc(db, 'customers', editPayment.customerId);
         
         const custDoc = await getDoc(custRef);
         if(custDoc.exists()) {
             const cData = custDoc.data();
             let totalPaid = cData.totalPaid || 0;
             let totalUnpaid = cData.totalUnpaid || 0;
             let totalPayment = cData.totalPayment || 0;
             
             // Reverse old
             if(wasPaid) { totalPaid -= oldAmount; totalPayment -= oldAmount; totalUnpaid += oldAmount; }
             
             // Apply new
             if(isPaid) {
                 totalPaid += amount;
                 totalPayment += amount;
                 totalUnpaid = Math.max(0, totalUnpaid - amount);
             } else {
                 totalUnpaid += amount;
                 totalPayment += amount;
             }
             
             await updateDoc(custRef, {
                 totalPaid,
                 totalUnpaid,
                 totalPayment,
                 paymentStatus: editFormData.status,
                 userType: editFormData.userType,
                 lastPaymentDate: editFormData.date,
                 lastPaymentAmount: amount,
                 updatedAt: new Date()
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
               details: `Payment updated. Amount: QAR ${amount} (was QAR ${oldAmount}). Status: ${editPayment.status?.toUpperCase()} -> ${editFormData.status?.toUpperCase()}. Paid balance: QAR ${cData.totalPaid || 0} -> QAR ${totalPaid}. Unpaid balance: QAR ${cData.totalUnpaid || 0} -> QAR ${totalUnpaid}.`,
             });
         }
      }
      
      toast.success('Payment & Customer Status Updated Successfully');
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
          details: `Deleted payment of QAR ${payment.amount} (Ref: ${payment.transactionId || '-'}) for customer ${payment.customerName}.`,
        });
      }

      toast.success('Payment Deleted Successfully');
    } catch (error) {
      toast.error('Failed to delete payment');
    }
  };

  const handleExportCSV = () => {
    if (payments.length === 0) return toast.error('No payments to export');
    
    // Create CSV content
    const headers = ['Date', 'Time', 'Room/OPT', 'Name', 'Phone', 'Amount', 'Status', 'Transaction ID'];
    const rows = filteredPayments.map(p => [
      p.date || '',
      p.time || '',
      p.roomNumber || '',
      p.customerName || '',
      p.phoneNumber || '',
      p.amount || 0,
      p.status || '',
      p.transactionId || ''
    ]);
    
    const csvContent = [
      headers.join(','),
      ...rows.map(r => r.map(cell => `"${cell}"`).join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `payments_export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredPayments = payments.filter(p => {
    const term = searchTerm.toLowerCase();
    const matchesSearch = String(p.roomNumber || '').toLowerCase().includes(term) ||
                          String(p.customerName || '').toLowerCase().includes(term) ||
                          String(p.phoneNumber || '').toLowerCase().includes(term) ||
                          String(p.transactionId || '').toLowerCase().includes(term);
    
    if (statusFilter !== 'all' && p.status !== statusFilter) return false;
    
    return matchesSearch;
  });

  if (loading) return <div>Loading...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Payments</h2>
        <div className="flex items-center gap-2">
          <Button onClick={handleExportCSV} variant="outline" className="bg-white hover:bg-slate-50 text-slate-700 border-slate-200">
            <Download className="h-4 w-4 mr-2" /> Export
          </Button>
          <Button onClick={() => navigate('/payments/add')} className="bg-blue-600 hover:bg-blue-700">
            <Plus className="h-4 w-4 mr-2" />
            Add New Payment
          </Button>
        </div>
      </div>

      <Card className="p-4 flex flex-col sm:flex-row gap-4 items-center border-0 shadow-sm">
        <div className="relative w-full sm:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input 
            placeholder="Search by Room, Name, Phone, or Transaction ID..." 
            className="pl-9 h-11 bg-slate-50 border-slate-200"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="h-4 w-4 text-slate-400" />
          <select 
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="flex h-11 w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Status</option>
            <option value="paid">Paid</option>
            <option value="unpaid">Unpaid</option>
          </select>
        </div>
      </Card>

      <Card className="border-0 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="px-6 py-4 font-semibold">S.L</th>
                <th className="px-6 py-4 font-semibold">Customer Name</th>
                <th className="px-6 py-4 font-semibold">Room/OPT No.</th>
                <th className="px-6 py-4 font-semibold">Amount</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 font-semibold">Phone</th>
                <th className="px-6 py-4 font-semibold">Date</th>
                <th className="px-6 py-4 font-semibold">Ref</th>
                <th className="px-6 py-4 font-semibold text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredPayments.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-8 text-center text-slate-500">
                    No payments found matching your criteria.
                  </td>
                </tr>
              ) : (
                filteredPayments.map((payment, index) => (
                  <tr key={payment.id} className="hover:bg-slate-50/80 transition-colors group">
                    <td className="px-6 py-4 font-medium text-slate-500">{index + 1}</td>
                    <td className="px-6 py-4 font-medium text-slate-800">{payment.customerName}</td>
                    <td className="px-6 py-4 text-slate-600">{payment.roomNumber}</td>
                    <td className="px-6 py-4 font-semibold text-slate-800">{formatCurrency(payment.amount)}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold ${
                        payment.status === 'paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                      }`}>
                        {payment.status === 'paid' ? 'Paid' : 'Unpaid'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span 
                        onClick={() => {
                          if (payment.phoneNumber) {
                            navigator.clipboard.writeText(payment.phoneNumber);
                            toast.success('Number copied!');
                          }
                        }}
                        className={`${payment.phoneNumber ? 'cursor-pointer hover:text-indigo-600 hover:underline' : 'text-slate-400'}`}
                        title="Click to copy"
                      >
                        {payment.phoneNumber || '-'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-600 whitespace-nowrap">
                      {formatDate(payment.date)}
                      <div className="text-[10px] text-slate-400">{payment.time}</div>
                    </td>
                    <td className="px-6 py-4 text-slate-500 font-mono text-xs max-w-[100px] truncate" title={payment.transactionId}>
                      {payment.transactionId || '-'}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button onClick={() => navigate(`/receipt/${payment.id}`)} className="p-1.5 text-emerald-500 hover:bg-emerald-50 rounded-md transition-colors border border-transparent hover:border-emerald-200" title="View Digital Receipt">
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

      {/* Edit Modal */}
      {editPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-4 border-b bg-slate-50">
              <h3 className="font-semibold text-lg flex items-center gap-2 text-slate-800">
                <Edit className="h-5 w-5 text-amber-500" />
                Edit Payment
              </h3>
              <button onClick={() => setEditPayment(null)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <div className="p-5">
              <form onSubmit={handleEditSubmit} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Payment Amount (QAR)</label>
                  <Input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={editFormData.amount}
                    onChange={e => setEditFormData({ ...editFormData, amount: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">User Type</label>
                  <select
                    value={editFormData.userType}
                    onChange={e => setEditFormData({ ...editFormData, userType: e.target.value })}
                    className="flex h-10 w-full rounded-md border border-slate-300 bg-transparent px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="new">🆕 New User</option>
                    <option value="old">👥 Old User</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Status</label>
                  <select
                    required
                    value={editFormData.status}
                    onChange={e => setEditFormData({ ...editFormData, status: e.target.value })}
                    className="flex h-10 w-full rounded-md border border-slate-300 bg-transparent px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="paid">✅ PAID</option>
                    <option value="unpaid">❌ UNPAID</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Date</label>
                  <Input
                    required
                    type="date"
                    value={editFormData.date}
                    onChange={e => setEditFormData({ ...editFormData, date: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Time</label>
                  <Input
                    required
                    type="time"
                    value={editFormData.time}
                    onChange={e => setEditFormData({ ...editFormData, time: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Transaction ID</label>
                  <Input
                    value={editFormData.transactionId}
                    onChange={e => setEditFormData({ ...editFormData, transactionId: e.target.value })}
                  />
                </div>
                
                <div className="pt-4 flex justify-end gap-2 border-t">
                  <Button type="button" variant="outline" onClick={() => setEditPayment(null)}>
                    Cancel
                  </Button>
                  <Button type="submit" className="bg-amber-500 hover:bg-amber-600">
                    Update
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
