const fs = require('fs');
let code = fs.readFileSync('src/pages/Receipt.tsx', 'utf8');

code = code.replace("import html2canvas from 'html2canvas';", "import { toBlob } from 'html-to-image';");

const oldCode = `    try {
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
    }`;

const newCode = `    try {
      const blob = await toBlob(el, { cacheBust: true, pixelRatio: 2, backgroundColor: '#ffffff' });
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
    } catch (e: any) {
      console.error('Image generation error:', e);
      toast.error('Failed to generate image: ' + (e.message || 'Unknown error'), { id: toastId });
    }`;

code = code.replace(oldCode, newCode);
fs.writeFileSync('src/pages/Receipt.tsx', code);
console.log('Patched Receipt.tsx');
