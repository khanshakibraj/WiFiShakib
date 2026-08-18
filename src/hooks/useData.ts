import { useState, useEffect } from 'react';
import { collection, query, onSnapshot, orderBy, Timestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { ActivityLog } from '../lib/activityLogger';

export interface Payment {
  id: string;
  roomNumber: string;
  customerName: string;
  phoneNumber?: string;
  amount: number;
  status: 'paid' | 'unpaid';
  transactionId: string;
  date: string;
  time: string;
  notes: string;
  createdAt: any;
  updatedAt?: any;
  paymentType?: string;
  source?: string;
}

export interface Room {
  id: string;
  roomNumber: string;
  customerName: string;
  monthlyPayment: number;
  currentStatus: 'Occupied' | 'Available';
  lastPaymentDate: string;
  paymentStatus: 'paid' | 'unpaid';
}


let cachedPayments: any = null;
let cachedRooms: any = null;
let cachedCustomers: any = null;
let cachedLogs: any = null;

export function usePayments() {
  const [payments, setPayments] = useState<Payment[]>(cachedPayments || []);
  const [loading, setLoading] = useState(!cachedPayments);
  useEffect(() => {
    const q = query(
      collection(db, 'payments'),
      orderBy('createdAt', 'desc')
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Payment[];
      cachedPayments = data;
      setPayments(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);
  return { payments, loading };
}

export function useRooms() {
  const [rooms, setRooms] = useState<Room[]>(cachedRooms || []);
  const [loading, setLoading] = useState(!cachedRooms);
  useEffect(() => {
    const q = query(
      collection(db, 'rooms')
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Room[];
      cachedRooms = data;
      setRooms(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);
  return { rooms, loading };
}

export function useCustomers() {
  const [customers, setCustomers] = useState<any[]>(cachedCustomers || []);
  const [loading, setLoading] = useState(!cachedCustomers);
  useEffect(() => {
    const q = query(collection(db, 'customers'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      cachedCustomers = data;
      setCustomers(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);
  return { customers, loading };
}

export function useActivityLogs() {
  const [logs, setLogs] = useState<ActivityLog[]>(cachedLogs || []);
  const [loading, setLoading] = useState(!cachedLogs);
  useEffect(() => {
    const q = query(
      collection(db, 'activity_logs'),
      orderBy('timestamp', 'desc')
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as ActivityLog[];
      cachedLogs = data;
      setLogs(data);
      setLoading(false);
    }, (err) => {
      console.warn("Falling back to client sort for activity_logs:", err);
      // If composite index is missing or timestamp is null on fresh creation
      const fallbackQ = query(collection(db, 'activity_logs'));
      onSnapshot(fallbackQ, (snapshot) => {
        const data = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as ActivityLog[];
        data.sort((a, b) => {
          const tA = a.timestamp?.toMillis?.() || a.createdAt?.toMillis?.() || new Date(a.date + ' ' + (a.time || '')).getTime() || 0;
          const tB = b.timestamp?.toMillis?.() || b.createdAt?.toMillis?.() || new Date(b.date + ' ' + (b.time || '')).getTime() || 0;
          return tB - tA;
        });
        cachedLogs = data;
        setLogs(data);
        setLoading(false);
      });
    });
    return () => unsubscribe();
  }, []);
  return { logs, loading };
}

