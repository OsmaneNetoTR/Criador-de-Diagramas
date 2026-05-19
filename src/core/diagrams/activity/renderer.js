// renderer.js - Renderizacao SVG de diagramas de atividade UML
'use strict';

const { computeLayout } = require('./layout');

// --- Cores e estilos ---

const COLORS = {
  background: '#ffffff',
  initialFill: '#222222',
  finalOuter: '#222222',
  finalInner: '#222222',
  actionFill: '#e8f4fd',
  actionStroke: '#336699',
  actionText: '#1a3a5c',
  diamondFill: '#fff8e1',
  diamondStroke: '#b8860b',
  diamondText: '#5c4300',
  barFill: '#222222',
  edgeLine: '#444444',
  edgeArrow: '#444444',
  edgeLabel: '#555555',
  swimlaneBorder: '#999999',
  swimlaneHeader: '#f0f0f0',
  swimlaneHeaderText: '#333333',
  titleText: '#222222'
};

const FONT_FAMILY = "'Segoe UI', 'Helvetica Neue', Arial, sans-serif";
const FONT_SIZE = 12;
const TITLE_FONT_SIZE = 16;
const SWIMLANE_FONT_SIZE = 13;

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
 * Gera as definicoes de marcadores SVG (setas para arestas).
 *
 * @returns {string} Bloco <defs> SVG
 */
function renderMarkerDefs() {
  return `
  <defs>
    <!-- Seta preenchida para arestas -->
    <marker id="activity-arrow" viewBox="0 0 10 10" refX="9" refY="5"
            markerWidth="8" markerHeight="8" orient="auto-start-reverse">
      <path d="M 0 1 L 9 5 L 0 9 Z" fill="${COLORS.edgeArrow}" />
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
  <text x="${layout.viewBox.width / 2}" y="28"
        text-anchor="middle" font-family="${FONT_FAMILY}"
        font-size="${TITLE_FONT_SIZE}" font-weight="bold"
        fill="${COLORS.titleText}">
    ${escapeXml(layout.title)}
  </text>`;
}

/**
 * Renderiza um no inicial (circulo preenchido preto).
 *
 * @param {object} node - Dados do no com posicao
 * @returns {string} Elementos SVG
 */
function renderInitialNode(node) {
  return `
    <!-- No inicial -->
    <circle cx="${node.cx}" cy="${node.cy}" r="${node.width / 2}"
            fill="${COLORS.initialFill}" stroke="none" />`;
}

/**
 * Renderiza um no final (bullseye: circulo externo com borda grossa + circulo interno preenchido).
 *
 * @param {object} node - Dados do no com posicao
 * @returns {string} Elementos SVG
 */
function renderFinalNode(node) {
  const outerR = node.width / 2;
  const innerR = outerR * 0.5;

  return `
    <!-- No final (bullseye) -->
    <circle cx="${node.cx}" cy="${node.cy}" r="${outerR}"
            fill="none" stroke="${COLORS.finalOuter}" stroke-width="3" />
    <circle cx="${node.cx}" cy="${node.cy}" r="${innerR}"
            fill="${COLORS.finalInner}" stroke="none" />`;
}

/**
 * Renderiza um no de acao (retangulo arredondado com label centralizado).
 *
 * @param {object} node - Dados do no com posicao
 * @returns {string} Elementos SVG
 */
function renderActionNode(node) {
  return `
    <!-- Acao: ${escapeXml(node.label)} -->
    <rect x="${node.x}" y="${node.y}" width="${node.width}" height="${node.height}"
          rx="10" ry="10" fill="${COLORS.actionFill}" stroke="${COLORS.actionStroke}"
          stroke-width="1.5" />
    <text x="${node.cx}" y="${node.cy + 4}"
          text-anchor="middle" font-family="${FONT_FAMILY}"
          font-size="${FONT_SIZE}" fill="${COLORS.actionText}">
      ${escapeXml(node.label)}
    </text>`;
}

/**
 * Renderiza um no de decisao ou merge (losango rotacionado com label).
 *
 * @param {object} node - Dados do no com posicao
 * @returns {string} Elementos SVG
 */
function renderDiamondNode(node) {
  const cx = node.cx;
  const cy = node.cy;
  const half = node.width / 2;

  // Pontos do losango: topo, direita, baixo, esquerda
  const points = [
    `${cx},${cy - half}`,
    `${cx + half},${cy}`,
    `${cx},${cy + half}`,
    `${cx - half},${cy}`
  ].join(' ');

  const labelText = node.label ? `
    <text x="${cx}" y="${cy + 4}"
          text-anchor="middle" font-family="${FONT_FAMILY}"
          font-size="${FONT_SIZE - 1}" fill="${COLORS.diamondText}">
      ${escapeXml(node.label)}
    </text>` : '';

  const typeComment = node.type === 'decision' ? 'Decisao' : 'Merge';

  return `
    <!-- ${typeComment}: ${escapeXml(node.label || node.id)} -->
    <polygon points="${points}"
             fill="${COLORS.diamondFill}" stroke="${COLORS.diamondStroke}"
             stroke-width="1.5" />
    ${labelText}`;
}

/**
 * Renderiza um no de fork ou join (barra horizontal grossa preta).
 *
 * @param {object} node - Dados do no com posicao
 * @returns {string} Elementos SVG
 */
function renderBarNode(node) {
  const typeComment = node.type === 'fork' ? 'Fork' : 'Join';

  return `
    <!-- ${typeComment} -->
    <rect x="${node.x}" y="${node.y}" width="${node.width}" height="${node.height}"
          rx="3" ry="3" fill="${COLORS.barFill}" stroke="none" />`;
}

/**
 * Renderiza um no de acordo com seu tipo.
 *
 * @param {object} node - Dados do no com posicao
 * @returns {string} Elementos SVG
 */
function renderNode(node) {
  switch (node.type) {
    case 'initial':
      return renderInitialNode(node);
    case 'final':
      return renderFinalNode(node);
    case 'action':
      return renderActionNode(node);
    case 'decision':
    case 'merge':
      return renderDiamondNode(node);
    case 'fork':
    case 'join':
      return renderBarNode(node);
    default:
      return renderActionNode(node);
  }
}

/**
 * Renderiza todos os nos do diagrama.
 *
 * @param {object} layout - Layout calculado
 * @returns {string} Elementos SVG
 */
function renderNodes(layout) {
  return layout.nodes.map(renderNode).join('\n');
}

/**
 * Converte um array de pontos em um path SVG com segmentos de linha.
 *
 * @param {{ x: number, y: number }[]} points - Pontos do caminho
 * @returns {string} Atributo d do path SVG
 */
function pointsToPathD(points) {
  if (points.length === 0) return '';

  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    d += ` L ${points[i].x} ${points[i].y}`;
  }
  return d;
}

/**
 * Renderiza uma aresta com caminho ortogonal e seta.
 *
 * @param {object} edge - Aresta com caminho calculado
 * @returns {string} Elementos SVG
 */
function renderEdge(edge) {
  const pathD = pointsToPathD(edge.points);

  const labelSvg = edge.label ? `
    <text x="${edge.labelPos.x}" y="${edge.labelPos.y}"
          text-anchor="start" font-family="${FONT_FAMILY}"
          font-size="${FONT_SIZE - 1}" fill="${COLORS.edgeLabel}">
      ${escapeXml(edge.label)}
    </text>` : '';

  return `
    <!-- Aresta: ${escapeXml(edge.from)} -> ${escapeXml(edge.to)} -->
    <path d="${pathD}"
          fill="none" stroke="${COLORS.edgeLine}" stroke-width="1.5"
          marker-end="url(#activity-arrow)" />
    ${labelSvg}`;
}

/**
 * Renderiza todas as arestas do diagrama.
 *
 * @param {object} layout - Layout calculado
 * @returns {string} Elementos SVG
 */
function renderEdges(layout) {
  return layout.edges.map(renderEdge).join('\n');
}

/**
 * Renderiza as bordas e headers das swimlanes.
 *
 * @param {object} layout - Layout calculado
 * @returns {string} Elementos SVG
 */
function renderSwimlanes(layout) {
  if (!layout.swimlanes || layout.swimlanes.length === 0) return '';

  return layout.swimlanes.map((lane, i) => {
    // Header da swimlane
    const headerSvg = `
    <rect x="${lane.x}" y="${lane.y}" width="${lane.width}" height="30"
          fill="${COLORS.swimlaneHeader}" stroke="${COLORS.swimlaneBorder}"
          stroke-width="1" />
    <text x="${lane.x + lane.width / 2}" y="${lane.y + 20}"
          text-anchor="middle" font-family="${FONT_FAMILY}"
          font-size="${SWIMLANE_FONT_SIZE}" font-weight="bold"
          fill="${COLORS.swimlaneHeaderText}">
      ${escapeXml(lane.name)}
    </text>`;

    // Borda vertical direita (tracejada)
    const borderSvg = `
    <line x1="${lane.x + lane.width}" y1="${lane.y}"
          x2="${lane.x + lane.width}" y2="${lane.y + lane.height}"
          stroke="${COLORS.swimlaneBorder}" stroke-width="1"
          stroke-dasharray="6,4" />`;

    // Borda vertical esquerda da primeira swimlane
    const leftBorder = i === 0 ? `
    <line x1="${lane.x}" y1="${lane.y}"
          x2="${lane.x}" y2="${lane.y + lane.height}"
          stroke="${COLORS.swimlaneBorder}" stroke-width="1"
          stroke-dasharray="6,4" />` : '';

    // Borda horizontal inferior
    const bottomBorder = `
    <line x1="${lane.x}" y1="${lane.y + lane.height}"
          x2="${lane.x + lane.width}" y2="${lane.y + lane.height}"
          stroke="${COLORS.swimlaneBorder}" stroke-width="1"
          stroke-dasharray="6,4" />`;

    return `
    <!-- Swimlane: ${escapeXml(lane.name)} -->
    ${headerSvg}
    ${leftBorder}
    ${borderSvg}
    ${bottomBorder}`;
  }).join('\n');
}

/**
 * Renderiza o diagrama de atividade completo como string SVG.
 *
 * @param {object} model - Modelo parseado (saida de parseActivityDiagram)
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

  <!-- Swimlanes (fundo, antes dos nos) -->
  ${renderSwimlanes(layout)}

  <!-- Arestas (atras dos nos) -->
  ${renderEdges(layout)}

  <!-- Nos -->
  ${renderNodes(layout)}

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
  renderNode,
  renderInitialNode,
  renderFinalNode,
  renderActionNode,
  renderDiamondNode,
  renderBarNode,
  renderEdge,
  renderEdges,
  renderNodes,
  renderSwimlanes,
  pointsToPathD,
  COLORS,
  FONT_FAMILY,
  FONT_SIZE,
  TITLE_FONT_SIZE
};
