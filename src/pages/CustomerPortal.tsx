import React, { useState } from 'react';
import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { 
  Search, User, Building2, ShieldCheck, CheckCircle2, 
  AlertCircle, Calendar, Hash, CreditCard, History, 
  Download, Headset, Heart, X, Moon, Bell, ShieldAlert
} from 'lucide-react';
import { formatCurrency, formatDate } from '../lib/utils';
import { generateCustomerInvoice } from '../lib/invoiceGenerator';
import { useSettings } from '../hooks/useSettings';
import toast from 'react-hot-toast';

interface CustomerData {
  id: string;
  customerName: string;
  phoneNumber: string;
  roomNumber: string;
  totalPaid: number;
  totalUnpaid: number;
  lastPaymentDate: string;
  paymentStatus: string;
  isBlocked?: boolean;
  alertMessage?: string;
}

interface PaymentData {
  id: string;
  amount: number;
  date: string;
  transactionId: string;
  time?: string;
  status?: string;
}

export default function CustomerPortal() {
  const [mobileNumber, setMobileNumber] = useState('');
  const [customer, setCustomer] = useState<CustomerData | null>(null);
  const [lastPayment, setLastPayment] = useState<PaymentData | null>(null);
  const [allPayments, setAllPayments] = useState<PaymentData[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const { templates } = useSettings();
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  
  const handleContactSupport = () => {
    // Support WhatsApp number provided by admin
    const supportNumber = '97477690727';
    const msg = encodeURIComponent(`Hello OPS WiFi Support,\nMy name is ${customer?.customerName}, Room: ${customer?.roomNumber}. I need some help.`);
    window.open(`https://wa.me/${supportNumber}?text=${msg}`, '_blank');
  };

  const handleDownloadInvoice = () => {
    if (customer) {
      try {
        generateCustomerInvoice(customer, allPayments);
        toast.success('Invoice downloaded successfully');
      } catch (err) {
        console.error('Invoice error:', err);
        toast.error('Failed to download invoice. Please try again.');
      }
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mobileNumber.trim()) {
      toast.error('Please enter a mobile number');
      return;
    }

    setLoading(true);
    setSearched(true);
    try {
      const q = query(collection(db, 'customers'), where('phoneNumber', '==', mobileNumber.trim()));
      const snap = await getDocs(q);

      if (snap.empty) {
        setCustomer(null);
        setLastPayment(null);
        toast.error('No customer found with this number.');
      } else {
        const custData = { id: snap.docs[0].id, ...snap.docs[0].data() } as CustomerData;
        setCustomer(custData);

        // Fetch all payment details
        const pq = query(
          collection(db, 'payments'), 
          where('phoneNumber', '==', custData.phoneNumber),
          orderBy('createdAt', 'desc')
        );
        const pSnap = await getDocs(pq);
        if (!pSnap.empty) {
          const payments = pSnap.docs.map(d => ({ id: d.id, ...d.data() } as PaymentData));
          setAllPayments(payments);
          setLastPayment(payments[0]);
        } else {
          setAllPayments([]);
          setLastPayment(null);
        }
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to fetch details');
    } finally {
      setLoading(false);
    }
  };

  const calculateStatus = () => {
    if (!customer) return { isUnpaid: false, daysPassed: 0, daysRemaining: 0, daysOverdue: 0 };
    
    const lastPayDate = customer.lastPaymentDate ? new Date(customer.lastPaymentDate) : null;
    let daysPassed = 0;
    
    if (lastPayDate) {
      const now = new Date();
      const diffTime = Math.abs(now.getTime() - lastPayDate.getTime());
      daysPassed = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    }

    const validityDays = customer.validityDays || 31;
    const isExpired = daysPassed > validityDays;
    const isUnpaid = customer.paymentStatus === 'unpaid' || customer.totalUnpaid > 0 || isExpired;
    
    return {
      isUnpaid,
      daysPassed,
      validityDays,
      daysRemaining: Math.max(0, validityDays - daysPassed),
      daysOverdue: Math.max(0, daysPassed - validityDays)
    };
  };

  const { isUnpaid, daysPassed, validityDays, daysRemaining, daysOverdue } = calculateStatus();
  
  // Progress bar calculation
  const progressPercent = Math.min(100, (daysPassed / validityDays) * 100);

  return (
    <div className="min-h-screen bg-[#f8fafc] font-sans pb-10">
      {/* Header */}
      <div className="flex items-center justify-between p-6 bg-white">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-600 p-2 rounded-xl text-white">
            <Search className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 leading-tight">Customer Portal</h1>
            <p className="text-xs text-slate-500">Check your payment status & dues</p>
          </div>
        </div>
        <button className="p-2 bg-slate-50 rounded-full border border-slate-200 text-slate-600">
          <Moon className="h-5 w-5" />
        </button>
      </div>

      <div className="max-w-md mx-auto px-4 mt-6 space-y-6">
        
        {/* Search Card */}
        <div className="bg-gradient-to-br from-indigo-600 to-indigo-700 rounded-2xl p-6 shadow-lg shadow-indigo-200">
          <form onSubmit={handleSearch} className="space-y-4">
            <div>
              <label className="text-indigo-100 text-sm font-medium mb-2 block">Mobile Number</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Headset className="h-5 w-5 text-indigo-300" />
                </div>
                <input
                  type="tel"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  className="block w-full pl-10 pr-10 py-3 border-0 rounded-xl text-slate-900 ring-1 ring-inset ring-white focus:ring-2 focus:ring-inset focus:ring-indigo-300 sm:text-sm sm:leading-6 bg-white/95 backdrop-blur-sm"
                  placeholder="Enter your mobile number"
                  required
                />
                {mobileNumber && (
                  <button 
                    type="button" 
                    onClick={() => setMobileNumber('')}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-indigo-900/40 hover:bg-indigo-900/60 text-white py-3 px-4 rounded-xl font-medium transition-colors border border-indigo-500/30"
            >
              <Search className="h-4 w-4" />
              {loading ? 'Checking...' : 'Check Status'}
            </button>
          </form>
        </div>

        {searched && !loading && !customer && (
          <div className="bg-white rounded-2xl p-8 text-center shadow-sm border border-slate-100">
            <div className="mx-auto w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
              <User className="h-8 w-8 text-slate-400" />
            </div>
            <h3 className="text-lg font-semibold text-slate-800">No Customer Found</h3>
            <p className="text-sm text-slate-500 mt-1">Please check the mobile number and try again.</p>
          </div>
        )}

        {customer && customer.isBlocked && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center shadow-sm">
            <ShieldAlert className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-red-700 mb-2">Account Blocked</h2>
            <p className="text-red-600 text-sm">Your account has been temporarily blocked by the administrator. Please contact support.</p>
          </div>
        )}

        {customer && !customer.isBlocked && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            
            {/* Customer Alerts */}
            {customer.alertMessage && (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3 shadow-sm">
                <Bell className="h-5 w-5 text-amber-600 mt-0.5 shrink-0" />
                <div>
                  <h4 className="font-semibold text-amber-800 text-sm">Notice from Admin</h4>
                  <p className="text-sm text-amber-700 mt-1">{customer.alertMessage}</p>
                </div>
              </div>
            )}

            {/* Profile Card */}
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="h-14 w-14 rounded-full bg-indigo-50 flex items-center justify-center shrink-0">
                  <User className="h-7 w-7 text-indigo-600" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-800">{customer.customerName}</h2>
                  <p className="text-sm text-slate-500 flex items-center gap-1 mt-0.5">
                    Room / OPT: <span className="font-medium text-indigo-600">{customer.roomNumber}</span>
                  </p>
                  <div className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full text-xs font-semibold mt-2 border border-emerald-100">
                    <ShieldCheck className="h-3 w-3" />
                    Status: ACTIVE
                  </div>
                </div>
              </div>
              <div className="h-10 w-10 bg-slate-50 rounded-xl flex items-center justify-center shrink-0 text-slate-400">
                <Building2 className="h-5 w-5" />
              </div>
            </div>

            {/* Status Card - Paid vs Unpaid */}
            {!isUnpaid ? (
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-emerald-100 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-50 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none"></div>
                <div className="flex items-start justify-between relative z-10">
                  <div className="flex gap-3">
                    <div className="h-10 w-10 rounded-full bg-emerald-600 flex items-center justify-center shrink-0 text-white shadow-md shadow-emerald-200">
                      <CheckCircle2 className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="font-bold text-emerald-700 text-lg">Status: PAID</h3>
                      <p className="text-sm text-slate-600 mt-0.5">Your payment is valid for <span className="font-bold text-slate-800">{daysRemaining}</span> more days.</p>
                    </div>
                  </div>
                  <div className="text-center bg-emerald-50 border border-emerald-100 rounded-xl px-3 py-2 shrink-0">
                    <p className="text-xl font-bold text-emerald-700 leading-none">{daysRemaining}</p>
                    <p className="text-[10px] text-emerald-600 font-medium mt-1 uppercase tracking-wider">Days<br/>Remaining</p>
                  </div>
                </div>
                
                <div className="mt-6 relative z-10">
                  <div className="flex justify-between text-xs font-medium mb-2">
                    <span className="text-emerald-700">Payment Validity</span>
                    <span className="text-slate-600"><span className="text-emerald-700">{daysPassed}</span> / {validityDays} Days</span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-emerald-500 rounded-full"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-red-50/50 rounded-2xl p-5 shadow-sm border border-red-100 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-red-100 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none"></div>
                <div className="flex items-start justify-between relative z-10">
                  <div className="flex gap-3">
                    <div className="h-10 w-10 rounded-full bg-red-600 flex items-center justify-center shrink-0 text-white shadow-md shadow-red-200">
                      <AlertCircle className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="font-bold text-red-700 text-lg">Status: UNPAID</h3>
                      <p className="text-sm text-slate-600 mt-0.5">Your payment is overdue.</p>
                      <p className="text-xs text-slate-500">Please make payment to avoid service interruption.</p>
                    </div>
                  </div>
                  <div className="text-center bg-white border border-red-100 rounded-xl px-3 py-2 shrink-0">
                    <p className="text-xl font-bold text-red-600 leading-none">{daysOverdue}</p>
                    <p className="text-[10px] text-red-500 font-medium mt-1 uppercase tracking-wider">Days<br/>Overdue</p>
                  </div>
                </div>
                
                <div className="mt-6 pt-4 border-t border-red-100/60 flex items-center justify-between relative z-10">
                  <div>
                    <p className="text-xs font-medium text-slate-500">Due Date</p>
                    <p className="text-sm font-bold text-red-600">{
                      customer.lastPaymentDate ? 
                      formatDate(new Date(new Date(customer.lastPaymentDate).getTime() + validityDays*24*60*60*1000).toISOString().split('T')[0]) 
                      : '-'
                    }</p>
                  </div>
                  <button className="bg-red-600 hover:bg-red-700 text-white text-sm font-medium px-4 py-2 rounded-lg flex items-center gap-2 shadow-sm transition-colors">
                    <CreditCard className="h-4 w-4" />
                    Pay Now
                  </button>
                </div>
              </div>
            )}

            {/* Stats Grid */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
                <div className="flex items-center gap-2 mb-3">
                  <div className="bg-emerald-50 p-2 rounded-lg text-emerald-600">
                    <CreditCard className="h-5 w-5" />
                  </div>
                  <p className="text-xs font-medium text-slate-500">Total Paid</p>
                </div>
                <h3 className="text-xl font-bold text-emerald-600">{formatCurrency(customer.totalPaid || 0)}</h3>
                <p className="text-[10px] text-slate-400 mt-1">All your payments are up to date.</p>
              </div>
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
                <div className="flex items-center gap-2 mb-3">
                  <div className="bg-red-50 p-2 rounded-lg text-red-600">
                    <History className="h-5 w-5" />
                  </div>
                  <p className="text-xs font-medium text-slate-500">Total Due</p>
                </div>
                <h3 className="text-xl font-bold text-red-600">{formatCurrency(customer.totalUnpaid || 0)}</h3>
                <p className="text-[10px] text-slate-400 mt-1">
                  {customer.totalUnpaid > 0 ? 'Please clear your due amount.' : 'You have no due amount.'}
                </p>
              </div>
            </div>

            {/* Last Payment Details */}
            <div className="bg-white rounded-2xl p-1 shadow-sm border border-slate-100">
              <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50 rounded-t-2xl">
                <div className="flex items-center gap-2">
                  <div className="bg-indigo-600 p-1.5 rounded-full text-white">
                    <History className="h-4 w-4" />
                  </div>
                  <h3 className="font-bold text-slate-800 text-sm">Last Payment Details</h3>
                </div>
                <button className="text-indigo-600 text-xs font-semibold hover:text-indigo-800">View All {'>'}</button>
              </div>
              
              <div className="p-5 grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6 divide-x divide-slate-100 text-center">
                <div className="px-2">
                  <div className="mx-auto w-8 h-8 bg-slate-50 rounded-lg flex items-center justify-center text-indigo-500 mb-2">
                    <CreditCard className="h-4 w-4" />
                  </div>
                  <p className="text-[10px] font-medium text-slate-500 mb-1">Amount</p>
                  <p className="text-sm font-bold text-slate-800">{formatCurrency(lastPayment?.amount || 0)}</p>
                </div>
                <div className="px-2">
                  <div className="mx-auto w-8 h-8 bg-slate-50 rounded-lg flex items-center justify-center text-indigo-500 mb-2">
                    <Calendar className="h-4 w-4" />
                  </div>
                  <p className="text-[10px] font-medium text-slate-500 mb-1">Date & Time</p>
                  <p className="text-xs font-bold text-slate-800">{lastPayment ? formatDate(lastPayment.date) : '-'}</p>
                </div>
                <div className="px-2">
                  <div className="mx-auto w-8 h-8 bg-slate-50 rounded-lg flex items-center justify-center text-indigo-500 mb-2">
                    <Hash className="h-4 w-4" />
                  </div>
                  <p className="text-[10px] font-medium text-slate-500 mb-1">Transaction ID</p>
                  <p className="text-xs font-bold text-slate-800 max-w-full truncate px-1">{lastPayment?.transactionId || '-'}</p>
                </div>
                <div className="px-2">
                  <div className="mx-auto w-8 h-8 bg-slate-50 rounded-lg flex items-center justify-center text-indigo-500 mb-2">
                    <CreditCard className="h-4 w-4" />
                  </div>
                  <p className="text-[10px] font-medium text-slate-500 mb-1">Method</p>
                  <p className="text-xs font-bold text-slate-800">Cash / Manual</p>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-3 gap-3">
              <button onClick={() => setShowHistory(true)} className="flex flex-col items-center justify-center gap-2 p-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl transition-colors border border-indigo-100">
                <History className="h-5 w-5" />
                <span className="text-[10px] font-semibold">Payment History</span>
              </button>
              <button onClick={handleDownloadInvoice} className="flex flex-col items-center justify-center gap-2 p-3 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl transition-colors border border-blue-100">
                <Download className="h-5 w-5" />
                <span className="text-[10px] font-semibold">Download Invoice</span>
              </button>
              <button onClick={handleContactSupport} className="flex flex-col items-center justify-center gap-2 p-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-xl transition-colors border border-emerald-100">
                <Headset className="h-5 w-5" />
                <span className="text-[10px] font-semibold">Contact Support</span>
              </button>
            </div>

            {/* Footer */}
            <div className="bg-indigo-50/50 rounded-xl p-4 flex items-center justify-between text-indigo-700 border border-indigo-100/50">
              <div className="flex items-center gap-2 text-xs font-medium">
                <ShieldCheck className="h-4 w-4" />
                {isUnpaid ? 'Please clear your due as soon as possible to keep your service active.' : 'Thank you! Your payment is up to date.'}
              </div>
              <Heart className="h-4 w-4 opacity-50 shrink-0" />
            </div>

          </div>
        )}
      </div>

      {showHistory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-md max-h-[80vh] overflow-hidden flex flex-col shadow-2xl">
            <div className="p-4 border-b flex justify-between items-center bg-indigo-50">
              <h3 className="font-bold text-indigo-900">Payment History</h3>
              <button onClick={() => setShowHistory(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-4 space-y-3 custom-scrollbar">
              {allPayments.length === 0 ? (
                <p className="text-center text-slate-500 py-8">No payments found.</p>
              ) : (
                allPayments.map((p, i) => (
                  <div key={i} className="flex justify-between items-center p-3 border rounded-xl bg-slate-50">
                    <div>
                      <p className="font-semibold text-sm text-slate-800">{formatDate(p.date)}</p>
                      <p className="text-xs text-slate-500">Ref: {p.transactionId || '-'}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-emerald-600">{formatCurrency(p.amount)}</p>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full ${p.status === 'unpaid' ? 'bg-red-100 text-red-600' : 'bg-emerald-100 text-emerald-600'}`}>
                        {(p.status || 'PAID').toUpperCase()}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
