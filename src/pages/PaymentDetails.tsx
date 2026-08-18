import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { formatCurrency, formatDate } from '../lib/utils';
import { Download, Edit, Trash2, CheckCircle, XCircle, ArrowLeft, MessageCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { jsPDF } from 'jspdf';
import { Payment } from '../hooks/useData';
import { useSettings } from '../hooks/useSettings';

export default function PaymentDetails() {
  const { templates } = useSettings();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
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
        } else {
          toast.error('Payment not found');
          navigate('/payments');
        }
      } catch (error) {
        toast.error('Failed to load payment details');
      } finally {
        setLoading(false);
      }
    };
    fetchPayment();
  }, [id, navigate]);

  const handleStatusChange = async (newStatus: 'paid' | 'unpaid') => {
    if (!id || !payment) return;
    try {
      await updateDoc(doc(db, 'payments', id), { status: newStatus, createdAt: serverTimestamp() });
      setPayment({ ...payment, status: newStatus });
      toast.success(`Marked as ${newStatus.toUpperCase()}`);
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    try {
      await deleteDoc(doc(db, 'payments', id));
      toast.success('Payment Deleted Successfully');
      navigate('/payments');
    } catch (error) {
      toast.error('Failed to delete payment');
    }
  };

  const downloadReceipt = () => {
    if (!payment) return;
    const doc = new jsPDF();
    
    doc.setFontSize(22);
    doc.text('PAYMENT RECEIPT', 105, 20, { align: 'center' });
    
    doc.setFontSize(12);
    doc.text(`Receipt Date: ${formatDate(new Date().toISOString())}`, 105, 30, { align: 'center' });
    
    doc.line(20, 35, 190, 35);
    
    doc.setFontSize(14);
    doc.text(`Room/Number: ${payment.roomNumber}`, 20, 50);
    doc.text(`Customer Name: ${payment.customerName}`, 20, 60);
    doc.text(`Payment Amount: ${formatCurrency(payment.amount)}`, 20, 70);
    doc.text(`Payment Status: ${payment.status.toUpperCase()}`, 20, 80);
    doc.text(`Date & Time: ${formatDate(payment.date)} at ${payment.time}`, 20, 90);
    if (payment.transactionId) {
      doc.text(`Transaction ID: ${payment.transactionId}`, 20, 100);
    }
    
    if (payment.notes) {
      doc.text(`Notes: ${payment.notes}`, 20, 110);
    }
    doc.line(20, 130, 190, 130);
    
    doc.setFontSize(14);
    doc.text('Thank you.', 105, 150, { align: 'center' });
    doc.save(`Receipt_${payment.roomNumber}_${payment.date}.pdf`);
    toast.success('PDF Generated Successfully');
  };

  const sendWhatsAppInvoice = () => {
    if (!payment) return;
    const num = payment.phoneNumber?.startsWith('974') ? payment.phoneNumber : '974' + payment.phoneNumber;
    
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

  if (loading) return <div>Loading...</div>;
  if (!payment) return null;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Payment Details</h2>
      </div>

      <Card>
        <CardHeader className="border-b border-slate-100 bg-slate-50/50 flex flex-row items-center justify-between py-4">
          <CardTitle className="text-lg font-medium">Record ID: <span className="font-mono text-slate-500 text-sm ml-2">{payment.id}</span></CardTitle>
          <Badge variant={payment.status === 'paid' ? 'success' : 'destructive'} className="text-sm px-3 py-1">
            {payment.status.toUpperCase()}
          </Badge>
        </CardHeader>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-y-6 gap-x-12">
            <div>
              <p className="text-sm text-slate-500 mb-1">Room/Number</p>
              <p className="text-lg font-medium text-slate-900">{payment.roomNumber}</p>
            </div>
            <div>
              <p className="text-sm text-slate-500 mb-1">Customer Name</p>
              <p className="text-lg font-medium text-slate-900">{payment.customerName}</p>
            </div>
            <div>
              <p className="text-sm text-slate-500 mb-1">Payment Amount</p>
              <p className="text-2xl font-bold text-blue-700">{formatCurrency(payment.amount)}</p>
            </div>
            <div>
              <p className="text-sm text-slate-500 mb-1">Transaction ID</p>
              <p className="text-base font-mono text-slate-900">{payment.transactionId || 'N/A'}</p>
            </div>
            <div>
              <p className="text-sm text-slate-500 mb-1">Date</p>
              <p className="text-base text-slate-900">{formatDate(payment.date)}</p>
            </div>
            <div>
              <p className="text-sm text-slate-500 mb-1">Time</p>
              <p className="text-base text-slate-900">{payment.time}</p>
            </div>
            
            {payment.notes && (
              <div className="md:col-span-2">
                <p className="text-sm text-slate-500 mb-1">Notes</p>
                <div className="bg-slate-50 p-4 rounded-md border border-slate-100 text-slate-700 whitespace-pre-wrap">
                  {payment.notes}
                </div>
              </div>
            )}
          </div>

          <div className="mt-8 flex flex-wrap gap-3 pt-6 border-t border-slate-200">
            {payment.status === 'unpaid' ? (
              <Button onClick={() => handleStatusChange('paid')} className="bg-green-600 hover:bg-green-700">
                <CheckCircle className="mr-2 h-4 w-4" />
                Mark as Paid
              </Button>
            ) : (
              <Button variant="outline" onClick={() => handleStatusChange('unpaid')}>
                <XCircle className="mr-2 h-4 w-4 text-red-600" />
                Mark as Unpaid
              </Button>
            )}
            
            <Button variant="outline" onClick={downloadReceipt}>
              <Download className="mr-2 h-4 w-4" />
              Download Receipt
            </Button>
            
            {payment.phoneNumber && (
              <Button onClick={sendWhatsAppInvoice} className="bg-green-500 hover:bg-green-600 text-white">
                <MessageCircle className="mr-2 h-4 w-4" />
                WhatsApp Invoice
              </Button>
            )}

            <div className="flex-1"></div>
            
            <Button variant="destructive" onClick={handleDelete}>
              <Trash2 className="mr-2 h-4 w-4" />
              Delete Record
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
