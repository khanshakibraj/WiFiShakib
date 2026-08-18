import { collection, getDocs, updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';
import { sendTelegramMessage } from './telegram';
import { recordActivityLog } from './activityLogger';

// Helper to check if dates are diff by > validityDays
const isExpired = (lastDateStr: string, validityDays: number) => {
  if (!lastDateStr) return true;
  const lastDate = new Date(lastDateStr);
  if (isNaN(lastDate.getTime())) return true;
  
  const now = new Date();
  const diffTime = Math.abs(now.getTime() - lastDate.getTime());
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  
  return diffDays >= validityDays;
};

export const runAutoUnpaidCheck = async (generalSettings: any) => {
  if (!generalSettings?.autoUnpaidEnabled) return;
  
  // Only run once per day
  const lastRun = localStorage.getItem('autoUnpaidLastRun');
  const today = new Date().toISOString().split('T')[0];
  // if (lastRun === today) return; // Temporarily disabled for testing

  try {
    const snap = await getDocs(collection(db, 'customers'));
    let updatedCount = 0;
    
    for (const d of snap.docs) {
      const c = d.data();
      const validity = c.validityDays ? Number(c.validityDays) : 31;
      
      // If they are active and currently paid
      if (c.status !== 'blocked' && c.isBlocked !== true && c.paymentStatus === 'paid') {
        const lastDate = c.lastPaymentDate || c.joinDate;
        
        if (isExpired(lastDate, validity)) {
          // Change to unpaid
          let currentUnpaid = Number(c.totalUnpaid) || 0;
          let monthly = Number(c.monthlyAmount) || 0;
          
          await updateDoc(doc(db, 'customers', d.id), {
            paymentStatus: 'unpaid',
            totalUnpaid: currentUnpaid + monthly,
            updatedAt: serverTimestamp()
          });

          updatedCount++;

          // Send Telegram Notification
          if (generalSettings.telegramToken && generalSettings.telegramChatId) {
             let num = c.phoneNumber || '';
             if (!num.startsWith('974') && !num.startsWith('+')) num = '974' + num;
             num = num.replace(/\D/g, '');
             const waLink = `https://wa.me/\${num}?text=Hello \${encodeURIComponent(c.customerName || '')}, your WiFi subscription has expired. Please make a payment.`;

             const text = `⚠️ <b>Auto-Unpaid Alert</b>\n\n👤 <b>Customer:</b> \${c.customerName}\n📱 <b>Phone:</b> \${c.phoneNumber}\n💰 <b>Monthly:</b> QAR \${monthly}\n📅 <b>Last Paid:</b> \${lastDate}\n\nThis customer has exceeded their \${validity} days validity and has been automatically marked as UNPAID.\n\n💬 <a href="\${waLink}">Send WhatsApp Reminder</a>`;
             
             await sendTelegramMessage(generalSettings.telegramToken, generalSettings.telegramChatId, text);
          }
          
          await recordActivityLog({
            actionType: 'auto_unpaid',
            title: 'Auto-Unpaid Alert',
            source: 'system',
            details: `System auto-marked \${c.customerName} as unpaid after \${validity} days.`,
            amount: 0,
            customerName: c.customerName,
            roomNumber: c.roomNumber
          });
        }
      }
    }

    if (updatedCount > 0) {
      console.log(`AutoUnpaid: Marked \${updatedCount} customers as unpaid.`);
    }

    localStorage.setItem('autoUnpaidLastRun', today);
  } catch (err) {
    console.error('Error running Auto Unpaid Check:', err);
  }
};
