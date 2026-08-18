import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';

export type ActivityActionType = 
  | 'customer_created' 
  | 'payment_added' 
  | 'renewal' 
  | 'customer_blocked' 
  | 'customer_unblocked'
  | 'auto_unpaid' 
  | 'payment_updated' 
  | 'customer_updated' 
  | 'customer_deleted' 
  | 'payment_deleted' 
  | 'manual_note';

export interface ActivityLog {
  id?: string;
  actionType: ActivityActionType;
  title: string;
  customerName: string;
  phoneNumber?: string;
  roomNumber?: string;
  amount?: number;
  previousPaid?: number;
  newPaid?: number;
  previousUnpaid?: number;
  newUnpaid?: number;
  previousStatus?: string;
  newStatus?: string;
  source: 'web' | 'telegram' | 'system';
  details?: string;
  notes?: string;
  transactionId?: string;
  date: string;
  time: string;
  timestamp?: any;
  createdAt?: any;
}

export async function recordActivityLog(
  logData: Omit<ActivityLog, 'id' | 'timestamp' | 'date' | 'time'> & { date?: string; time?: string }
) {
  try {
    const now = new Date();
    const dateStr = logData.date || now.toISOString().split('T')[0];
    const timeStr = logData.time || now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
    
    await addDoc(collection(db, 'activity_logs'), {
      ...logData,
      customerName: logData.customerName || 'General / System',
      phoneNumber: logData.phoneNumber || '',
      roomNumber: logData.roomNumber || '',
      amount: Number(logData.amount || 0),
      previousPaid: Number(logData.previousPaid ?? 0),
      newPaid: Number(logData.newPaid ?? 0),
      previousUnpaid: Number(logData.previousUnpaid ?? 0),
      newUnpaid: Number(logData.newUnpaid ?? 0),
      previousStatus: logData.previousStatus || '',
      newStatus: logData.newStatus || '',
      source: logData.source || 'web',
      details: logData.details || '',
      notes: logData.notes || '',
      transactionId: logData.transactionId || '',
      date: dateStr,
      time: timeStr,
      timestamp: serverTimestamp(),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.error('Failed to record activity log:', error);
  }
}
