import React, { useState, useMemo, useEffect } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useCustomers } from '../hooks/useData';
import { useSettings } from '../hooks/useSettings';
import { generateWhatsAppMessage } from '../lib/whatsapp';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { MessageCircle, Users, CheckSquare, Square, Search, RefreshCw, Send, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Input } from '../components/ui/input';
import toast from 'react-hot-toast';
import { formatDate } from '../lib/utils';

export default function Broadcast() {
  const { customers, loading } = useCustomers();
  const [searchTerm, setSearchTerm] = useState('');
  const [bulkQueue, setBulkQueue] = useState<any[]>([]);
  const [currentQueueIndex, setCurrentQueueIndex] = useState(0);
  const [filter30Days, setFilter30Days] = useState(false);
  const { templates } = useSettings();
  
  // Default template
  const defaultTemplate = `Hello {name},
Phone: {phone}

This is a message from OPS WiFi.

📅 Service Start Date: {start_date}
📅 Service End Date: {end_date}
⏳ Overdue: {overdue_days} Days

📢 Payment Reminder
Your OPS WiFi subscription has been overdue.
Kindly renew your account as soon as possible, or we will disconnect the service.
Thank you`;
  const [messageTemplate, setMessageTemplate] = useState(defaultTemplate);
  
  const [selectedCustomers, setSelectedCustomers] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (templates?.broadcast) {
      // Force override if it looks like the old template
      if (templates.broadcast.includes("for more than {days} days")) {
        setMessageTemplate(defaultTemplate);
        
        // Auto update db
        updateDoc(doc(db, 'settings', 'whatsapp_templates'), {
           broadcast: defaultTemplate,
           unpaid: defaultTemplate
        }).catch(e => console.error(e));
      } else {
        setMessageTemplate(templates.broadcast);
      }
    }
  }, [templates]);

  // Filter only active customers who have unpaid balances
  const unpaidCustomers = useMemo(() => {
    return customers.filter(c => 
      c.status === 'active' && 
      c.phoneNumber // Must have a phone number to message
    );
  }, [customers]);

  
  const filteredCustomers = useMemo(() => {
    let result = unpaidCustomers;
    if (filter30Days) {
      result = result.filter(c => {
        const lastDateStr = c.lastPaymentDate || c.joinDate;
        if (!lastDateStr) return true;
        
        const lastDate = new Date(lastDateStr);
        if (isNaN(lastDate.getTime())) return true;
        
        const now = new Date();
        
        // Time difference (ignoring hours/mins properly)
        const d1 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const d2 = new Date(lastDate.getFullYear(), lastDate.getMonth(), lastDate.getDate());
        
        const diffTime = d1.getTime() - d2.getTime();
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        
        const validity = c.validityDays ? Number(c.validityDays) : 31;
        return diffDays >= validity;
      });
    } else {
      // If NOT filtering by 30 days, we ONLY want to show people who actually have an unpaid balance
      result = result.filter(c => ((c.totalUnpaid || 0) > 0 || c.paymentStatus === 'unpaid'));
    }
    return result.filter(c => 
      !searchTerm || 
      c.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.roomNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.phoneNumber && c.phoneNumber.includes(searchTerm))
    );
  }, [unpaidCustomers, searchTerm, filter30Days]);


  const toggleSelectAll = () => {
    if (selectedCustomers.size === filteredCustomers.length) {
      setSelectedCustomers(new Set());
    } else {
      setSelectedCustomers(new Set(filteredCustomers.map(c => c.id)));
    }
  };

  const toggleSelect = (id: string) => {
    const newSet = new Set(selectedCustomers);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedCustomers(newSet);
  };

    const generateMessage = (customer: any) => {
    return generateWhatsAppMessage(messageTemplate, customer)
      .replace(/{unpaid}/g, Number(customer.totalUnpaid).toFixed(0))
      .replace(/{room}/g, customer.roomNumber || '-');
  };

  const handleSendBroadcast = () => {
    if (selectedCustomers.size === 0) {
      toast.error('Please select at least one customer.');
      return;
    }
    const customersToMessage = unpaidCustomers.filter(c => selectedCustomers.has(c.id));
    setBulkQueue(customersToMessage);
    setCurrentQueueIndex(0);
  };

  const [sentSessionIds, setSentSessionIds] = useState<Set<string>>(new Set());

  const handleSendIndividual = async (customer: any) => {
    let num = customer.phoneNumber || '';
    if (!num.startsWith('974') && !num.startsWith('+')) {
      num = '974' + num;
    }
    num = num.replace(/\D/g, '');
    
    const text = encodeURIComponent(generateMessage(customer));
    window.open(`https://wa.me/${num}?text=${text}`, '_blank');
    
    // Add to session set for immediate UI update
    setSentSessionIds(prev => new Set(prev).add(customer.id));
    
    try {
      await updateDoc(doc(db, 'customers', customer.id), {
        lastReminderSentAt: new Date().toISOString()
      });
    } catch (e) {
      console.error('Failed to update reminder status:', e);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <RefreshCw className="h-8 w-8 animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <MessageCircle className="h-8 w-8 text-emerald-500" />
            WhatsApp Broadcast
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Send bulk or individual payment reminders to customers with due balances.
          </p>
        </div>
        
        <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200 px-3 py-1 text-sm">
          {unpaidCustomers.length} Active Customers
        </Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Template Editor */}
        <div className="lg:col-span-1 space-y-4">
          <Card className="border-0 shadow-sm bg-white">
            <CardHeader className="bg-emerald-50/50 border-b border-slate-100 pb-4">
              <CardTitle className="text-lg flex items-center gap-2 text-emerald-800">
                <Send className="h-5 w-5" /> Message Template
              </CardTitle>
              <p className="text-sm text-slate-500">
                Customize the message. Use tags to auto-fill details.
              </p>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <div className="flex flex-wrap gap-2 text-xs font-mono">
                <span className="bg-slate-100 px-2 py-1 rounded border border-slate-200 text-slate-700 cursor-help" title="Customer's Name">{`{name}`}</span>
                <span className="bg-slate-100 px-2 py-1 rounded border border-slate-200 text-slate-700 cursor-help" title="Unpaid Amount">{`{unpaid}`}</span>
                <span className="bg-slate-100 px-2 py-1 rounded border border-slate-200 text-slate-700 cursor-help" title="Phone Number">{`{phone}`}</span>
                <span className="bg-slate-100 px-2 py-1 rounded border border-slate-200 text-slate-700 cursor-help" title="Join Date">{`{date}`}</span>
                <span className="bg-slate-100 px-2 py-1 rounded border border-slate-200 text-slate-700 cursor-help" title="Days">{`{days}`}</span>
                <span className="bg-slate-100 px-2 py-1 rounded border border-slate-200 text-slate-700 cursor-help" title="Room/OPT Number">{`{room}`}</span>
                <span className="bg-slate-100 px-2 py-1 rounded border border-slate-200 text-slate-700 cursor-help" title="Start Date">{`{start_date}`}</span>
                <span className="bg-slate-100 px-2 py-1 rounded border border-slate-200 text-slate-700 cursor-help" title="End Date">{`{end_date}`}</span>
                <span className="bg-slate-100 px-2 py-1 rounded border border-slate-200 text-slate-700 cursor-help" title="Overdue Days">{`{overdue_days}`}</span>
              </div>
              
              <textarea
                value={messageTemplate}
                onChange={(e) => setMessageTemplate(e.target.value)}
                className="w-full h-48 p-3 rounded-lg border border-slate-200 bg-slate-50 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-transparent resize-none"
                placeholder="Type your message here..."
              />
              
              <div className="bg-blue-50 border border-blue-100 p-3 rounded-lg flex gap-2">
                <AlertCircle className="h-5 w-5 text-blue-600 shrink-0" />
                <p className="text-xs text-blue-800 leading-relaxed">
                  <strong>Note:</strong> You can now select <b>ALL</b> unpaid customers at once. Click "Open WhatsApp for Selected" to start the fast-sending queue system!
                </p>
              </div>

              <Button 
                onClick={handleSendBroadcast} 
                disabled={selectedCustomers.size === 0}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
              >
                Open WhatsApp for Selected ({selectedCustomers.size})
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Customer Selection List */}
        <div className="lg:col-span-2">
          <Card className="border-0 shadow-sm bg-white h-full flex flex-col">
            <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row gap-4 justify-between items-center bg-slate-50/50">
  <div className="flex items-center gap-3">
    <button 
      onClick={toggleSelectAll}
      className="text-slate-500 hover:text-blue-600 transition-colors"
      title="Select All Filtered"
    >
      {selectedCustomers.size === filteredCustomers.length && filteredCustomers.length > 0 ? 
        <CheckSquare className="h-5 w-5 text-blue-600" /> : 
        <Square className="h-5 w-5" />
      }
    </button>
    <span className="text-sm font-bold text-slate-700">
      Select Recipients ({selectedCustomers.size}/{filteredCustomers.length})
    </span>
  </div>
  
  <div className="flex gap-2">
    <Button 
      size="sm" 
      variant={filter30Days ? "default" : "outline"}
      onClick={() => setFilter30Days(!filter30Days)}
      className={filter30Days ? 'bg-red-600 hover:bg-red-700 text-white' : 'text-slate-600 border-slate-300'}
    >
      <AlertCircle className="w-4 h-4 mr-1" />
      30+ Days Overdue
    </Button>
    <div className="relative w-full sm:w-48">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
      <Input 
        placeholder="Search by name, room, phone..." 
        className="pl-9 h-9 text-sm bg-white"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
      />
    </div>
  </div>
</div>
<div className="flex-1 overflow-auto max-h-[600px] p-0">
              {filteredCustomers.length === 0 ? (
                <div className="p-12 text-center text-slate-500 flex flex-col items-center">
                  <Users className="h-12 w-12 text-slate-300 mb-3" />
                  <p className="font-medium text-slate-700">No customers found.</p>
                  <p className="text-sm">Adjust your filters to see more.</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {filteredCustomers.map(customer => {
                    const isSelected = selectedCustomers.has(customer.id);
                    return (
                      <div 
                        key={customer.id} 
                        className={`flex items-center justify-between p-4 transition-colors ${isSelected ? 'bg-blue-50/50' : 'hover:bg-slate-50'}`}
                      >
                        <div className="flex items-center gap-4 cursor-pointer flex-1" onClick={() => toggleSelect(customer.id)}>
                          <div className="text-slate-400">
                            {isSelected ? 
                              <CheckSquare className="h-5 w-5 text-blue-600" /> : 
                              <Square className="h-5 w-5" />
                            }
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                                                            <h4 className="font-bold text-slate-800 flex items-center gap-2">
                                {customer.customerName}
                                {(sentSessionIds.has(customer.id) || (customer.lastReminderSentAt && (!customer.lastPaymentDate || customer.lastReminderSentAt > customer.lastPaymentDate))) && (
                                  <span title="Reminder Sent" className="text-emerald-500 flex items-center">
                                    <CheckCircle2 className="h-4 w-4" />
                                  </span>
                                )}
                              </h4>
                              <Badge variant="outline" className="text-[10px] bg-red-50 text-red-700 border-red-200 uppercase font-bold">
                                Due: QAR {customer.totalUnpaid}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-3 mt-1 text-xs text-slate-500 font-mono">
                              <span>Room: {customer.roomNumber}</span>
                              <span>•</span>
                              <span>{customer.phoneNumber}</span>
                              <span>•</span>
                              <span className="text-indigo-600 font-semibold">{customer.lastPaymentDate ? formatDate(customer.lastPaymentDate) : (customer.joinDate ? formatDate(customer.joinDate) : 'No Date')}</span>
                            </div>
                          </div>
                        </div>
                        
                        <Button 
                          size="sm"
                          onClick={() => handleSendIndividual(customer)}
                          className="bg-emerald-100 hover:bg-emerald-200 text-emerald-800 border border-emerald-300 ml-4 shrink-0"
                        >
                          <MessageCircle className="h-4 w-4 mr-1.5" /> Send
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>

      {bulkQueue.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <h3 className="font-bold text-lg text-slate-800">Bulk Sending</h3>
            <div className="w-full bg-slate-100 rounded-full h-2 mb-4">
              <div className="bg-emerald-500 h-2 rounded-full transition-all duration-300" style={{ width: `${(currentQueueIndex / bulkQueue.length) * 100}%` }}></div>
            </div>
            <p className="text-sm text-slate-600 font-medium">
              Message {currentQueueIndex + 1} of {bulkQueue.length}
            </p>
            
            {currentQueueIndex < bulkQueue.length ? (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                <p className="font-bold text-slate-800 text-lg">{bulkQueue[currentQueueIndex].customerName}</p>
                <p className="text-sm text-slate-500 mb-4">{bulkQueue[currentQueueIndex].phoneNumber}</p>
                <Button 
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-12"
                  onClick={() => {
                     handleSendIndividual(bulkQueue[currentQueueIndex]);
                     setCurrentQueueIndex(prev => prev + 1);
                  }}
                >
                  <Send className="w-5 h-5 mr-2" /> Send WhatsApp & Next
                </Button>
              </div>
            ) : (
              <div className="text-center py-6">
                <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckSquare className="h-8 w-8 text-emerald-600" />
                </div>
                <p className="font-bold text-slate-800 text-xl">All Messages Sent!</p>
                <Button className="mt-6 w-full font-bold" variant="outline" onClick={() => setBulkQueue([])}>Finish & Close</Button>
              </div>
            )}
            
            {currentQueueIndex < bulkQueue.length && (
              <Button variant="ghost" className="w-full text-slate-500 hover:text-slate-700" onClick={() => setBulkQueue([])}>
                Cancel Bulk Send
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
