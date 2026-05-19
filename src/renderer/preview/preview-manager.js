'use strict';

const { processDiagram } = require('../../core/parser');

class PreviewManager {
  constructor(previewContent, errorOverlay, errorMessage, statusBar, titleEl) {
    this.previewContent = previewContent;
    this.errorOverlay = errorOverlay;
    this.errorMessage = errorMessage;
    this.statusBar = statusBar;
    this.titleEl = titleEl;
    this.debounceTimer = null;
    this.formDebounceTimer = null;
    this.lastSvg = null;
    this.zoomLevel = 1;
  }

  update(text, delay = 300) {
    clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(() => this.render(text), delay);
  }

  // Chamado pelo formulário: mantém o último SVG válido visível enquanto o
  // usuário termina de digitar, só dispara validação após 600ms de silêncio.
  renderDeferred(text, delay = 600) {
    clearTimeout(this.formDebounceTimer);
    if (!text || !text.trim()) {
      this.showPlaceholder();
      return;
    }
    this._setEditingState(true);
    this.formDebounceTimer = setTimeout(() => {
      this._setEditingState(false);
      this.render(text);
    }, delay);
  }

  _setEditingState(editing) {
    if (editing) {
      if (this.lastSvg) this.previewContent.style.opacity = '0.45';
      this.setStatus('pending', 'Aguardando...');
    } else {
      this.previewContent.style.opacity = '';
    }
  }

  render(text) {
    clearTimeout(this.formDebounceTimer);
    this.previewContent.style.opacity = '';

    if (!text || !text.trim()) {
      this.showPlaceholder();
      return;
    }

    const result = processDiagram(text);

    if (result.success) {
      this.lastSvg = result.svg;
      this.previewContent.innerHTML = result.svg;
      this.applyZoom();
      this.titleEl.textContent = result.title || 'Preview';
      this.hideError();
      this.setStatus('ok', 'Diagrama renderizado');

      if (result.warnings && result.warnings.length > 0) {
        this.setStatus('warning', `Avisos: ${result.warnings.length}`);
      }
    } else {
      this.showError(result.error);
      this.setStatus('error', `Erro: ${result.stage}`);
    }
  }

  showPlaceholder() {
    this.previewContent.innerHTML = `
      <svg width="400" height="200" viewBox="0 0 400 200" xmlns="http://www.w3.org/2000/svg">
        <rect width="400" height="200" fill="#f8f9fa" rx="8"/>
        <text x="200" y="80" text-anchor="middle" font-family="Segoe UI, sans-serif" font-size="16" fill="#6c7086">
          Digite um JSON ou YAML no editor
        </text>
        <text x="200" y="110" text-anchor="middle" font-family="Segoe UI, sans-serif" font-size="13" fill="#a6adc8">
          ou selecione um template no menu acima
        </text>
      </svg>
    `;
    this.hideError();
    this.setStatus('ok', 'Pronto');
    this.titleEl.textContent = 'Preview';
  }

  showError(message) {
    this.errorOverlay.classList.remove('hidden');
    this.errorMessage.textContent = message;
  }

  hideError() {
    this.errorOverlay.classList.add('hidden');
    this.errorMessage.textContent = '';
  }

  setStatus(type, text) {
    this.statusBar.textContent = text;
    this.statusBar.className = `status-${type}`;
  }

  setZoom(level) {
    this.zoomLevel = Math.max(0.25, Math.min(3, level));
    this.applyZoom();
    return Math.round(this.zoomLevel * 100);
  }

  zoomIn() { return this.setZoom(this.zoomLevel + 0.1); }
  zoomOut() { return this.setZoom(this.zoomLevel - 0.1); }

  zoomFit() {
    const container = this.previewContent.parentElement;
    const svg = this.previewContent.querySelector('svg');
    if (!svg || !container) return this.setZoom(1);
    const containerRect = container.getBoundingClientRect();
    const svgWidth = svg.viewBox.baseVal.width || svg.width.baseVal.value || 800;
    const svgHeight = svg.viewBox.baseVal.height || svg.height.baseVal.value || 600;
    const scaleX = (containerRect.width - 48) / svgWidth;
    const scaleY = (containerRect.height - 48) / svgHeight;
    return this.setZoom(Math.min(scaleX, scaleY, 2));
  }

  applyZoom() {
    this.previewContent.style.transform = `scale(${this.zoomLevel})`;
  }

  getSvgString() {
    // Usa o SVG original gerado pelo renderer — evita artefatos do XMLSerializer
    // (namespaces redundantes em elementos filhos que quebram exportação)
    if (this.lastSvg) return this.lastSvg;

    // Fallback: serializa do DOM se lastSvg não estiver disponível
    const svgEl = this.previewContent.querySelector('svg');
    if (!svgEl) return null;
    const serializer = new XMLSerializer();
    let str = serializer.serializeToString(svgEl);
    if (!str.includes('xmlns=')) {
      str = str.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    }
    return str;
  }
}

module.exports = { PreviewManager };
