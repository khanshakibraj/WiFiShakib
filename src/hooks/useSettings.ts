import { useState, useEffect } from 'react';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';


export interface GeneralSettings {
  telegramToken: string;
  telegramChatId: string;
  autoUnpaidEnabled: boolean;
}

const defaultGeneral: GeneralSettings = {
  telegramToken: '',
  telegramChatId: '',
  autoUnpaidEnabled: false,
};

export interface WhatsAppTemplates {
  paid: string;
  unpaid: string;
  broadcast: string;
}

const defaultTemplates: WhatsAppTemplates = {
  paid: `🧾 *INVOICE DETAILS*\nPayment Confirm\nName: {name}\nAmount: QAR {amount}\nStatus: PAID\nDate: {date}\nRef: {ref}\n\nThank you!`,
  unpaid: `Hello {name},
Phone: {phone}

This is a message from OPS WiFi.

📅 Service Start Date: {start_date}
📅 Service End Date: {end_date}
⏳ Overdue: {overdue_days} Days

📢 Payment Reminder
Your OPS WiFi subscription has been overdue.
Kindly renew your account as soon as possible, or we will disconnect the service.
Thank you`,
  broadcast: `Hello {name},
Phone: {phone}

This is a message from OPS WiFi.

📅 Service Start Date: {start_date}
📅 Service End Date: {end_date}
⏳ Overdue: {overdue_days} Days

📢 Payment Reminder
Your OPS WiFi subscription has been overdue.
Kindly renew your account as soon as possible, or we will disconnect the service.
Thank you`
};


export function useSettings() {
  const [templates, setTemplates] = useState<WhatsAppTemplates>(defaultTemplates);
  const [general, setGeneral] = useState<GeneralSettings>(defaultGeneral);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubT = () => {};
    let unsubG = () => {};
    
    try {
      unsubT = onSnapshot(doc(db, 'settings', 'whatsapp_templates'), (docSnap) => {
        if (docSnap.exists()) {
          setTemplates(docSnap.data() as WhatsAppTemplates);
        }
      });
      unsubG = onSnapshot(doc(db, 'settings', 'general'), (docSnap) => {
        if (docSnap.exists()) {
          setGeneral(docSnap.data() as GeneralSettings);
        }
      });
      setLoading(false);
    } catch(e) {
      console.error(e);
      setLoading(false);
    }
    
    return () => { unsubT(); unsubG(); };
  }, []);

  return { templates, general, loading };
}
