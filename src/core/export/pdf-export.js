'use strict';

async function exportPdf(svgString) {
  const { jsPDF } = require('jspdf');

  const img = new Image();
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const scale = 2;

  await new Promise((resolve, reject) => {
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      canvas.width = img.naturalWidth * scale;
      canvas.height = img.naturalHeight * scale;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0);
      URL.revokeObjectURL(url);
      resolve();
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Falha ao carregar SVG para PDF'));
    };
    img.src = url;
  });

  const imgData = canvas.toDataURL('image/png');
  const pxToMm = 0.264583;
  const w = img.naturalWidth * pxToMm;
  const h = img.naturalHeight * pxToMm;

  const doc = new jsPDF({
    orientation: w > h ? 'landscape' : 'portrait',
    unit: 'mm',
    format: [w + 20, h + 20]
  });

  doc.addImage(imgData, 'PNG', 10, 10, w, h);
  return doc.output('datauristring');
}

module.exports = { exportPdf };
