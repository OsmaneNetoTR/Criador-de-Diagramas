// renderer.js - Renderizacao SVG de diagramas de sequencia UML
'use strict';

const { computeLayout, ACTIVATION_WIDTH, LIFELINE_BOX_WIDTH } = require('./layout');
const { getLifelineIndexMap } = require('./model');

// --- Cores e estilos ---

const COLORS = {
  background: '#ffffff',
  lifelineBox: '#ffffcc',
  lifelineBoxStroke: '#333333',
  lifelineLine: '#666666',
  activation: '#ffffff',
  activationStroke: '#333333',
  messageSync: '#333333',
  messageAsync: '#333333',
  messageReturn: '#888888',
  messageCreate: '#2266aa',
  messageDestroy: '#cc3333',
  labelText: '#333333',
  fragmentBox: '#e8e8ff',
  fragmentStroke: '#7777bb',
  fragmentLabel: '#333399',
  fragmentElse: '#7777bb',
  titleText: '#222222',
  actorStroke: '#333333',
  actorFill: 'none',
  destroyX: '#cc3333'
};

const FONT_FAMILY = "'Segoe UI', 'Helvetica Neue', Arial, sans-serif";
const FONT_SIZE = 12;
const TITLE_FONT_SIZE = 16;

/**
 * Escapa caracteres especiais para uso seguro em SVG/XML.
 *
 * @param {string} text - Texto a escapar
 * @returns {string} Texto escapado
 */
function escapeXml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Gera as definicoes de marcadores SVG (setas).
 *
 * @returns {string} Bloco <defs> SVG
 */
function renderMarkerDefs() {
  return `
  <defs>
    <!-- Seta preenchida (sync) -->
    <marker id="arrow-sync" viewBox="0 0 10 10" refX="10" refY="5"
            markerWidth="8" markerHeight="8" orient="auto-start-reverse">
      <path d="M 0 0 L 10 5 L 0 10 Z" fill="${COLORS.messageSync}" />
    </marker>

    <!-- Seta aberta (async) -->
    <marker id="arrow-async" viewBox="0 0 10 10" refX="10" refY="5"
            markerWidth="8" markerHeight="8" orient="auto-start-reverse">
      <path d="M 0 0 L 10 5 L 0 10" fill="none" stroke="${COLORS.messageAsync}" stroke-width="1.5" />
    </marker>

    <!-- Seta aberta (return) -->
    <marker id="arrow-return" viewBox="0 0 10 10" refX="10" refY="5"
            markerWidth="8" markerHeight="8" orient="auto-start-reverse">
      <path d="M 0 0 L 10 5 L 0 10" fill="none" stroke="${COLORS.messageReturn}" stroke-width="1.5" />
    </marker>

    <!-- Seta preenchida (create) -->
    <marker id="arrow-create" viewBox="0 0 10 10" refX="10" refY="5"
            markerWidth="8" markerHeight="8" orient="auto-start-reverse">
      <path d="M 0 0 L 10 5 L 0 10 Z" fill="${COLORS.messageCreate}" />
    </marker>

    <!-- Seta preenchida (destroy) -->
    <marker id="arrow-destroy" viewBox="0 0 10 10" refX="10" refY="5"
            markerWidth="8" markerHeight="8" orient="auto-start-reverse">
      <path d="M 0 0 L 10 5 L 0 10 Z" fill="${COLORS.messageDestroy}" />
    </marker>
  </defs>`;
}

/**
 * Renderiza o titulo do diagrama.
 *
 * @param {object} layout - Layout calculado
 * @returns {string} Elemento SVG do titulo
 */
function renderTitle(layout) {
  if (!layout.title) return '';

  return `
  <text x="${layout.viewBox.width / 2}" y="30"
        text-anchor="middle" font-family="${FONT_FAMILY}"
        font-size="${TITLE_FONT_SIZE}" font-weight="bold"
        fill="${COLORS.titleText}">
    ${escapeXml(layout.title)}
  </text>`;
}

/**
 * Renderiza um stickman (ator UML).
 *
 * @param {number} cx - Centro X
 * @param {number} cy - Centro Y da caixa (o stickman ocupa a area da caixa)
 * @param {string} name - Nome do ator
 * @param {number} boxHeight - Altura da area disponivel
 * @returns {string} Elementos SVG do stickman
 */
function renderStickman(cx, cy, name, boxHeight) {
  const headR = 8;
  const headCY = cy + 4;
  const bodyTop = headCY + headR;
  const bodyBottom = bodyTop + 14;
  const armY = bodyTop + 5;
  const legBottom = bodyBottom + 10;

  return `
    <!-- Ator: ${escapeXml(name)} -->
    <circle cx="${cx}" cy="${headCY}" r="${headR}"
            fill="${COLORS.actorFill}" stroke="${COLORS.actorStroke}" stroke-width="1.5" />
    <line x1="${cx}" y1="${bodyTop}" x2="${cx}" y2="${bodyBottom}"
          stroke="${COLORS.actorStroke}" stroke-width="1.5" />
    <line x1="${cx - 12}" y1="${armY}" x2="${cx + 12}" y2="${armY}"
          stroke="${COLORS.actorStroke}" stroke-width="1.5" />
    <line x1="${cx}" y1="${bodyBottom}" x2="${cx - 10}" y2="${legBottom}"
          stroke="${COLORS.actorStroke}" stroke-width="1.5" />
    <line x1="${cx}" y1="${bodyBottom}" x2="${cx + 10}" y2="${legBottom}"
          stroke="${COLORS.actorStroke}" stroke-width="1.5" />
    <text x="${cx}" y="${cy + boxHeight - 2}"
          text-anchor="middle" font-family="${FONT_FAMILY}"
          font-size="${FONT_SIZE}" fill="${COLORS.labelText}">
      ${escapeXml(name)}
    </text>`;
}

/**
 * Renderiza o header de uma lifeline (caixa ou stickman).
 *
 * @param {object} header - Dados do header
 * @returns {string} Elementos SVG
 */
function renderLifelineHeader(header) {
  if (header.kind === 'actor') {
    return renderStickman(header.centerX, header.y, header.name, header.height);
  }

  return `
    <rect x="${header.x}" y="${header.y}" width="${header.width}" height="${header.height}"
          rx="3" ry="3" fill="${COLORS.lifelineBox}" stroke="${COLORS.lifelineBoxStroke}"
          stroke-width="1.5" />
    <text x="${header.centerX}" y="${header.y + header.height / 2 + 4}"
          text-anchor="middle" font-family="${FONT_FAMILY}"
          font-size="${FONT_SIZE}" fill="${COLORS.labelText}">
      ${escapeXml(header.name)}
    </text>`;
}

/**
 * Renderiza os headers de todas as lifelines.
 *
 * @param {object} layout - Layout calculado
 * @returns {string} Elementos SVG
 */
function renderLifelineHeaders(layout) {
  return layout.lifelineHeaders
    .map(renderLifelineHeader)
    .join('\n');
}

/**
 * Renderiza os footer boxes (duplicados no final, padrao UML).
 *
 * @param {object} layout - Layout calculado
 * @returns {string} Elementos SVG
 */
function renderLifelineFooters(layout) {
  return layout.lifelineFooters
    .map((footer) => {
      if (footer.kind === 'actor') {
        return renderStickman(footer.centerX, footer.y, footer.name, footer.height);
      }

      return `
    <rect x="${footer.x}" y="${footer.y}" width="${footer.width}" height="${footer.height}"
          rx="3" ry="3" fill="${COLORS.lifelineBox}" stroke="${COLORS.lifelineBoxStroke}"
          stroke-width="1.5" />
    <text x="${footer.centerX}" y="${footer.y + footer.height / 2 + 4}"
          text-anchor="middle" font-family="${FONT_FAMILY}"
          font-size="${FONT_SIZE}" fill="${COLORS.labelText}">
      ${escapeXml(footer.name)}
    </text>`;
    })
    .join('\n');
}

/**
 * Renderiza as linhas tracejadas verticais das lifelines.
 *
 * @param {object} layout - Layout calculado
 * @returns {string} Elementos SVG
 */
function renderLifelineLines(layout) {
  return layout.lifelineLines
    .map((line) => `
    <line x1="${line.x}" y1="${line.y1}" x2="${line.x}" y2="${line.y2}"
          stroke="${COLORS.lifelineLine}" stroke-width="1"
          stroke-dasharray="6,4" />`)
    .join('\n');
}

/**
 * Renderiza as barras de ativacao.
 *
 * @param {object} layout - Layout calculado
 * @param {object} model - Modelo parseado (para obter indices de lifeline)
 * @returns {string} Elementos SVG
 */
function renderActivations(layout, model) {
  const indexMap = getLifelineIndexMap(model);

  return layout.activations
    .map((act) => {
      const llIdx = indexMap.get(act.lifelineId);
      if (llIdx == null) return '';

      const header = layout.lifelineHeaders[llIdx];
      if (!header) return '';

      const x = header.centerX - ACTIVATION_WIDTH / 2 + act.depth * 3;
      const height = act.endY - act.startY;

      return `
    <rect x="${x}" y="${act.startY}" width="${ACTIVATION_WIDTH}" height="${Math.max(height, 10)}"
          fill="${COLORS.activation}" stroke="${COLORS.activationStroke}"
          stroke-width="1" />`;
    })
    .join('\n');
}

/**
 * Retorna o ID do marcador SVG de acordo com o tipo de mensagem.
 *
 * @param {string} type - Tipo da mensagem
 * @returns {string} ID do marcador
 */
function getMarkerRef(type) {
  switch (type) {
    case 'sync': return 'url(#arrow-sync)';
    case 'async': return 'url(#arrow-async)';
    case 'return': return 'url(#arrow-return)';
    case 'create': return 'url(#arrow-create)';
    case 'destroy': return 'url(#arrow-destroy)';
    default: return 'url(#arrow-sync)';
  }
}

/**
 * Retorna a cor da linha de acordo com o tipo de mensagem.
 *
 * @param {string} type - Tipo da mensagem
 * @returns {string} Cor CSS
 */
function getMessageColor(type) {
  switch (type) {
    case 'return': return COLORS.messageReturn;
    case 'create': return COLORS.messageCreate;
    case 'destroy': return COLORS.messageDestroy;
    default: return COLORS.messageSync;
  }
}

/**
 * Renderiza uma self-message (loop na mesma lifeline).
 *
 * @param {object} msg - Mensagem com posicoes calculadas
 * @returns {string} Elementos SVG
 */
function renderSelfMessage(msg) {
  const color = getMessageColor(msg.type);
  const marker = getMarkerRef(msg.type);
  const dashArray = msg.type === 'return' ? ' stroke-dasharray="6,3"' : '';

  return `
    <!-- Self-message: ${escapeXml(msg.label)} -->
    <path d="M ${msg.x1} ${msg.y1} L ${msg.loopRight} ${msg.y1} L ${msg.loopRight} ${msg.y2} L ${msg.x1} ${msg.y2}"
          fill="none" stroke="${color}" stroke-width="1.5"${dashArray}
          marker-end="${marker}" />
    <text x="${msg.labelX}" y="${msg.labelY}"
          text-anchor="middle" font-family="${FONT_FAMILY}"
          font-size="${FONT_SIZE}" fill="${COLORS.labelText}">
      ${escapeXml(msg.label)}
    </text>`;
}

/**
 * Renderiza uma mensagem normal (entre lifelines diferentes).
 *
 * @param {object} msg - Mensagem com posicoes calculadas
 * @returns {string} Elementos SVG
 */
function renderNormalMessage(msg) {
  const color = getMessageColor(msg.type);
  const marker = getMarkerRef(msg.type);
  const dashArray = msg.type === 'return' ? ' stroke-dasharray="6,3"' : '';

  let extra = '';

  // X de destruicao no destino
  if (msg.type === 'destroy') {
    const xSize = 10;
    extra = `
    <line x1="${msg.x2 - xSize}" y1="${msg.y2 - xSize}" x2="${msg.x2 + xSize}" y2="${msg.y2 + xSize}"
          stroke="${COLORS.destroyX}" stroke-width="2.5" />
    <line x1="${msg.x2 - xSize}" y1="${msg.y2 + xSize}" x2="${msg.x2 + xSize}" y2="${msg.y2 - xSize}"
          stroke="${COLORS.destroyX}" stroke-width="2.5" />`;
  }

  return `
    <!-- Mensagem: ${escapeXml(msg.label)} -->
    <line x1="${msg.x1}" y1="${msg.y1}" x2="${msg.x2}" y2="${msg.y2}"
          stroke="${color}" stroke-width="1.5"${dashArray}
          marker-end="${marker}" />
    <text x="${msg.labelX}" y="${msg.labelY}"
          text-anchor="middle" font-family="${FONT_FAMILY}"
          font-size="${FONT_SIZE}" fill="${COLORS.labelText}">
      ${escapeXml(msg.label)}
    </text>${extra}`;
}

/**
 * Renderiza todas as mensagens.
 *
 * @param {object} layout - Layout calculado
 * @returns {string} Elementos SVG
 */
function renderMessages(layout) {
  return layout.messages
    .map((msg) => {
      if (msg.isSelf) {
        return renderSelfMessage(msg);
      }
      return renderNormalMessage(msg);
    })
    .join('\n');
}

/**
 * Renderiza os fragmentos de interacao (alt, opt, loop, etc.).
 *
 * @param {object} layout - Layout calculado
 * @returns {string} Elementos SVG
 */
function renderFragments(layout) {
  return layout.fragments
    .map((frag) => {
      let elseLine = '';

      // Linha tracejada "else" para fragmentos alt
      if (frag.type === 'alt' && frag.elseY != null) {
        elseLine = `
    <line x1="${frag.x}" y1="${frag.elseY}" x2="${frag.x + frag.width}" y2="${frag.elseY}"
          stroke="${COLORS.fragmentElse}" stroke-width="1" stroke-dasharray="6,4" />
    <text x="${frag.x + 10}" y="${frag.elseY + 14}"
          font-family="${FONT_FAMILY}" font-size="${FONT_SIZE - 1}"
          font-style="italic" fill="${COLORS.fragmentLabel}">
      [${escapeXml(frag.elseLabel || 'else')}]
    </text>`;
      }

      return `
    <!-- Fragmento: ${escapeXml(frag.type)} -->
    <rect x="${frag.x}" y="${frag.y}" width="${frag.width}" height="${frag.height}"
          fill="none" stroke="${COLORS.fragmentStroke}" stroke-width="1.5"
          stroke-dasharray="none" rx="2" ry="2" />

    <!-- Etiqueta do fragmento -->
    <polygon points="${frag.tagX},${frag.tagY} ${frag.tagX + frag.tagWidth},${frag.tagY} ${frag.tagX + frag.tagWidth - 8},${frag.tagY + frag.tagHeight} ${frag.tagX},${frag.tagY + frag.tagHeight}"
             fill="${COLORS.fragmentBox}" stroke="${COLORS.fragmentStroke}" stroke-width="1" />
    <text x="${frag.tagX + 6}" y="${frag.tagY + frag.tagHeight - 5}"
          font-family="${FONT_FAMILY}" font-size="${FONT_SIZE - 1}"
          font-weight="bold" fill="${COLORS.fragmentLabel}">
      ${escapeXml(frag.type)}
    </text>

    <!-- Condicao do fragmento -->
    <text x="${frag.tagX + frag.tagWidth + 6}" y="${frag.tagY + frag.tagHeight - 5}"
          font-family="${FONT_FAMILY}" font-size="${FONT_SIZE - 1}"
          font-style="italic" fill="${COLORS.fragmentLabel}">
      [${escapeXml(frag.label || '')}]
    </text>${elseLine}`;
    })
    .join('\n');
}

/**
 * Renderiza o diagrama de sequencia completo como string SVG.
 *
 * @param {object} model - Modelo parseado (saida de parseSequenceDiagram)
 * @returns {string} SVG completo como string
 */
function renderSvg(model) {
  const layout = computeLayout(model);
  const { width, height } = layout.viewBox;

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg"
     viewBox="0 0 ${width} ${height}"
     width="${width}" height="${height}"
     font-family="${FONT_FAMILY}">

  <!-- Fundo -->
  <rect width="100%" height="100%" fill="${COLORS.background}" />

  ${renderMarkerDefs()}

  ${renderTitle(layout)}

  <!-- Fragmentos (fundo, antes das lifelines) -->
  ${renderFragments(layout)}

  <!-- Linhas tracejadas das lifelines -->
  ${renderLifelineLines(layout)}

  <!-- Barras de ativacao -->
  ${renderActivations(layout, model)}

  <!-- Headers das lifelines -->
  ${renderLifelineHeaders(layout)}

  <!-- Footers das lifelines (padrao UML) -->
  ${renderLifelineFooters(layout)}

  <!-- Mensagens -->
  ${renderMessages(layout)}

</svg>`;

  return svg;
}

/**
 * Renderiza o diagrama retornando apenas o layout (sem SVG),
 * util para testes ou renderizacao customizada.
 *
 * @param {object} model - Modelo parseado
 * @returns {object} Layout calculado
 */
function renderLayout(model) {
  return computeLayout(model);
}

module.exports = {
  renderSvg,
  renderLayout,
  escapeXml,
  COLORS,
  FONT_FAMILY,
  FONT_SIZE,
  TITLE_FONT_SIZE
};
