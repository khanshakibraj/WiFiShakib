const fs = require('fs');
let code = fs.readFileSync('src/pages/Receipt.tsx', 'utf8');

if (!code.includes("import html2canvas")) {
    code = code.replace("import React", "import html2canvas from 'html2canvas';\nimport toast from 'react-hot-toast';\nimport React");
}

if (!code.includes("Image as ImageIcon")) {
    code = code.replace("MessageCircle } from 'lucide-react'", "MessageCircle, Image as ImageIcon } from 'lucide-react'");
}

const isPaidBlock = "const isPaid = payment.status === 'paid';";
const handleImageShareBlock = `  const handleImageShare = async () => {
    if (!payment) return;
    const el = document.getElementById('receipt-card');
    if (!el) return;
    
    const toastId = toast.loading('Generating image...');
    try {
      const canvas = await html2canvas(el, { scale: 2, useCORS: true });
      canvas.toBlob(async (blob) => {
        if (!blob) {
          toast.error('Failed to create image', { id: toastId });
          return;
        }
        
        const file = new File([blob], \`receipt_\${payment.transactionId || 'payment'}.png\`, { type: 'image/png' });
        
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
          a.download = \`receipt_\${payment.transactionId || 'payment'}.png\`;
          a.click();
          URL.revokeObjectURL(url);
          toast.success('Image downloaded! You can now send it.', { id: toastId });
        }
      }, 'image/png');
    } catch (e) {
      console.error(e);
      toast.error('Failed to generate image', { id: toastId });
    }
  };

  ${isPaidBlock}`;

code = code.replace(isPaidBlock, handleImageShareBlock);

const receiptCardOpen = `<div className="bg-white w-full max-w-md rounded-2xl shadow-xl overflow-hidden print:shadow-none print:border print:border-slate-200 relative">`;
const newReceiptCardOpen = `<div id="receipt-card" className="bg-white w-full max-w-md rounded-2xl shadow-xl overflow-hidden print:shadow-none print:border print:border-slate-200 relative">`;

code = code.replace(receiptCardOpen, newReceiptCardOpen);


const buttonsBlock = `          <button 
            onClick={handleWhatsAppShare}
            className="bg-emerald-500 hover:bg-emerald-600 text-white px-3 py-2 rounded-lg shadow-sm flex items-center gap-2 text-sm font-medium transition-colors"
          >
            <MessageCircle className="h-4 w-4" /> Send Receipt
          </button>`;

const newButtonsBlock = `          <button 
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
          </button>`;

code = code.replace(buttonsBlock, newButtonsBlock);

fs.writeFileSync('src/pages/Receipt.tsx', code);
console.log('patched');
