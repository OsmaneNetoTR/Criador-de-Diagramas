'use strict';

const { ipcRenderer } = require('electron');
const path = require('path');
const fs = require('fs');
const { PreviewManager } = require('./preview/preview-manager');
const { FormManager } = require('./form/form-manager');
const { setupDocsModal } = require('./docs/docs-modal');
const { exportPng, pngBlobToBase64 } = require('../core/export/png-export');
const { exportPdf } = require('../core/export/pdf-export');

let editor = null;
let previewManager = null;
let formManager = null;
let currentFilePath = null;

const TEMPLATES_DIR = path.join(__dirname, '..', 'templates');

const templates = {
  class: 'class-example.json',
  usecase: 'usecase-example.json',
  sequence: 'sequence-example.json',
  activity: 'activity-example.json',
  component: 'component-example.json'
};

function init() {
  const previewContent = document.getElementById('preview-content');
  const errorOverlay = document.getElementById('error-overlay');
  const errorMessage = document.getElementById('error-message');
  const statusBar = document.getElementById('status-bar');
  const titleEl = document.getElementById('diagram-title');
  const zoomLevel = document.getElementById('zoom-level');

  previewManager = new PreviewManager(previewContent, errorOverlay, errorMessage, statusBar, titleEl);

  document.getElementById('error-copy').addEventListener('click', () => {
    const text = errorMessage.textContent;
    if (text) navigator.clipboard.writeText(text);
  });

  setupEditor();
  setupForm();
  setupDivider();
  setupFormDivider();
  setupToolbar(zoomLevel);
  setupMenuHandlers();
  setupTabs();
  setupDocsModal();

  previewManager.update(editor.value, 0);
  formManager.updateFromJson(editor.value);
}

function setupEditor() {
  const container = document.getElementById('editor-container');

  const textarea = document.createElement('textarea');
  textarea.id = 'code-editor';
  textarea.spellcheck = false;
  textarea.value = getDefaultContent();
  container.appendChild(textarea);

  const lineNumbers = document.createElement('div');
  lineNumbers.id = 'line-numbers';
  container.insertBefore(lineNumbers, textarea);

  const style = document.createElement('style');
  style.textContent = `
    #editor-container {
      display: flex;
      position: relative;
      overflow: hidden;
    }
    #line-numbers {
      width: 44px;
      background: #1a1a2e;
      color: #6c7086;
      font-family: 'Cascadia Code', 'Fira Code', 'Consolas', monospace;
      font-size: 14px;
      line-height: 1.6;
      padding: 8px 8px 8px 4px;
      text-align: right;
      overflow: hidden;
      user-select: none;
      flex-shrink: 0;
      border-right: 1px solid #313244;
    }
    #code-editor {
      flex: 1;
      background: #1e1e2e;
      color: #cdd6f4;
      font-family: 'Cascadia Code', 'Fira Code', 'Consolas', monospace;
      font-size: 14px;
      line-height: 1.6;
      padding: 8px 12px;
      border: none;
      outline: none;
      resize: none;
      tab-size: 2;
      white-space: pre;
      overflow: auto;
    }
    #code-editor::selection {
      background: #45475a;
    }
  `;
  document.head.appendChild(style);

  function updateLineNumbers() {
    const lines = textarea.value.split('\n').length;
    let html = '';
    for (let i = 1; i <= lines; i++) {
      html += i + '\n';
    }
    lineNumbers.textContent = html;
  }

  textarea.addEventListener('scroll', () => {
    lineNumbers.scrollTop = textarea.scrollTop;
  });

  let debounceTimer = null;
  let formSyncTimer = null;
  textarea.addEventListener('input', () => {
    updateLineNumbers();
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      previewManager.update(textarea.value);
    }, 300);
    clearTimeout(formSyncTimer);
    formSyncTimer = setTimeout(() => {
      if (formManager) formManager.updateFromJson(textarea.value);
    }, 500);
  });

  textarea.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      textarea.value = textarea.value.substring(0, start) + '  ' + textarea.value.substring(end);
      textarea.selectionStart = textarea.selectionEnd = start + 2;
      updateLineNumbers();
    }
  });

  updateLineNumbers();
  editor = textarea;
}

function setupForm() {
  const formContainer = document.getElementById('form-container');
  const formTypeSelect = document.getElementById('form-type-select');

  formManager = new FormManager(formContainer, formTypeSelect, (jsonStr) => {
    if (!editor) return;
    editor.value = jsonStr;
    const lineNumbers = document.getElementById('line-numbers');
    const lines = jsonStr.split('\n').length;
    let html = '';
    for (let i = 1; i <= lines; i++) {
      html += i + '\n';
    }
    lineNumbers.textContent = html;
    previewManager.renderDeferred(jsonStr);
  });

  let initialType = 'class';
  try {
    const data = JSON.parse(editor.value);
    if (data && data.type) initialType = data.type;
  } catch {}
  formManager.init(initialType);
}

function setupFormDivider() {
  const divider = document.getElementById('divider-form');
  const formPanel = document.getElementById('form-panel');
  const container = document.getElementById('main-container');
  let isDragging = false;

  divider.addEventListener('mousedown', (e) => {
    isDragging = true;
    divider.classList.add('dragging');
    document.body.style.cursor = 'col-resize';
    e.preventDefault();
  });

  document.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    const containerRect = container.getBoundingClientRect();
    const newWidth = e.clientX - containerRect.left;
    const minW = 200;
    const maxW = containerRect.width - 500;
    formPanel.style.width = Math.max(minW, Math.min(maxW, newWidth)) + 'px';
  });

  document.addEventListener('mouseup', () => {
    if (isDragging) {
      isDragging = false;
      divider.classList.remove('dragging');
      document.body.style.cursor = '';
    }
  });
}

function getDefaultContent() {
  return JSON.stringify({
    type: "class",
    title: "Meu Primeiro Diagrama",
    classes: [
      {
        name: "Animal",
        isAbstract: true,
        attributes: [
          { visibility: "#", name: "nome", type: "String" },
          { visibility: "-", name: "idade", type: "int" }
        ],
        methods: [
          { visibility: "+", name: "emitirSom", params: [], return: "void", isAbstract: true },
          { visibility: "+", name: "getNome", params: [], return: "String" }
        ]
      },
      {
        name: "Cachorro",
        attributes: [
          { visibility: "-", name: "raca", type: "String" }
        ],
        methods: [
          { visibility: "+", name: "emitirSom", params: [], return: "void" },
          { visibility: "+", name: "buscar", params: [{ name: "objeto", type: "String" }], return: "boolean" }
        ]
      },
      {
        name: "Gato",
        attributes: [
          { visibility: "-", name: "pelagem", type: "String" }
        ],
        methods: [
          { visibility: "+", name: "emitirSom", params: [], return: "void" },
          { visibility: "+", name: "arranhar", params: [], return: "void" }
        ]
      }
    ],
    relationships: [
      { type: "inheritance", from: "Cachorro", to: "Animal" },
      { type: "inheritance", from: "Gato", to: "Animal" }
    ]
  }, null, 2);
}

function setupDivider() {
  const divider = document.getElementById('divider');
  const editorPanel = document.getElementById('editor-panel');
  const container = document.getElementById('main-container');
  let isDragging = false;

  divider.addEventListener('mousedown', (e) => {
    isDragging = true;
    divider.classList.add('dragging');
    document.body.style.cursor = 'col-resize';
    e.preventDefault();
  });

  document.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    const containerRect = container.getBoundingClientRect();
    const newWidth = e.clientX - containerRect.left;
    const minW = 300;
    const maxW = containerRect.width - 300;
    editorPanel.style.width = Math.max(minW, Math.min(maxW, newWidth)) + 'px';
  });

  document.addEventListener('mouseup', () => {
    if (isDragging) {
      isDragging = false;
      divider.classList.remove('dragging');
      document.body.style.cursor = '';
    }
  });
}

function setupToolbar(zoomLevelEl) {
  document.getElementById('btn-new').addEventListener('click', newDiagram);
  document.getElementById('btn-open').addEventListener('click', () => ipcRenderer.send('menu-open-trigger'));
  document.getElementById('btn-save').addEventListener('click', saveFile);

  document.getElementById('btn-export-png').addEventListener('click', () => doExport('png'));
  document.getElementById('btn-export-svg').addEventListener('click', () => doExport('svg'));
  document.getElementById('btn-export-pdf').addEventListener('click', () => doExport('pdf'));

  document.getElementById('btn-zoom-in').addEventListener('click', () => {
    zoomLevelEl.textContent = previewManager.zoomIn() + '%';
  });
  document.getElementById('btn-zoom-out').addEventListener('click', () => {
    zoomLevelEl.textContent = previewManager.zoomOut() + '%';
  });
  document.getElementById('btn-zoom-fit').addEventListener('click', () => {
    zoomLevelEl.textContent = previewManager.zoomFit() + '%';
  });

  document.getElementById('template-select').addEventListener('change', (e) => {
    if (e.target.value) {
      loadTemplate(e.target.value);
      e.target.value = '';
    }
  });
}

function setupTabs() {
  const tabs = document.querySelectorAll('.editor-tabs .tab');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
    });
  });
}

function setupMenuHandlers() {
  ipcRenderer.on('menu-new', () => newDiagram());

  ipcRenderer.on('menu-open', (event, { content, filePath }) => {
    if (!editor) return;
    editor.value = content;
    editor.dispatchEvent(new Event('input'));
    currentFilePath = filePath;
    if (formManager) formManager.updateFromJson(content);
    previewManager.setStatus('ok', `Aberto: ${path.basename(filePath)}`);
  });

  ipcRenderer.on('menu-save', () => saveFile());
  ipcRenderer.on('menu-save-as', () => saveFileAs());
  ipcRenderer.on('menu-export', (event, format) => doExport(format));
  ipcRenderer.on('menu-template', (event, type) => loadTemplate(type));
}

function newDiagram() {
  if (!editor) return;
  editor.value = getDefaultContent();
  editor.dispatchEvent(new Event('input'));
  currentFilePath = null;
  if (formManager) formManager.updateFromJson(editor.value);
  previewManager.setStatus('ok', 'Novo diagrama');
}

async function saveFile() {
  if (!editor) return;
  const content = editor.value;
  const result = await ipcRenderer.invoke('save-file', { content, filePath: currentFilePath });
  if (result) {
    currentFilePath = result;
    previewManager.setStatus('ok', `Salvo: ${path.basename(result)}`);
  }
}

async function saveFileAs() {
  if (!editor) return;
  const content = editor.value;
  const result = await ipcRenderer.invoke('save-file-as', { content });
  if (result) {
    currentFilePath = result;
    previewManager.setStatus('ok', `Salvo: ${path.basename(result)}`);
  }
}

async function doExport(format) {
  const svgStr = previewManager.getSvgString();
  if (!svgStr) {
    previewManager.setStatus('error', 'Nada para exportar');
    return;
  }

  try {
    let data;
    if (format === 'svg') {
      data = svgStr;
    } else if (format === 'png') {
      const blob = await exportPng(svgStr);
      data = await pngBlobToBase64(blob);
    } else if (format === 'pdf') {
      data = await exportPdf(svgStr);
    }

    const result = await ipcRenderer.invoke('export-file', { data, format });
    if (result) {
      previewManager.setStatus('ok', `Exportado: ${path.basename(result)}`);
    }
  } catch (e) {
    previewManager.setStatus('error', `Erro ao exportar: ${e.message}`);
  }
}

function loadTemplate(type) {
  if (!editor) {
    previewManager.setStatus('error', 'Editor ainda carregando, aguarde...');
    return;
  }
  const templateFile = templates[type];
  if (!templateFile) return;

  const filePath = path.join(TEMPLATES_DIR, templateFile);
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    editor.value = content;
    editor.dispatchEvent(new Event('input'));
    currentFilePath = null;
    if (formManager) formManager.updateFromJson(content);
    previewManager.setStatus('ok', `Template carregado: ${type}`);
  } catch (e) {
    previewManager.setStatus('error', `Erro ao carregar template: ${e.message}`);
  }
}

document.addEventListener('DOMContentLoaded', init);
