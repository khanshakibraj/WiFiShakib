import { toBlob } from 'html-to-image';
import toast from 'react-hot-toast';
import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Payment } from '../hooks/useData';
import { Printer, Download, CheckCircle2, XCircle, ArrowLeft, Wifi, Calendar, User, Phone, Home, MessageCircle, Image as ImageIcon } from 'lucide-react';

export default function Receipt() {
  const { id } = useParams();
  const [payment, setPayment] = useState<Payment | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPayment = async () => {
      if (!id) return;
      try {
        const docRef = doc(db, 'payments', id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setPayment({ id: docSnap.id, ...docSnap.data() } as Payment);
        }
      } catch (error) {
        console.error("Error fetching receipt:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchPayment();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-pulse flex flex-col items-center">
          <div className="h-12 w-12 bg-blue-200 rounded-full mb-4"></div>
          <div className="h-4 w-32 bg-slate-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (!payment) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <XCircle className="h-16 w-16 text-red-500 mb-4" />
        <h2 className="text-2xl font-bold text-slate-800 mb-2">Receipt Not Found</h2>
        <p className="text-slate-500 mb-6">The requested payment receipt does not exist or has been removed.</p>
        <Link to="/" className="text-blue-600 hover:underline flex items-center gap-2">
          <ArrowLeft className="h-4 w-4" /> Return Home
        </Link>
      </div>
    );
  }

  const handlePrint = () => {
    window.print();
  };

  const handleWhatsAppShare = () => {
    if (!payment) return;
    let num = payment.phoneNumber || '';
    if (!num.startsWith('974') && !num.startsWith('+')) num = '974' + num;
    num = num.replace(/\D/g, '');
    
    const validityDays = payment.validityDays ? Number(payment.validityDays) : 31;
    const takingDate = new Date(payment.date);
    const finishDate = new Date(takingDate);
    finishDate.setDate(finishDate.getDate() + validityDays);
    
    const formattedFinishDate = finishDate.toISOString().split('T')[0];

    const text = encodeURIComponent(
      `🧾 *PAYMENT RECEIPT*\n\n` +
      `Hello ${payment.customerName},\n` +
      `Thank you for your payment! 🙏\n\n` +
      `*Amount:* QAR ${Number(payment.amount).toFixed(2)}\n` +
      `*Room/OPT:* ${payment.roomNumber || '-'}\n` +
      `*Status:* ${payment.status.toUpperCase()}\n` +
      `*Taking Date:* ${payment.date}\n` +
      `*Finish Date:* ${formattedFinishDate}\n` +
      `*Total Days:* ${validityDays} Days\n` +
      `*Ref:* ${payment.transactionId || payment.id.substring(0, 8).toUpperCase()}\n\n` +
      `OPS WiFi`
    );
    window.open(`https://wa.me/${num}?text=${text}`, '_blank');
  };

    const handleImageShare = async () => {
    if (!payment) return;
    const el = document.getElementById('receipt-card');
    if (!el) return;
    
    const toastId = toast.loading('Generating image...');
    try {
      const blob = await toBlob(el, { cacheBust: true, pixelRatio: 2, backgroundColor: '#ffffff' });
      if (!blob) {
        toast.error('Failed to create image', { id: toastId });
        return;
      }
      
      const file = new File([blob], `receipt_${payment.transactionId || 'payment'}.png`, { type: 'image/png' });
      
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        toast.dismiss(toastId);
        await navigator.share({
          files: [file],
          title: 'Payment Receipt',
          text: 'Here is your WiFi Payment Receipt'
        });
      } else {
        // Fallback to download
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `receipt_${payment.transactionId || 'payment'}.png`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success('Image downloaded! You can now send it.', { id: toastId });
      }
    } catch (e: any) {
      console.error('Image generation error:', e);
      toast.error('Failed to generate image: ' + (e.message || 'Unknown error'), { id: toastId });
    }
  };

  const isPaid = payment.status === 'paid';

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col items-center py-10 px-4">
      {/* Action Buttons (Hidden when printing) */}
      <div className="w-full max-w-md flex justify-between items-center mb-6 print:hidden">
        <button 
          onClick={() => window.history.back()}
          className="text-slate-600 hover:text-slate-900 flex items-center gap-1.5 text-sm font-medium transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
        <div className="flex items-center gap-2">
          <button 
            onClick={handlePrint}
            className="bg-slate-200 hover:bg-slate-300 text-slate-800 px-3 py-2 rounded-lg shadow-sm flex items-center gap-2 text-sm font-medium transition-colors"
          >
            <Printer className="h-4 w-4" /> PDF
          </button>
          <button 
            onClick={handleWhatsAppShare}
            className="bg-emerald-500 hover:bg-emerald-600 text-white px-3 py-2 rounded-lg shadow-sm flex items-center gap-2 text-sm font-medium transition-colors"
            title="Send text message via WhatsApp"
          >
            <MessageCircle className="h-4 w-4" /> Message
          </button>
          <button 
            onClick={handleImageShare}
            className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg shadow-sm flex items-center gap-2 text-sm font-medium transition-colors"
            title="Share as Image / Photo"
          >
            <ImageIcon className="h-4 w-4" /> Send Photo
          </button>
        </div>
      </div>

      {/* Receipt Card */}
      <div id="receipt-card" className="bg-white w-full max-w-md rounded-2xl shadow-xl overflow-hidden print:shadow-none print:border print:border-slate-200 relative">
        {/* Decorative Top */}
        <div className={`h-3 w-full ${isPaid ? 'bg-emerald-500' : 'bg-red-500'}`}></div>

        <div className="p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <div className={`inline-flex p-3 rounded-full mb-4 ${isPaid ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
              <Wifi className="h-8 w-8" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900 mb-1">WiFi Payment Receipt</h1>
            <p className="text-slate-500 text-sm font-mono">{payment.transactionId || payment.id.substring(0, 10).toUpperCase()}</p>
          </div>

          {/* Amount & Status */}
          <div className="text-center mb-8 pb-8 border-b border-dashed border-slate-200">
            <p className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-1">Amount</p>
            <h2 className="text-4xl font-extrabold text-slate-900 mb-3">QAR {Number(payment.amount).toFixed(2)}</h2>
            <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-bold ${
              isPaid ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
            }`}>
              {isPaid ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
              {isPaid ? 'PAID SUCCESSFULLY' : 'UNPAID / DUE'}
            </div>
          </div>

          {/* Details */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-500">
                <User className="h-4 w-4" /> <span className="text-sm">Customer Name</span>
              </div>
              <span className="font-semibold text-slate-900 text-right">{payment.customerName}</span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-500">
                <Phone className="h-4 w-4" /> <span className="text-sm">Phone Number</span>
              </div>
              <span className="font-mono text-slate-900 text-right">{payment.phoneNumber || '-'}</span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-500">
                <Home className="h-4 w-4" /> <span className="text-sm">Room / OPT</span>
              </div>
              <span className="font-semibold text-slate-900 text-right">{payment.roomNumber}</span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-500">
                <Calendar className="h-4 w-4" /> <span className="text-sm">Taking Date</span>
              </div>
              <span className="font-medium text-slate-900 text-right">{payment.date} {payment.time && `• ${payment.time}`}</span>
            </div>
            <div className="flex items-center justify-between mt-4">
              <div className="flex items-center gap-2 text-slate-500">
                <Calendar className="h-4 w-4" /> <span className="text-sm">Finish Date</span>
              </div>
              <span className="font-medium text-slate-900 text-right">
                {(() => {
                  const days = payment.validityDays ? Number(payment.validityDays) : 31;
                  const d = new Date(payment.date);
                  d.setDate(d.getDate() + days);
                  return d.toISOString().split('T')[0];
                })()}
              </span>
            </div>
            <div className="flex items-center justify-between mt-4">
              <div className="flex items-center gap-2 text-slate-500">
                <Calendar className="h-4 w-4" /> <span className="text-sm">Total Days</span>
              </div>
              <span className="font-medium text-slate-900 text-right">
                {payment.validityDays ? Number(payment.validityDays) : 31} Days
              </span>
            </div>

            {payment.notes && (
              <div className="pt-4 mt-4 border-t border-slate-100">
                <p className="text-sm text-slate-500 mb-1">Notes / Month</p>
                <p className="text-sm font-medium text-slate-800">{payment.notes}</p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 p-4 text-center border-t border-slate-100">
          <p className="text-xs text-slate-400">Thank you for your business!</p>
          <p className="text-[10px] text-slate-300 mt-1">Generated electronically by PayManage</p>
        </div>
      </div>
    </div>
  );
}
