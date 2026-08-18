import { useState, useEffect } from 'react';
import { usePayments } from '../hooks/useData';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { formatCurrency, formatDate } from '../lib/utils';
import { Download, Printer, Calendar as CalendarIcon, PieChart, FileSpreadsheet } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { isToday, isThisWeek, isThisMonth, parseISO, isWithinInterval, startOfDay, endOfDay } from 'date-fns';
import toast from 'react-hot-toast';
import { initAuth, googleSignIn, getAccessToken } from '../lib/googleAuth';
import { createSpreadsheet, updateSpreadsheet } from '../lib/sheets';

export default function Reports() {
  const { payments, loading } = usePayments();
  const [reportType, setReportType] = useState<'daily' | 'weekly' | 'monthly' | 'custom'>('daily');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [needsAuth, setNeedsAuth] = useState(false);

  useEffect(() => {
    const unsubscribe = initAuth(
      () => setNeedsAuth(false),
      () => setNeedsAuth(true)
    );
    return () => unsubscribe();
  }, []);

  if (loading) return <div>Loading...</div>;

  const filteredPayments = payments.filter(p => {
    const paymentDate = parseISO(p.date);
    
    if (reportType === 'daily') return isToday(paymentDate);
    if (reportType === 'weekly') return isThisWeek(paymentDate);
    if (reportType === 'monthly') return isThisMonth(paymentDate);
    if (reportType === 'custom' && startDate && endDate) {
      return isWithinInterval(paymentDate, {
        start: startOfDay(parseISO(startDate)),
        end: endOfDay(parseISO(endDate))
      });
    }
    
    return true; // Fallback
  });

  const totalRecords = filteredPayments.length;
  const totalPayment = filteredPayments.reduce((sum, p) => sum + p.amount, 0);
  const totalPaid = filteredPayments.filter(p => p.status === 'paid').reduce((sum, p) => sum + p.amount, 0);
  const totalUnpaid = filteredPayments.filter(p => p.status === 'unpaid').reduce((sum, p) => sum + p.amount, 0);

  const getReportTitle = () => {
    if (reportType === 'daily') return "Today's Report";
    if (reportType === 'weekly') return "This Week's Report";
    if (reportType === 'monthly') return "This Month's Report";
    return "Custom Date Report";
  };

  const handleDownloadPDF = () => {
    import('../lib/pdfGenerator').then(({ generatePDFReport }) => {
      generatePDFReport(filteredPayments, getReportTitle().toUpperCase());
      toast.success('PDF Generated Successfully');
    });
  };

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

      const spreadsheetTitle = `${getReportTitle().replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}`;
      
      const spreadsheet = await createSpreadsheet(spreadsheetTitle, token);
      
      const values = [
        ["No.", "Room", "Customer", "Amount", "Status", "Date", "Time", "Transaction ID"],
        ...filteredPayments.map((p, i) => [
          i + 1,
          p.roomNumber,
          p.customerName,
          p.amount,
          p.status.toUpperCase(),
          p.date,
          p.time,
          p.transactionId || '-'
        ])
      ];

      await updateSpreadsheet(spreadsheet.spreadsheetId, 'Sheet1!A1', values, token);
      
      toast.success(
        <div className="flex flex-col gap-1">
          <span>Exported to Google Sheets successfully!</span>
          <a href={spreadsheet.spreadsheetUrl} target="_blank" rel="noreferrer" className="text-blue-600 underline text-sm font-medium">
            Open Spreadsheet
          </a>
        </div>,
        { duration: 6000 }
      );
    } catch (error: any) {
      console.error(error);
      toast.error('Failed to export to Google Sheets');
      if (error.message.includes('Auth') || error.message.includes('401')) {
        setNeedsAuth(true);
      }
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Reports</h2>
        <div className="flex gap-2">
          <Button onClick={exportToSheets} disabled={isExporting} className="bg-emerald-600 text-white hover:bg-emerald-700">
            <FileSpreadsheet className="mr-2 h-4 w-4" />
            {isExporting ? 'Exporting...' : needsAuth ? 'Connect Sheets' : 'Export to Sheets'}
          </Button>
          <Button variant="outline" onClick={() => window.print()} className="hidden md:flex">
            <Printer className="mr-2 h-4 w-4" />
            Print
          </Button>
          <Button onClick={handleDownloadPDF}>
            <Download className="mr-2 h-4 w-4" />
            Download PDF
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-2 mb-4">
            <Button variant={reportType === 'daily' ? 'default' : 'outline'} onClick={() => setReportType('daily')}>Daily</Button>
            <Button variant={reportType === 'weekly' ? 'default' : 'outline'} onClick={() => setReportType('weekly')}>Weekly</Button>
            <Button variant={reportType === 'monthly' ? 'default' : 'outline'} onClick={() => setReportType('monthly')}>Monthly</Button>
            <Button variant={reportType === 'custom' ? 'default' : 'outline'} onClick={() => setReportType('custom')}>Custom Range</Button>
          </div>
          
          {reportType === 'custom' && (
            <div className="flex flex-wrap gap-4 items-end mt-4 p-4 bg-slate-50 rounded-lg border border-slate-100">
              <div className="space-y-1">
                <label className="text-sm font-medium">Start Date</label>
                <Input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">End Date</label>
                <Input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-4">
              <div className="p-3 bg-slate-100 rounded-full">
                <PieChart className="h-6 w-6 text-slate-700" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500">Total Records</p>
                <h3 className="text-2xl font-bold text-slate-900">{totalRecords}</h3>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-4">
              <div className="p-3 bg-blue-100 rounded-full">
                <CalendarIcon className="h-6 w-6 text-blue-700" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500">Total Payment</p>
                <h3 className="text-2xl font-bold text-slate-900">{formatCurrency(totalPayment)}</h3>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-4">
              <div className="p-3 bg-green-100 rounded-full">
                <CalendarIcon className="h-6 w-6 text-green-700" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500">Paid Amount</p>
                <h3 className="text-2xl font-bold text-slate-900">{formatCurrency(totalPaid)}</h3>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-4">
              <div className="p-3 bg-red-100 rounded-full">
                <CalendarIcon className="h-6 w-6 text-red-700" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500">Unpaid Amount</p>
                <h3 className="text-2xl font-bold text-slate-900">{formatCurrency(totalUnpaid)}</h3>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Print-only table section (could be hidden on screen, visible on print) */}
      <div className="hidden print:block space-y-4">
        <h3 className="text-xl font-bold border-b pb-2">{getReportTitle()} - Records</h3>
        <table className="w-full text-sm text-left border-collapse">
          <thead>
            <tr className="border-b-2">
              <th className="py-2">Room</th>
              <th className="py-2">Customer</th>
              <th className="py-2">Amount</th>
              <th className="py-2">Status</th>
              <th className="py-2">Date</th>
            </tr>
          </thead>
          <tbody>
            {filteredPayments.map(p => (
              <tr key={p.id} className="border-b">
                <td className="py-2">{p.roomNumber}</td>
                <td className="py-2">{p.customerName}</td>
                <td className="py-2">{p.amount}</td>
                <td className="py-2">{p.status}</td>
                <td className="py-2">{p.date}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
