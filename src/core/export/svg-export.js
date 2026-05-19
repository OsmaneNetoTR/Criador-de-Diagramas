'use strict';

function exportSvg(svgString) {
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  return blob;
}

function svgToDataUrl(svgString) {
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgString);
}

function getSvgString(previewContent) {
  const svgEl = previewContent.querySelector('svg');
  if (!svgEl) return null;

  const serializer = new XMLSerializer();
  let svgStr = serializer.serializeToString(svgEl);

  if (!svgStr.includes('xmlns=')) {
    svgStr = svgStr.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  }

  return svgStr;
}

module.exports = { exportSvg, svgToDataUrl, getSvgString };
