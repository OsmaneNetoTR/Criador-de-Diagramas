'use strict';

function parseSvgDimensions(svgString) {
  const wMatch = svgString.match(/\bwidth="(\d+(?:\.\d+)?)"/);
  const hMatch = svgString.match(/\bheight="(\d+(?:\.\d+)?)"/);
  const vbMatch = svgString.match(/viewBox="0 0 (\d+(?:\.\d+)?) (\d+(?:\.\d+)?)"/);
  const w = wMatch ? parseFloat(wMatch[1]) : vbMatch ? parseFloat(vbMatch[1]) : 800;
  const h = hMatch ? parseFloat(hMatch[1]) : vbMatch ? parseFloat(vbMatch[2]) : 600;
  return { w, h };
}

function exportPng(svgString, scale = 2) {
  return new Promise((resolve, reject) => {
    const { w: svgW, h: svgH } = parseSvgDimensions(svgString);

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(svgW * scale);
    canvas.height = Math.round(svgH * scale);
    const ctx = canvas.getContext('2d');

    const img = new Image();
    img.width = svgW;
    img.height = svgH;

    img.onload = () => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Falha ao gerar PNG: canvas retornou blob vazio'));
      }, 'image/png');
    };

    img.onerror = (e) => {
      reject(new Error('Falha ao carregar SVG: ' + (e.message || 'erro desconhecido')));
    };

    // data URL é mais confiável que blob URL no Electron
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgString);
  });
}

function pngBlobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

module.exports = { exportPng, pngBlobToBase64 };
