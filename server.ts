import cron from 'node-cron';
import 'dotenv/config';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import TelegramBot from 'node-telegram-bot-api';
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, query, where, getDocs, doc, updateDoc, addDoc, serverTimestamp, orderBy, limit } from 'firebase/firestore';
import fs from 'fs';
import PDFDocument from 'pdfkit';

const firebaseConfig = {
  projectId: "gen-lang-client-0397827901",
  appId: "1:194237551836:web:79e55075e4fa37f1fc5019",
  apiKey: "AIzaSyDlUYiIg54SuXzhYTg1vruftgEowzoYGXM",
  authDomain: "gen-lang-client-0397827901.firebaseapp.com",
};
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, "ai-studio-834ee3b0-b8b1-4164-aec5-e7e787fbfb6a");

const TELEGRAM_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '8942678290:AAEfivpWJxiTanbaGDXkc4pL5mJXROX0Inc';
const ADMIN_CHAT_ID = process.env.TELEGRAM_ADMIN_CHAT_ID || '6561403866';

let bot: TelegramBot | null = null;

if (TELEGRAM_TOKEN) {
  bot = new TelegramBot(TELEGRAM_TOKEN, { polling: true });

  const requireAdmin = (msg: any, callback: () => void) => {
    if (msg.chat.id.toString() !== ADMIN_CHAT_ID) {
      bot?.sendMessage(msg.chat.id, "Unauthorized access.");
      return;
    }
    callback();
  };

  bot.onText(/^\/(start|help)$/i, (msg) => {
    requireAdmin(msg, () => {
      const resp = `🤖 <b>Payment Management Bot</b>\n\n` +
        `<b>Available Commands:</b>\n` +
        `• /user &lt;number&gt; - Search customer &amp; copy number\n` +
        `• /users - All customers list (tap number to copy)\n` +
        `• /payments - Recent payments\n` +
        `• /paid - All paid payments\n` +
        `• /unpaid - Unpaid customers reminder\n` +
        `• /total - Payment &amp; revenue summary\n` +
        `• /history - Complete payment history\n` +
        `• /search &lt;text&gt; - Quick customer search\n` +
        `• /block &lt;number&gt; - Block customer\n` +
        `• /unblock &lt;number&gt; - Unblock customer\n` +
        `• /blocklist - View all blocked customers\n` +
        `• /newuser - Show new users & total paid\n` +
        `• /olduser - Show old users & total paid\n` +
        `• /payment &lt;number&gt; &lt;paid/unpaid&gt; &lt;amount&gt; - Add payment\n` +
        `• /log - Recent activity logs\n` +
        `• /renew &lt;number&gt; &lt;amount&gt; - Quick renew\n` +
        `• /due - Unpaid customers list\n` +
        `• /stats - Daily/monthly stats\n` +
        `• /pdf - Download payment PDF report\n` +
        `• /help - Show this message\n\n` +
        `💡 <i>Tip: Tap on any phone number inside a message to instantly copy it!</i>`;
      bot?.sendMessage(msg.chat.id, resp, { parse_mode: 'HTML' });
    });
  });

  bot.onText(/\/log/, (msg) => {
    requireAdmin(msg, async () => {
      try {
        const q = query(collection(db, 'activity_logs'), orderBy('timestamp', 'desc'), limit(10));
        const snap = await getDocs(q);
        let resp = `📋 <b>RECENT ACTIVITY LOGS (Last 10)</b>\n\n`;
        snap.forEach(d => {
          const l = d.data();
          resp += `🔹 <b>${l.title || l.actionType}</b>\n` +
                  `👤 ${l.customerName} (${l.phoneNumber || l.roomNumber})\n` +
                  `⏱️ ${l.date} ${l.time || ''}\n` +
                  `ℹ️ ${l.details || '-'}\n\n`;
        });
        if (snap.empty) resp += "No recent logs found.";
        bot?.sendMessage(msg.chat.id, resp, { parse_mode: 'HTML' });
      } catch (err) {
        bot?.sendMessage(msg.chat.id, "Error fetching logs: " + (err as any).message);
      }
    });
  });

  bot.onText(/^\/renew(?:\s+(.*))?$/i, (msg, match) => {
    requireAdmin(msg, async () => {
      const args = match?.[1]?.trim().split(/\s+/);
      if (!args || args.length < 2 || !args[0] || !args[1]) {
        bot?.sendMessage(msg.chat.id, "Usage: /renew <number> <amount>\nExample: /renew 97412345678 150");
        return;
      }
      const phone = args[0];
      const amount = Number(args[1]);
      
      try {
        const q = query(collection(db, 'customers'), where('phoneNumber', '==', phone));
        const snap = await getDocs(q);
        if (snap.empty) {
          bot?.sendMessage(msg.chat.id, "Customer not found for number: " + phone);
          return;
        }
        
        const custDoc = snap.docs[0];
        const cust = custDoc.data();
        
        const prevPaid = Number(cust.totalPaid || 0);
        const prevUnpaid = Number(cust.totalUnpaid || 0);
        const totalPaid = prevPaid + amount;
        
        // When renewing, we typically assume previous unpaid is cleared or they are paying exactly what's due
        // If they pay exactly their monthly plan, or more, unpaid drops to 0. 
        // For simplicity (as per requested Quick Renew), we set totalUnpaid to 0 or reduce it.
        const totalUnpaid = 0; // Simple logic: renewal clears old unpaid balance
        const totalPayment = Number(cust.totalPayment || 0) + amount;

        const newPayment = {
          customerName: cust.customerName,
          phoneNumber: cust.phoneNumber,
          roomNumber: cust.roomNumber,
          amount: amount,
          status: 'paid',
          source: 'telegram',
          transactionId: 'BOT-RNW-' + Math.floor(Math.random()*10000),
          date: new Date().toISOString().split('T')[0],
          time: new Date().toLocaleTimeString('en-US', { hour12: true, hour: '2-digit', minute: '2-digit' }),
          notes: 'Auto-Renew via Telegram Bot',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        };
        
        await addDoc(collection(db, 'payments'), newPayment);
        
        await updateDoc(doc(db, 'customers', custDoc.id), {
          totalPaid,
          totalUnpaid,
          totalPayment,
          lastPaymentDate: newPayment.date,
          lastPaymentAmount: amount,
          lastTransactionRef: newPayment.transactionId,
          paymentStatus: 'paid',
          updatedAt: serverTimestamp()
        });

        // Log Activity
        await addDoc(collection(db, 'activity_logs'), {
          actionType: 'renewal',
          title: `Subscription Renewed via Telegram: ${cust.customerName}`,
          customerName: cust.customerName,
          phoneNumber: cust.phoneNumber,
          roomNumber: cust.roomNumber,
          amount: amount,
          previousPaid: prevPaid,
          newPaid: totalPaid,
          previousUnpaid: prevUnpaid,
          newUnpaid: totalUnpaid,
          previousStatus: cust.paymentStatus || 'unpaid',
          newStatus: 'paid',
          source: 'telegram',
          details: `Quick Renewed via Telegram. Amount: QAR ${amount}. Paid balance: QAR ${prevPaid} -> QAR ${totalPaid}. Unpaid balance: QAR ${prevUnpaid} -> QAR 0.`,
          transactionId: newPayment.transactionId,
          date: newPayment.date,
          time: newPayment.time,
          timestamp: serverTimestamp(),
          createdAt: serverTimestamp()
        });
        
        bot?.sendMessage(
          msg.chat.id, 
          `✅ <b>QUICK RENEW SUCCESSFUL!</b>\n\n` +
          `👤 <b>Name:</b> ${cust.customerName}\n` +
          `📱 <b>Number:</b> <code>${cust.phoneNumber}</code>\n` +
          `💰 <b>Amount Paid:</b> QAR ${amount}\n` +
          `🔖 <b>Ref:</b> <code>${newPayment.transactionId}</code>\n` +
          `📅 <b>Date:</b> ${newPayment.date}\n\n` +
          `<i>Previous Unpaid balance cleared (QAR 0)</i>`,
          { parse_mode: 'HTML' }
        );
      } catch(e) {
        bot?.sendMessage(msg.chat.id, "Failed to renew: " + (e as any).message);
      }
    });
  });

  bot.onText(/\/stats/, (msg) => {
    requireAdmin(msg, async () => {
      try {
        const d = new Date();
        const todayStr = d.toISOString().split('T')[0];
        const monthStr = todayStr.substring(0, 7); // YYYY-MM
        
        const snap = await getDocs(collection(db, 'payments'));
        let todayCount = 0, todayPaid = 0, todayUnpaid = 0;
        let monthCount = 0, monthPaid = 0, monthUnpaid = 0;
        
        snap.forEach(doc => {
          const p = doc.data();
          const amt = Number(p.amount) || 0;
          if (p.date === todayStr) {
            todayCount++;
            if (p.status === 'paid') todayPaid += amt;
            else todayUnpaid += amt;
          }
          if (p.date?.startsWith(monthStr)) {
            monthCount++;
            if (p.status === 'paid') monthPaid += amt;
            else monthUnpaid += amt;
          }
        });
        
        const resp = `📊 <b>STATISTICS SUMMARY</b>\n\n` +
          `📅 <b>TODAY (${todayStr})</b>\n` +
          `Transactions: ${todayCount}\n` +
          `🟢 Collected: QAR ${todayPaid.toFixed(2)}\n` +
          `🔴 Unpaid: QAR ${todayUnpaid.toFixed(2)}\n\n` +
          `📆 <b>THIS MONTH (${monthStr})</b>\n` +
          `Transactions: ${monthCount}\n` +
          `🟢 Collected: QAR ${monthPaid.toFixed(2)}\n` +
          `🔴 Unpaid: QAR ${monthUnpaid.toFixed(2)}`;
          
        bot?.sendMessage(msg.chat.id, resp, { parse_mode: 'HTML' });
      } catch (err) {
        bot?.sendMessage(msg.chat.id, "Error fetching stats.");
      }
    });
  });

  bot.onText(/\/total/, (msg) => {
    requireAdmin(msg, async () => {
      try {
        const paymentsSnap = await getDocs(collection(db, 'payments'));
        const customersSnap = await getDocs(collection(db, 'customers'));
        let total = 0, paid = 0, unpaid = 0;
        paymentsSnap.forEach(d => {
          const p = d.data();
          total += Number(p.amount) || 0;
          if (p.status === 'paid') paid += Number(p.amount) || 0;
          if (p.status === 'unpaid') unpaid += Number(p.amount) || 0;
        });
        const resp = `💰 <b>PAYMENT SUMMARY</b>\n\n` +
          `<b>Total Volume:</b> QAR ${total.toFixed(2)}\n\n` +
          `🟢 <b>Total Paid:</b> QAR ${paid.toFixed(2)}\n` +
          `🔴 <b>Total Unpaid:</b> QAR ${unpaid.toFixed(2)}\n\n` +
          `👥 <b>Total Customers:</b> ${customersSnap.size}\n` +
          `💳 <b>Total Transactions:</b> ${paymentsSnap.size}`;
        bot?.sendMessage(msg.chat.id, resp, { parse_mode: 'HTML' });
      } catch (err) {
        bot?.sendMessage(msg.chat.id, "Error fetching totals.");
      }
    });
  });

  bot.onText(/^\/user(?:\s+(.*))?$/i, (msg, match) => {
    requireAdmin(msg, async () => {
      const phone = match?.[1]?.trim();
      if (!phone) {
        bot?.sendMessage(msg.chat.id, "Usage: /user <number>\nExample: /user 97412345678");
        return;
      }
      try {
        const q = query(collection(db, 'customers'), where('phoneNumber', '==', phone));
        const snap = await getDocs(q);
        if (snap.empty) {
          bot?.sendMessage(msg.chat.id, "Customer not found for number: " + phone);
          return;
        }
        const custDoc = snap.docs[0];
        const cust = custDoc.data();
        
        // Also get payment history
        const pq = query(collection(db, 'payments'), where('phoneNumber', '==', phone), orderBy('date', 'desc'), limit(5));
        const psnap = await getDocs(pq);
        let historyStr = "";
        let i = 0;
        psnap.forEach((d) => {
           const p = d.data();
           historyStr += `${++i}. QAR ${p.amount} — <b>${p.status?.toUpperCase()}</b> — ${p.date} — <code>${p.transactionId || '-'}</code>\n`;
        });
        
        const isBlocked = cust.status === 'blocked' || cust.isBlocked === true;
        const statusBadge = isBlocked ? '🔴 BLOCKED' : '🟢 ACTIVE';

        const resp = `👤 <b>CUSTOMER PROFILE</b>\n\n` +
          `<b>Name:</b> ${cust.customerName}\n` +
          `<b>Number:</b> <code>${cust.phoneNumber}</code> (<i>tap to copy</i>)\n` +
          `<b>Room/OPT:</b> ${cust.roomNumber}\n\n` +
          `📅 <b>Join Date:</b> ${cust.joinDate || '-'}\n` +
          `💰 <b>Monthly Plan:</b> QAR ${cust.monthlyAmount || 0}\n` +
          `💵 <b>Total Paid:</b> QAR ${cust.totalPaid || 0}\n` +
          `🔴 <b>Total Unpaid:</b> QAR ${cust.totalUnpaid || 0}\n` +
          `📅 <b>Last Payment:</b> ${cust.lastPaymentDate || '-'}\n` +
          `💰 <b>Last Amount:</b> QAR ${cust.lastPaymentAmount || 0}\n` +
          `🏷️ <b>Status:</b> ${statusBadge}\n\n` +
          `📜 <b>Recent Payments:</b>\n${historyStr || 'No payment records'}\n\n` +
          `<i>Commands:</i>\n/block ${cust.phoneNumber}\n/unblock ${cust.phoneNumber}`;
        
        bot?.sendMessage(msg.chat.id, resp, { parse_mode: 'HTML' });
      } catch (err) {
        bot?.sendMessage(msg.chat.id, "Error finding customer.");
      }
    });
  });

  bot.onText(/^\/block(?:\s+(.*))?$/i, (msg, match) => {
    requireAdmin(msg, async () => {
       const phone = match?.[1]?.trim();
       if (!phone) {
         bot?.sendMessage(msg.chat.id, "Usage: /block <number>\nExample: /block 97412345678");
         return;
       }
       try {
         const q = query(collection(db, 'customers'), where('phoneNumber', '==', phone));
         const snap = await getDocs(q);
         if (snap.empty) {
           bot?.sendMessage(msg.chat.id, "Customer not found for number: " + phone);
           return;
         }
         const docRef = doc(db, 'customers', snap.docs[0].id);
         await updateDoc(docRef, { status: 'blocked', isBlocked: true, updatedAt: serverTimestamp() });
         const cust = snap.docs[0].data();

         // Log activity
         await addDoc(collection(db, 'activity_logs'), {
           actionType: 'customer_blocked',
           title: `Customer Blocked: ${cust.customerName}`,
           customerName: cust.customerName,
           phoneNumber: cust.phoneNumber,
           roomNumber: cust.roomNumber,
           previousStatus: 'active',
           newStatus: 'blocked',
           previousPaid: cust.totalPaid || 0,
           newPaid: cust.totalPaid || 0,
           previousUnpaid: cust.totalUnpaid || 0,
           newUnpaid: cust.totalUnpaid || 0,
           source: 'telegram',
           details: `Blocked via Telegram Bot (/block command)`,
           date: new Date().toISOString().split('T')[0],
           time: new Date().toLocaleTimeString('en-US', { hour12: true, hour: '2-digit', minute: '2-digit' }),
           timestamp: serverTimestamp(),
           createdAt: serverTimestamp()
         });

         bot?.sendMessage(
           msg.chat.id, 
           `🚫 <b>Customer BLOCKED</b>\n\n` +
           `👤 <b>Name:</b> ${cust.customerName}\n` +
           `📱 <b>Number:</b> <code>${cust.phoneNumber}</code>\n` +
           `🏠 <b>Room:</b> ${cust.roomNumber}\n` +
           `🔴 <b>Status:</b> BLOCKED\n\n` +
           `To unblock reply with:\n/unblock ${cust.phoneNumber}`, 
           { parse_mode: 'HTML' }
         );
       } catch(e) {
         bot?.sendMessage(msg.chat.id, "Error blocking customer.");
       }
    });
  });

  bot.onText(/^\/unblock(?:\s+(.*))?$/i, (msg, match) => {
    requireAdmin(msg, async () => {
       const phone = match?.[1]?.trim();
       if (!phone) {
         bot?.sendMessage(msg.chat.id, "Usage: /unblock <number>\nExample: /unblock 97412345678");
         return;
       }
       try {
         const q = query(collection(db, 'customers'), where('phoneNumber', '==', phone));
         const snap = await getDocs(q);
         if (snap.empty) {
           bot?.sendMessage(msg.chat.id, "Customer not found for number: " + phone);
           return;
         }
         const docRef = doc(db, 'customers', snap.docs[0].id);
         await updateDoc(docRef, { status: 'active', isBlocked: false, updatedAt: serverTimestamp() });
         const cust = snap.docs[0].data();

         // Log activity
         await addDoc(collection(db, 'activity_logs'), {
           actionType: 'customer_unblocked',
           title: `Customer Unblocked: ${cust.customerName}`,
           customerName: cust.customerName,
           phoneNumber: cust.phoneNumber,
           roomNumber: cust.roomNumber,
           previousStatus: 'blocked',
           newStatus: 'active',
           previousPaid: cust.totalPaid || 0,
           newPaid: cust.totalPaid || 0,
           previousUnpaid: cust.totalUnpaid || 0,
           newUnpaid: cust.totalUnpaid || 0,
           source: 'telegram',
           details: `Unblocked via Telegram Bot (/unblock command)`,
           date: new Date().toISOString().split('T')[0],
           time: new Date().toLocaleTimeString('en-US', { hour12: true, hour: '2-digit', minute: '2-digit' }),
           timestamp: serverTimestamp(),
           createdAt: serverTimestamp()
         });

         bot?.sendMessage(
           msg.chat.id, 
           `🟢 <b>Customer UNBLOCKED (Active)</b>\n\n` +
           `👤 <b>Name:</b> ${cust.customerName}\n` +
           `📱 <b>Number:</b> <code>${cust.phoneNumber}</code>\n` +
           `🏠 <b>Room:</b> ${cust.roomNumber}\n` +
           `🟢 <b>Status:</b> ACTIVE`, 
           { parse_mode: 'HTML' }
         );
       } catch(e) {
         bot?.sendMessage(msg.chat.id, "Error unblocking customer.");
       }
    });
  });

  bot.onText(/^\/(blocklist|blocked)$/i, (msg) => {
    requireAdmin(msg, async () => {
      try {
        const snap = await getDocs(collection(db, 'customers'));
        let count = 0;
        let resp = '⛔ <b>BLOCKED CUSTOMERS</b>\n\n';
        snap.forEach(d => {
          const c = d.data();
          if (c.status === 'blocked' || c.isBlocked) {
            count++;
            resp += `${count}. 👤 <b>${c.customerName}</b>\n` +
                    `📱 Number: <code>${c.phoneNumber}</code>\n` +
                    `🏠 Room: ${c.roomNumber}\n` +
                    `💰 Due: QAR ${c.totalUnpaid || 0}\n\n`;
          }
        });
        if (count === 0) {
          bot?.sendMessage(msg.chat.id, '🎉 No blocked customers found.');
          return;
        }
        resp = resp.replace('⛔ <b>BLOCKED CUSTOMERS</b>', `⛔ <b>BLOCKED CUSTOMERS (${count})</b>`);
        bot?.sendMessage(msg.chat.id, resp, { parse_mode: 'HTML' });
      } catch(e) {
        bot?.sendMessage(msg.chat.id, 'Error fetching blocked customers.');
      }
    });
  });


  bot.onText(/^\/newuser/i, (msg) => {
    requireAdmin(msg, async () => {
      try {
        const snap = await getDocs(collection(db, 'customers'));
        let count = 0;
        let totalPaid = 0;
        let resp = '🆕 <b>NEW USERS</b>\n\n';
        
        snap.forEach(d => {
          const c = d.data();
          
          if (c.userType === 'new') {
            count++;
            totalPaid += Number(c.totalPaid || 0);
            resp += `${count}. 👤 <b>${c.customerName}</b>\n` +
                    `📱 <code>${c.phoneNumber}</code> | 🏠 ${c.roomNumber}\n` +
                    `💰 Paid: QAR ${c.totalPaid || 0} | Due: QAR ${c.totalUnpaid || 0}\n\n`;
          }
        });
        
        if (count === 0) {
          bot?.sendMessage(msg.chat.id, 'No new users found.');
          return;
        }
        
        resp = resp.replace('🆕 <b>NEW USERS</b>', `🆕 <b>NEW USERS (${count})</b>\n💵 <b>Total Paid:</b> QAR ${totalPaid.toFixed(2)}`);
        bot?.sendMessage(msg.chat.id, resp, { parse_mode: 'HTML' });
      } catch (err) {
        bot?.sendMessage(msg.chat.id, "Error fetching new users.");
      }
    });
  });

  bot.onText(/^\/olduser/i, (msg) => {
    requireAdmin(msg, async () => {
      try {
        const snap = await getDocs(collection(db, 'customers'));
        let count = 0;
        let totalPaid = 0;
        let messages = [];
        let currentMessage = '👥 <b>OLD USERS</b>\n\n';
        
        snap.forEach(d => {
          const c = d.data();
          
          if (c.userType === 'old') {
            count++;
            totalPaid += Number(c.totalPaid || 0);
            const line = `${count}. 👤 <b>${c.customerName}</b>\n` +
                    `📱 <code>${c.phoneNumber}</code> | 🏠 ${c.roomNumber}\n` +
                    `💰 Paid: QAR ${c.totalPaid || 0} | Due: QAR ${c.totalUnpaid || 0}\n\n`;
            
            if (currentMessage.length + line.length > 3800) {
              messages.push(currentMessage);
              currentMessage = line;
            } else {
              currentMessage += line;
            }
          }
        });
        
        if (count === 0) {
          bot?.sendMessage(msg.chat.id, 'No old users found.');
          return;
        }
        
        messages.push(currentMessage);
        messages[0] = messages[0].replace('👥 <b>OLD USERS</b>', `👥 <b>OLD USERS (${count})</b>\n💵 <b>Total Paid:</b> QAR ${totalPaid.toFixed(2)}`);
        
        for (const m of messages) {
          await bot?.sendMessage(msg.chat.id, m, { parse_mode: 'HTML' });
        }
      } catch (err) {
        bot?.sendMessage(msg.chat.id, "Error fetching old users.");
      }
    });
  });

  bot.onText(/\/users/, (msg) => {
    requireAdmin(msg, async () => {
      try {
        const snap = await getDocs(collection(db, 'customers'));
        let count = 0;
        let messages = [];
        let currentMessage = `👥 <b>ALL CUSTOMERS (${snap.size})</b>\n\n`;
        
        snap.forEach(d => {
          count++;
          const c = d.data();
          const isBlocked = c.status === 'blocked' || c.isBlocked === true;
          const emoji = isBlocked ? '🔴' : '🟢';
          const num = c.phoneNumber?.startsWith('974') ? c.phoneNumber : '974' + c.phoneNumber;
          
          const line = `${count}. ${emoji} <b>${c.customerName}</b>\n` +
            `📱 <code>${c.phoneNumber}</code> (<i>tap to copy</i>)\n` +
            `🏠 Room: ${c.roomNumber} | Plan: QAR ${c.monthlyAmount || 0}\n` +
            `💬 <a href="https://wa.me/${num}">WhatsApp Chat</a>\n\n`;
          
          if (currentMessage.length + line.length > 3800) {
            messages.push(currentMessage);
            currentMessage = line;
          } else {
            currentMessage += line;
          }
        });
        
        if (count > 0) {
          messages.push(currentMessage);
          for (const m of messages) {
            await bot?.sendMessage(msg.chat.id, m, { parse_mode: 'HTML' });
          }
        } else {
          bot?.sendMessage(msg.chat.id, "No customers found.");
        }
      } catch(e) {
        bot?.sendMessage(msg.chat.id, "Error fetching customers.");
      }
    });
  });

  bot.onText(/\/payments/, (msg) => {
    requireAdmin(msg, async () => {
      try {
        const q = query(collection(db, 'payments'), orderBy('createdAt', 'desc'), limit(50));
        const snap = await getDocs(q);
        let resp = `💰 <b>RECENT PAYMENTS</b>\n\n`;
        snap.forEach(d => {
          const p = d.data();
          const statusEmoji = p.status === 'paid' ? '🟢' : '🔴';
          resp += `• ${statusEmoji} QAR ${p.amount} - <b>${p.customerName}</b> (<code>${p.phoneNumber || p.roomNumber}</code>) [${p.status?.toUpperCase()}]\n`;
        });
        if (resp.length > 4000) resp = resp.substring(0, 4000) + '...';
        bot?.sendMessage(msg.chat.id, resp, { parse_mode: 'HTML' });
      } catch(e) {
        bot?.sendMessage(msg.chat.id, "Error fetching payments.");
      }
    });
  });

  bot.onText(/\/history/, (msg) => {
    requireAdmin(msg, async () => {
      try {
        const q = query(collection(db, 'payments'), orderBy('createdAt', 'desc'), limit(100));
        const snap = await getDocs(q);
        let messages = [];
        let currentMessage = `📚 <b>PAYMENT HISTORY (${snap.size})</b>\n\n`;
        
        snap.forEach(d => {
          const p = d.data();
          const statusEmoji = p.status === 'paid' ? '🟢' : '🔴';
          const line = `• ${statusEmoji} <b>${p.customerName}</b> | <code>${p.phoneNumber || p.roomNumber}</code> | QAR ${p.amount} | ${p.date}\n`;
          
          if (currentMessage.length + line.length > 3800) {
            messages.push(currentMessage);
            currentMessage = line;
          } else {
            currentMessage += line;
          }
        });
        messages.push(currentMessage);
        
        for (const m of messages) {
          await bot?.sendMessage(msg.chat.id, m, { parse_mode: 'HTML' });
        }
      } catch(e) {
        bot?.sendMessage(msg.chat.id, "Error fetching history.");
      }
    });
  });

  bot.onText(/\/paid/, (msg) => {
    requireAdmin(msg, async () => {
      try {
        const q = query(collection(db, 'payments'), where('status', '==', 'paid'), orderBy('date', 'desc'), limit(100));
        const snap = await getDocs(q);
        let messages = [];
        let currentMessage = `🟢 <b>PAID PAYMENTS (${snap.size})</b>\n\n`;
        
        snap.forEach(d => {
          const p = d.data();
          const line = `• QAR ${p.amount} - <b>${p.customerName}</b> - <code>${p.phoneNumber || p.roomNumber}</code> - ${p.date}\n`;
          
          if (currentMessage.length + line.length > 3800) {
            messages.push(currentMessage);
            currentMessage = line;
          } else {
            currentMessage += line;
          }
        });
        messages.push(currentMessage);
        
        for (const m of messages) {
          await bot?.sendMessage(msg.chat.id, m, { parse_mode: 'HTML' });
        }
      } catch(e) {
        bot?.sendMessage(msg.chat.id, "Error fetching paid payments.");
      }
    });
  });

  bot.onText(/^\/(unpaid|due)$/i, (msg) => {
    requireAdmin(msg, async () => {
      try {
        const snap = await getDocs(collection(db, 'customers'));
        let count = 0;
        let messages = [];
        let currentMessage = `🔴 <b>UNPAID CUSTOMERS</b>\n\n`;
        
        snap.forEach(d => {
          const c = d.data();
          const isBlocked = c.status === 'blocked' || c.isBlocked === true;
          
          let daysPassed = 0;
          const refDate = c.lastPaymentDate || c.joinDate;
          if (refDate) {
            const diffTime = Math.abs(new Date().getTime() - new Date(refDate).getTime());
            daysPassed = Math.floor(diffTime / (1000 * 60 * 60 * 24));
          }
          
          const validityDays = c.validityDays || 31;
          const isExpired = daysPassed > validityDays;
          const isUnpaid = c.paymentStatus === 'unpaid' || c.totalUnpaid > 0 || isExpired;
          
          if (isUnpaid && !isBlocked) {
            count++;
            const num = c.phoneNumber?.startsWith('974') ? c.phoneNumber : '974' + c.phoneNumber;
            const waLink = c.phoneNumber ? `https://wa.me/${num}` : '#';
            
            const line = `${count}. 👤 <b>${c.customerName}</b>\n` +
              `📱 Number: <code>${c.phoneNumber}</code> (<i>tap to copy</i>)\n` +
              `🏠 Room: ${c.roomNumber} | 💰 Due: <b>QAR ${c.totalUnpaid || c.monthlyAmount || 0}</b>\n` +
              `⏳ Overdue: ${daysPassed}/${validityDays} Days\n` +
              `💬 <a href="${waLink}">Send WhatsApp Reminder</a>\n\n`;
            
            if (currentMessage.length + line.length > 3800) {
              messages.push(currentMessage);
              currentMessage = line;
            } else {
              currentMessage += line;
            }
          }
        });
        
        if (count === 0) {
          bot?.sendMessage(msg.chat.id, "🎉 All clear! No unpaid customers.");
          return;
        }
        
        messages.push(currentMessage);
        messages[0] = messages[0].replace('🔴 <b>UNPAID CUSTOMERS</b>\n\n', `🔴 <b>UNPAID CUSTOMERS (${count})</b>\n\n`);

        for (const m of messages) {
          await bot?.sendMessage(msg.chat.id, m, { parse_mode: 'HTML' });
        }
      } catch(e) {
        bot?.sendMessage(msg.chat.id, "Error fetching unpaid.");
      }
    });
  });

  bot.onText(/^\/search(?:\s+(.*))?$/i, (msg, match) => {
    requireAdmin(msg, async () => {
       const text = match?.[1]?.trim().toLowerCase();
       if (!text) {
         bot?.sendMessage(msg.chat.id, "Usage: /search <text>\nExample: /search Shakib");
         return;
       }
       try {
         const snap = await getDocs(collection(db, 'customers'));
         let resp = `🔍 <b>SEARCH RESULTS</b>\n\n`;
         let count = 0;
         snap.forEach(d => {
           const c = d.data();
           if (c.customerName?.toLowerCase().includes(text) || c.roomNumber?.toLowerCase().includes(text) || c.phoneNumber?.includes(text)) {
             const num = c.phoneNumber?.startsWith('974') ? c.phoneNumber : '974' + c.phoneNumber;
             const isBlocked = c.status === 'blocked' || c.isBlocked === true;
             const emoji = isBlocked ? '🔴' : '🟢';
             resp += `${emoji} <b>${c.customerName}</b>\n` +
               `📱 <code>${c.phoneNumber}</code> (<i>tap to copy</i>)\n` +
               `🏠 Room: ${c.roomNumber} | 💰 Paid: QAR ${c.totalPaid || 0} | 🔴 Unpaid: QAR ${c.totalUnpaid || 0}\n` +
               `💬 <a href="https://wa.me/${num}">WhatsApp Chat</a>\n\n`;
             count++;
           }
         });
         if (count === 0) resp += "No matching customers found.";
         if (resp.length > 4000) resp = resp.substring(0, 4000) + '...';
         bot?.sendMessage(msg.chat.id, resp, { parse_mode: 'HTML' });
       } catch(e) {
         bot?.sendMessage(msg.chat.id, "Error searching.");
       }
    });
  });

  bot.onText(/^\/payment(?:\s+(.*))?$/i, (msg, match) => {
    requireAdmin(msg, async () => {
      const args = match?.[1]?.trim().split(/\s+/);
      if (!args || args.length < 3) {
        bot?.sendMessage(msg.chat.id, "Usage: /payment <number> <paid|unpaid> <amount>\nExample: /payment 97412345678 paid 150");
        return;
      }
      
      const number = args[0];
      const status = args[1]?.toLowerCase();
      const amount = Number(args[2]);

      if (status !== 'paid' && status !== 'unpaid') {
        bot?.sendMessage(msg.chat.id, "Invalid status. Must be 'paid' or 'unpaid'.\nUsage: /payment <number> <paid|unpaid> <amount>");
        return;
      }
      
      try {
        const q = query(collection(db, 'customers'), where('phoneNumber', '==', number));
        const snap = await getDocs(q);
        if (snap.empty) {
           bot?.sendMessage(msg.chat.id, "Customer not found for number: " + number);
           return;
        }
        
        const custDoc = snap.docs[0];
        const cust = custDoc.data();
        
        const newPayment = {
          customerName: cust.customerName,
          phoneNumber: cust.phoneNumber,
          roomNumber: cust.roomNumber,
          amount: amount,
          status: status,
          source: 'telegram',
          transactionId: 'BOT-' + Math.floor(Math.random()*10000),
          date: new Date().toISOString().split('T')[0],
          time: new Date().toLocaleTimeString('en-US', { hour12: true, hour: '2-digit', minute: '2-digit' }),
          notes: 'Added via Telegram Bot',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        };
        
        await addDoc(collection(db, 'payments'), newPayment);
        
        let totalPaid = Number(cust.totalPaid || 0);
        let totalUnpaid = Number(cust.totalUnpaid || 0);
        let totalPayment = Number(cust.totalPayment || 0);
        if (status === 'paid') {
          totalPaid += amount;
          totalPayment += amount;
          totalUnpaid = Math.max(0, totalUnpaid - amount);
        } else {
          totalUnpaid += amount;
          totalPayment += amount;
        }
        
        await updateDoc(doc(db, 'customers', custDoc.id), {
          totalPaid,
          totalUnpaid,
          totalPayment,
          lastPaymentDate: newPayment.date,
          lastPaymentAmount: amount,
          lastTransactionRef: newPayment.transactionId,
          paymentStatus: status,
          updatedAt: serverTimestamp()
        });

        // Log Activity
        await addDoc(collection(db, 'activity_logs'), {
          actionType: 'payment_added',
          title: `Payment via Telegram (${status.toUpperCase()}): ${cust.customerName}`,
          customerName: cust.customerName,
          phoneNumber: cust.phoneNumber,
          roomNumber: cust.roomNumber,
          amount: amount,
          previousPaid: Number(cust.totalPaid || 0),
          newPaid: totalPaid,
          previousUnpaid: Number(cust.totalUnpaid || 0),
          newUnpaid: totalUnpaid,
          previousStatus: cust.paymentStatus || 'unpaid',
          newStatus: status,
          source: 'telegram',
          details: `Payment recorded via Telegram Bot command /payment. Amount: QAR ${amount} [${status.toUpperCase()}]. Ref: ${newPayment.transactionId}`,
          transactionId: newPayment.transactionId,
          date: newPayment.date,
          time: newPayment.time,
          timestamp: serverTimestamp(),
          createdAt: serverTimestamp()
        });
        
        bot?.sendMessage(
          msg.chat.id, 
          `✅ <b>Payment Saved from Telegram!</b>\n\n` +
          `👤 <b>Name:</b> ${cust.customerName}\n` +
          `📱 <b>Number:</b> <code>${cust.phoneNumber}</code>\n` +
          `💰 <b>Amount:</b> QAR ${amount}\n` +
          `🟢 <b>Status:</b> ${status.toUpperCase()}\n` +
          `🔖 <b>Ref:</b> <code>${newPayment.transactionId}</code>\n` +
          `📅 <b>Date:</b> ${newPayment.date}`,
          { parse_mode: 'HTML' }
        );
      } catch(e) {
        bot?.sendMessage(msg.chat.id, "Failed to save payment: " + (e as any).message);
      }
    });
  });

  bot.onText(/\/pdf(?:\s+(\d+))?/, (msg, match) => {
    requireAdmin(msg, async () => {
      const days = match?.[1] ? parseInt(match[1]) : 30;
      
      try {
        const q = query(collection(db, 'payments'), orderBy('createdAt', 'desc'), limit(200));
        const snap = await getDocs(q);
        
        const targetDate = new Date();
        targetDate.setDate(targetDate.getDate() - days);
        
        const filtered = snap.docs.map(d => d.data()).filter(p => new Date(p.date) >= targetDate);
        
        const docName = `Report_${days}_days.pdf`;
        const filePath = path.join(process.cwd(), docName);
        
        const pdfDoc = new PDFDocument({ margin: 30 });
        const stream = fs.createWriteStream(filePath);
        pdfDoc.pipe(stream);
        
        pdfDoc.fontSize(18).text(`Payment Report (Last ${days} days)`, { align: 'center' });
        pdfDoc.moveDown();
        pdfDoc.fontSize(10).text(`Generated: ${new Date().toLocaleString()}`, { align: 'center' });
        pdfDoc.moveDown();
        
        let totalAmount = 0;
        
        filtered.forEach((p, i) => {
           pdfDoc.fontSize(9).text(`${i+1}. ${p.date} - ${p.customerName} (${p.phoneNumber || p.roomNumber}) - QAR ${p.amount} [${p.status?.toUpperCase()}] - Ref: ${p.transactionId || '-'}`);
           if (p.status === 'paid') totalAmount += Number(p.amount);
        });
        
        pdfDoc.moveDown();
        pdfDoc.fontSize(12).text(`Total Paid Volume: QAR ${totalAmount.toFixed(2)}`);
        
        pdfDoc.end();
        
        stream.on('finish', () => {
           bot?.sendDocument(msg.chat.id, filePath).then(() => {
              fs.unlinkSync(filePath);
           });
        });
      } catch(e) {
        bot?.sendMessage(msg.chat.id, "Error generating PDF.");
      }
    });
  });

  bot.on('polling_error', (error) => {
    if (error && error.message && (error.message.includes('fetch failed') || error.message.includes('409 Conflict'))) {
      // Ignore network errors and multiple instance conflicts from polling
      return;
    }
    console.log("Polling error:", error.message || error);
  });

  // Handle uncaught exceptions to prevent server crash
  process.on('uncaughtException', (err: any) => {
    if (err && err.message && err.message.includes('fetch failed')) {
      return;
    }
    console.error('Uncaught Exception:', err);
  });

  process.on('unhandledRejection', (reason: any, promise) => {
    if (reason && reason.message && reason.message.includes('fetch failed')) {
      return;
    }
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  });
}

async function startServer() {
  const appExpress = express();
  const PORT = 3000;

  appExpress.use(express.json());

  appExpress.post('/api/notify-payment', (req, res) => {
    const p = req.body;
    if (bot && ADMIN_CHAT_ID) {
      const msg = `✅ <b>PAYMENT RECEIVED</b>\n\n` +
        `👤 <b>Customer:</b> ${p.customerName}\n` +
        `📱 <b>Number:</b> <code>${p.phoneNumber || '-'}</code> (<i>tap to copy</i>)\n` +
        `🏠 <b>Room/OPT:</b> ${p.roomNumber}\n\n` +
        `💰 <b>Amount:</b> QAR ${Number(p.amount).toFixed(2)}\n` +
        `🟢 <b>Status:</b> ${p.status?.toUpperCase()}\n\n` +
        `📅 <b>Date:</b> ${p.date}\n` +
        `⏰ <b>Time:</b> ${p.time || '-'}\n\n` +
        `🔖 <b>Ref:</b> <code>${p.transactionId || '-'}</code>\n\n` +
        `💵 <b>Total Paid:</b> QAR ${Number(p.totalPaid || 0).toFixed(2)}\n` +
        `🔴 <b>Total Unpaid:</b> QAR ${Number(p.totalUnpaid || 0).toFixed(2)}`;
      
      bot.sendMessage(ADMIN_CHAT_ID, msg, { parse_mode: 'HTML' }).catch(console.error);
    }
    res.json({ success: true });
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    appExpress.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    appExpress.use(express.static(distPath));
    appExpress.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  appExpress.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

// Daily Unpaid Customers Alert (Runs at 10:00 AM everyday)
cron.schedule("0 10 * * *", async () => {
  if (!bot || !ADMIN_CHAT_ID) return;
  
  try {
    const snap = await getDocs(collection(db, 'customers'));
    let count = 0;
    let messages = [];
    let currentMessage = `🔔 <b>DAILY UNPAID REMINDER</b>\n\n`;
    
    snap.forEach(d => {
      const c = d.data();
      const isBlocked = c.status === 'blocked' || c.isBlocked === true;
      
      let daysPassed = 0;
      const refDate = c.lastPaymentDate || c.joinDate;
      if (refDate) {
        const diffTime = Math.abs(new Date().getTime() - new Date(refDate).getTime());
        daysPassed = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      }
      
      const validityDays = c.validityDays || 31;
      const isExpired = daysPassed > validityDays;
      const isUnpaid = c.paymentStatus === 'unpaid' || c.totalUnpaid > 0 || isExpired;
      
      if (isUnpaid && !isBlocked) {
        count++;
        const num = c.phoneNumber?.startsWith('974') ? c.phoneNumber : '974' + c.phoneNumber;
        const waLink = c.phoneNumber ? `https://wa.me/${num}` : '#';
        
        const line = `${count}. 👤 <b>${c.customerName}</b>\n` +
          `📱 Number: <code>${c.phoneNumber}</code> (<i>tap to copy</i>)\n` +
          `🏠 Room: ${c.roomNumber} | 💰 Due: QAR ${c.totalUnpaid || c.monthlyAmount || 0}\n` +
          `⏳ Overdue: ${daysPassed}/${validityDays} Days\n` +
          `💬 <a href="${waLink}">WhatsApp</a>\n\n`;
        
        if (currentMessage.length + line.length > 3800) {
          messages.push(currentMessage);
          currentMessage = line;
        } else {
          currentMessage += line;
        }
      }
    });
    
    if (count > 0) {
      messages.push(currentMessage);
      messages[0] = messages[0].replace('🔔 <b>DAILY UNPAID REMINDER</b>\n\n', `🔔 <b>DAILY UNPAID REMINDER (${count} Customers)</b>\n\n`);
      
      for (const m of messages) {
        await bot?.sendMessage(ADMIN_CHAT_ID, m, { parse_mode: 'HTML' });
      }
    }
  } catch (err) {
    console.error("Cron error", err);
  }
});
