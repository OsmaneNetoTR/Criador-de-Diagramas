'use strict';

function parseSvgDimensions(svgString) {
  const wMatch = svgString.match(/\bwidth="(\d+(?:\.\d+)?)"/);
  const hMatch = svgString.match(/\bheight="(\d+(?:\.\d+)?)"/);
  const vbMatch = svgString.match(/viewBox="0 0 (\d+(?:\.\d+)?) (\d+(?:\.\d+)?)"/);
  const w = wMatch ? parseFloat(wMatch[1]) : vbMatch ? parseFloat(vbMatch[1]) : 800;
  const h = hMatch ? parseFloat(hMatch[1]) : vbMatch ? parseFloat(vbMatch[2]) : 600;
  return { w, h };
}

async function exportPdf(svgString) {
  const { jsPDF } = require('jspdf');
  const { w: svgW, h: svgH } = parseSvgDimensions(svgString);
  const scale = 2;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(svgW * scale);
  canvas.height = Math.round(svgH * scale);
  const ctx = canvas.getContext('2d');

  await new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve();
    };
    img.onerror = () => reject(new Error('Falha ao carregar SVG para PDF'));
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgString);
  });

  const imgData = canvas.toDataURL('image/png');
  const pxToMm = 0.264583;
  const w = svgW * pxToMm;
  const h = svgH * pxToMm;

  const doc = new jsPDF({
    orientation: w > h ? 'landscape' : 'portrait',
    unit: 'mm',
    format: [w + 20, h + 20]
  });

  doc.addImage(imgData, 'PNG', 10, 10, w, h);
  return doc.output('datauristring');
}

module.exports = { exportPdf };
