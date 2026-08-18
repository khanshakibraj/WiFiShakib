const fs = require('fs');
let code = fs.readFileSync('src/pages/AddPayment.tsx', 'utf8');

const target = `        // If it's a paid amount, reduce the unpaid balance (down to 0)
        totalUnpaid = isPaid 
            ? Math.max(0, prevUnpaid - amount) 
            : prevUnpaid + amount;

        const totalPayment = (custData.totalPayment || 0) + amount;

        if (isPaid) {
          // If paying, mark all previous unpaid as paid for this customer
          const unpaidQ = query(collection(db, 'payments'), where('phoneNumber', '==', formData.phoneNumber));
          const unpaidSnap = await getDocs(unpaidQ);
          const unpaidDocs = unpaidSnap.docs.filter(d => d.data().status === 'unpaid');
          
          for (const uDoc of unpaidDocs) {
            await updateDoc(doc(db, 'payments', uDoc.id), { 
              status: 'paid',
              updatedAt: serverTimestamp() 
            });
          }

          // Clear unpaid balance entirely if we mark all as paid
          if (unpaidDocs.length > 0) {
            totalPaid += totalUnpaid; // add whatever was unpaid to totalPaid
            totalUnpaid = 0;
          }
        }`;

const replacement = `        const monthlyAmount = Number(custData.monthlyAmount || 25);
        
        // If it's a paid amount, reduce the unpaid balance (down to 0)
        totalUnpaid = isPaid 
            ? Math.max(0, prevUnpaid - amount) 
            : prevUnpaid + amount;

        const totalPayment = (custData.totalPayment || 0) + amount;

        let advanceMonths = 0;
        if (isPaid && amount > prevUnpaid) {
           const excess = amount - prevUnpaid;
           advanceMonths = Math.floor(excess / monthlyAmount);
        }
        
        // Calculate the new validity days based on advance payment, or user's input
        // If user explicitly typed a different validity in the form, we can respect it,
        // but if they just left the default '31', we can boost it if they paid in advance.
        let calculatedValidity = Number(formData.validityDays);
        if (advanceMonths > 1 && calculatedValidity === 31) {
            calculatedValidity = advanceMonths * 31;
        }

        if (isPaid) {
          // If paying, mark all previous unpaid as paid for this customer IF they fully paid off the balance
          if (amount >= prevUnpaid) {
              const unpaidQ = query(collection(db, 'payments'), where('phoneNumber', '==', formData.phoneNumber));
              const unpaidSnap = await getDocs(unpaidQ);
              const unpaidDocs = unpaidSnap.docs.filter(d => d.data().status === 'unpaid');
              
              for (const uDoc of unpaidDocs) {
                await updateDoc(doc(db, 'payments', uDoc.id), { 
                  status: 'paid',
                  updatedAt: serverTimestamp() 
                });
              }
          }
        }`;

code = code.replace(target, replacement);

const targetUpdate = `        await updateDoc(custRef, {
          totalPaid,
          totalUnpaid,
          totalPayment,
          lastPaymentDate: formData.date,
          lastPaymentAmount: amount,
          lastTransactionRef: formData.transactionId,
          validityDays: Number(formData.validityDays),
          paymentStatus: formData.status,
          updatedAt: serverTimestamp(),
        });`;

const replacementUpdate = `        await updateDoc(custRef, {
          totalPaid,
          totalUnpaid,
          totalPayment,
          lastPaymentDate: formData.date,
          lastPaymentAmount: amount,
          lastTransactionRef: formData.transactionId,
          validityDays: calculatedValidity,
          paymentStatus: totalUnpaid > 0 ? 'unpaid' : formData.status,
          updatedAt: serverTimestamp(),
        });`;

code = code.replace(targetUpdate, replacementUpdate);
fs.writeFileSync('src/pages/AddPayment.tsx', code);
