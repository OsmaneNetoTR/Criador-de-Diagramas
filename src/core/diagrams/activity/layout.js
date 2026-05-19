// layout.js - Calculo de layout para diagramas de atividade UML
'use strict';

const {
  getNodeMap,
  getAdjacencyMap,
  getOutgoingEdges,
  getIncomingEdges,
  getSwimlaneIndex
} = require('./model');

// --- Constantes de layout ---

/** Margem superior do diagrama */
const TOP_MARGIN = 50;

/** Margem esquerda do diagrama */
const LEFT_MARGIN = 40;

/** Margem inferior do diagrama */
const BOTTOM_MARGIN = 40;

/** Espacamento vertical entre nos */
const VERTICAL_SPACING = 70;

/** Largura de um no de acao (retangulo arredondado) */
const ACTION_WIDTH = 160;

/** Altura de um no de acao */
const ACTION_HEIGHT = 40;

/** Diametro do no inicial */
const INITIAL_DIAMETER = 20;

/** Diametro do no final (circulo externo) */
const FINAL_DIAMETER = 24;

/** Lado do losango de decisao/merge */
const DIAMOND_SIZE = 50;

/** Largura da barra de fork/join */
const BAR_WIDTH = 160;

/** Altura da barra de fork/join */
const BAR_HEIGHT = 6;

/** Largura de cada coluna de swimlane */
const SWIMLANE_WIDTH = 220;

/** Padding horizontal dentro de uma swimlane */
const SWIMLANE_PADDING = 30;

/** Altura do header da swimlane */
const SWIMLANE_HEADER_HEIGHT = 30;

/**
 * Executa ordenacao topologica (Kahn's algorithm) nos nos do diagrama.
 * Nos em ciclos sao adicionados ao final na ordem original.
 *
 * @param {object} model - Modelo parseado
 * @returns {string[]} Array de IDs de nos em ordem topologica
 */
function topologicalSort(model) {
  const adj = getAdjacencyMap(model);
  const inDegree = new Map();

  for (const node of model.nodes) {
    inDegree.set(node.id, 0);
  }

  for (const edge of model.edges) {
    if (inDegree.has(edge.to)) {
      inDegree.set(edge.to, inDegree.get(edge.to) + 1);
    }
  }

  // Fila de nos com grau de entrada 0
  const queue = [];
  for (const node of model.nodes) {
    if (inDegree.get(node.id) === 0) {
      queue.push(node.id);
    }
  }

  const sorted = [];

  while (queue.length > 0) {
    const current = queue.shift();
    sorted.push(current);

    const neighbors = adj.get(current) || [];
    for (const neighbor of neighbors) {
      const deg = inDegree.get(neighbor) - 1;
      inDegree.set(neighbor, deg);
      if (deg === 0) {
        queue.push(neighbor);
      }
    }
  }

  // Nos restantes (em ciclo) sao adicionados na ordem original
  for (const node of model.nodes) {
    if (!sorted.includes(node.id)) {
      sorted.push(node.id);
    }
  }

  return sorted;
}

/**
 * Retorna as dimensoes de um no de acordo com seu tipo.
 *
 * @param {object} node - No do diagrama
 * @returns {{ width: number, height: number }} Dimensoes do no
 */
function getNodeDimensions(node) {
  switch (node.type) {
    case 'initial':
      return { width: INITIAL_DIAMETER, height: INITIAL_DIAMETER };
    case 'final':
      return { width: FINAL_DIAMETER, height: FINAL_DIAMETER };
    case 'action':
      return { width: ACTION_WIDTH, height: ACTION_HEIGHT };
    case 'decision':
    case 'merge':
      return { width: DIAMOND_SIZE, height: DIAMOND_SIZE };
    case 'fork':
    case 'join':
      return { width: BAR_WIDTH, height: BAR_HEIGHT };
    default:
      return { width: ACTION_WIDTH, height: ACTION_HEIGHT };
  }
}

/**
 * Calcula o layout dos nos sem swimlanes (coluna unica centralizada).
 *
 * @param {object} model - Modelo parseado
 * @param {string[]} sortedIds - IDs em ordem topologica
 * @returns {{ nodePositions: Map, totalWidth: number, totalHeight: number }}
 */
function layoutSingleColumn(model, sortedIds) {
  const nodeMap = getNodeMap(model);
  const nodePositions = new Map();

  // Calcula largura maxima para centralizacao
  let maxWidth = 0;
  for (const id of sortedIds) {
    const node = nodeMap.get(id);
    const dims = getNodeDimensions(node);
    if (dims.width > maxWidth) maxWidth = dims.width;
  }

  const columnCenterX = LEFT_MARGIN + maxWidth / 2 + 20;
  let currentY = TOP_MARGIN;

  for (const id of sortedIds) {
    const node = nodeMap.get(id);
    const dims = getNodeDimensions(node);

    nodePositions.set(id, {
      id,
      type: node.type,
      label: node.label,
      x: columnCenterX - dims.width / 2,
      y: currentY,
      cx: columnCenterX,
      cy: currentY + dims.height / 2,
      width: dims.width,
      height: dims.height
    });

    currentY += dims.height + VERTICAL_SPACING;
  }

  const totalWidth = LEFT_MARGIN * 2 + maxWidth + 40;
  const totalHeight = currentY - VERTICAL_SPACING + BOTTOM_MARGIN;

  return { nodePositions, totalWidth, totalHeight };
}

/**
 * Calcula o layout dos nos com swimlanes (colunas verticais lado a lado).
 *
 * @param {object} model - Modelo parseado
 * @param {string[]} sortedIds - IDs em ordem topologica
 * @returns {{ nodePositions: Map, swimlanePositions: object[], totalWidth: number, totalHeight: number }}
 */
function layoutWithSwimlanes(model, sortedIds) {
  const nodeMap = getNodeMap(model);
  const nodePositions = new Map();
  const laneCount = model.swimlanes.length;

  // Mapa: nodeId -> indice da swimlane
  const nodeLaneMap = new Map();
  for (let i = 0; i < model.swimlanes.length; i++) {
    for (const nodeId of model.swimlanes[i].nodes) {
      nodeLaneMap.set(nodeId, i);
    }
  }

  // Track do proximo Y por swimlane
  const laneNextY = new Array(laneCount).fill(TOP_MARGIN + SWIMLANE_HEADER_HEIGHT + 20);

  // Nos sem swimlane vao para coluna extra a direita
  let extraLaneNextY = TOP_MARGIN + SWIMLANE_HEADER_HEIGHT + 20;
  const hasExtraLane = sortedIds.some(id => !nodeLaneMap.has(id));

  for (const id of sortedIds) {
    const node = nodeMap.get(id);
    const dims = getNodeDimensions(node);
    const laneIdx = nodeLaneMap.has(id) ? nodeLaneMap.get(id) : -1;

    let cx, currentY;

    if (laneIdx >= 0) {
      cx = LEFT_MARGIN + laneIdx * SWIMLANE_WIDTH + SWIMLANE_WIDTH / 2;
      currentY = laneNextY[laneIdx];
      laneNextY[laneIdx] = currentY + dims.height + VERTICAL_SPACING;
    } else {
      // Coluna extra para nos sem swimlane
      cx = LEFT_MARGIN + laneCount * SWIMLANE_WIDTH + SWIMLANE_WIDTH / 2;
      currentY = extraLaneNextY;
      extraLaneNextY = currentY + dims.height + VERTICAL_SPACING;
    }

    nodePositions.set(id, {
      id,
      type: node.type,
      label: node.label,
      x: cx - dims.width / 2,
      y: currentY,
      cx,
      cy: currentY + dims.height / 2,
      width: dims.width,
      height: dims.height
    });
  }

  // Calcula a altura maxima entre todas as lanes
  let maxLaneBottom = 0;
  for (let i = 0; i < laneCount; i++) {
    if (laneNextY[i] > maxLaneBottom) maxLaneBottom = laneNextY[i];
  }
  if (hasExtraLane && extraLaneNextY > maxLaneBottom) {
    maxLaneBottom = extraLaneNextY;
  }

  const totalColumnCount = hasExtraLane ? laneCount + 1 : laneCount;
  const totalWidth = LEFT_MARGIN * 2 + totalColumnCount * SWIMLANE_WIDTH;
  const totalHeight = maxLaneBottom - VERTICAL_SPACING + BOTTOM_MARGIN;

  // Posicoes das swimlanes (bordas)
  const swimlanePositions = model.swimlanes.map((lane, i) => ({
    name: lane.name,
    x: LEFT_MARGIN + i * SWIMLANE_WIDTH,
    y: TOP_MARGIN,
    width: SWIMLANE_WIDTH,
    height: totalHeight - TOP_MARGIN
  }));

  return { nodePositions, swimlanePositions, totalWidth, totalHeight };
}

/**
 * Calcula o ponto de conexao (ancora) de um no para uma aresta.
 * Retorna o ponto na borda do no mais proximo da direcao desejada.
 *
 * @param {object} pos - Posicao do no { cx, cy, width, height, type }
 * @param {'top'|'bottom'|'left'|'right'} direction - Direcao da conexao
 * @returns {{ x: number, y: number }} Ponto de conexao
 */
function getAnchorPoint(pos, direction) {
  switch (pos.type) {
    case 'initial':
    case 'final': {
      const r = pos.width / 2;
      switch (direction) {
        case 'top': return { x: pos.cx, y: pos.cy - r };
        case 'bottom': return { x: pos.cx, y: pos.cy + r };
        case 'left': return { x: pos.cx - r, y: pos.cy };
        case 'right': return { x: pos.cx + r, y: pos.cy };
      }
      break;
    }

    case 'decision':
    case 'merge': {
      const half = pos.width / 2;
      switch (direction) {
        case 'top': return { x: pos.cx, y: pos.cy - half };
        case 'bottom': return { x: pos.cx, y: pos.cy + half };
        case 'left': return { x: pos.cx - half, y: pos.cy };
        case 'right': return { x: pos.cx + half, y: pos.cy };
      }
      break;
    }

    case 'fork':
    case 'join': {
      switch (direction) {
        case 'top': return { x: pos.cx, y: pos.y };
        case 'bottom': return { x: pos.cx, y: pos.y + pos.height };
        case 'left': return { x: pos.x, y: pos.cy };
        case 'right': return { x: pos.x + pos.width, y: pos.cy };
      }
      break;
    }

    default: {
      // action: retangulo
      switch (direction) {
        case 'top': return { x: pos.cx, y: pos.y };
        case 'bottom': return { x: pos.cx, y: pos.y + pos.height };
        case 'left': return { x: pos.x, y: pos.cy };
        case 'right': return { x: pos.x + pos.width, y: pos.cy };
      }
    }
  }

  return { x: pos.cx, y: pos.cy };
}

/**
 * Determina a melhor direcao de conexao entre dois nos.
 *
 * @param {object} fromPos - Posicao do no de origem
 * @param {object} toPos - Posicao do no de destino
 * @returns {{ fromDir: string, toDir: string }} Direcoes de saida e entrada
 */
function getBestDirections(fromPos, toPos) {
  const dx = toPos.cx - fromPos.cx;
  const dy = toPos.cy - fromPos.cy;

  // Preferencialmente vertical (top-to-bottom)
  if (Math.abs(dy) >= Math.abs(dx)) {
    if (dy >= 0) {
      return { fromDir: 'bottom', toDir: 'top' };
    }
    return { fromDir: 'top', toDir: 'bottom' };
  }

  // Horizontal quando a diferenca X e maior
  if (dx >= 0) {
    return { fromDir: 'right', toDir: 'left' };
  }
  return { fromDir: 'left', toDir: 'right' };
}

/**
 * Calcula o caminho de uma aresta com roteamento ortogonal.
 * Gera pontos intermediarios para criar caminhos em angulo reto.
 *
 * @param {object} fromPos - Posicao do no de origem
 * @param {object} toPos - Posicao do no de destino
 * @returns {{ points: {x: number, y: number}[], labelPos: {x: number, y: number} }}
 */
function computeEdgePath(fromPos, toPos) {
  const { fromDir, toDir } = getBestDirections(fromPos, toPos);
  const start = getAnchorPoint(fromPos, fromDir);
  const end = getAnchorPoint(toPos, toDir);

  const points = [start];

  // Roteamento ortogonal: adiciona pontos intermediarios
  if (fromDir === 'bottom' && toDir === 'top') {
    // Caso padrao: descendo verticalmente
    if (Math.abs(start.x - end.x) < 2) {
      // Alinhados: linha reta
      // Nenhum ponto intermediario necessario
    } else {
      // Desalinhados: cria caminho em Z
      const midY = (start.y + end.y) / 2;
      points.push({ x: start.x, y: midY });
      points.push({ x: end.x, y: midY });
    }
  } else if (fromDir === 'top' && toDir === 'bottom') {
    // Subindo (loop reverso)
    const midY = (start.y + end.y) / 2;
    if (Math.abs(start.x - end.x) < 2) {
      // Alinhados
    } else {
      points.push({ x: start.x, y: midY });
      points.push({ x: end.x, y: midY });
    }
  } else if (fromDir === 'right' && toDir === 'left') {
    // Indo para a direita
    const midX = (start.x + end.x) / 2;
    if (Math.abs(start.y - end.y) < 2) {
      // Alinhados
    } else {
      points.push({ x: midX, y: start.y });
      points.push({ x: midX, y: end.y });
    }
  } else if (fromDir === 'left' && toDir === 'right') {
    // Indo para a esquerda
    const midX = (start.x + end.x) / 2;
    if (Math.abs(start.y - end.y) < 2) {
      // Alinhados
    } else {
      points.push({ x: midX, y: start.y });
      points.push({ x: midX, y: end.y });
    }
  } else {
    // Combinacao mista: ponto intermediario simples
    if (fromDir === 'bottom' || fromDir === 'top') {
      points.push({ x: start.x, y: end.y });
    } else {
      points.push({ x: end.x, y: start.y });
    }
  }

  points.push(end);

  // Posicao do label: ponto medio do caminho
  const midIdx = Math.floor(points.length / 2);
  const p1 = points[midIdx - 1] || points[0];
  const p2 = points[midIdx] || points[points.length - 1];
  const labelPos = {
    x: (p1.x + p2.x) / 2 + 8,
    y: (p1.y + p2.y) / 2 - 6
  };

  return { points, labelPos };
}

/**
 * Calcula o layout de todas as arestas do diagrama.
 *
 * @param {object} model - Modelo parseado
 * @param {Map} nodePositions - Mapa de posicoes dos nos
 * @returns {object[]} Array de arestas com caminhos calculados
 */
function computeEdges(model, nodePositions) {
  return model.edges.map(edge => {
    const fromPos = nodePositions.get(edge.from);
    const toPos = nodePositions.get(edge.to);

    if (!fromPos || !toPos) {
      return null;
    }

    const { points, labelPos } = computeEdgePath(fromPos, toPos);

    return {
      from: edge.from,
      to: edge.to,
      label: edge.label,
      points,
      labelPos
    };
  }).filter(Boolean);
}

/**
 * Gera o layout completo do diagrama de atividade.
 *
 * @param {object} model - Modelo parseado (saida de parseActivityDiagram)
 * @returns {object} Layout completo com todas as posicoes calculadas
 */
function computeLayout(model) {
  const sortedIds = topologicalSort(model);
  const hasSwimlanes = model.swimlanes && model.swimlanes.length > 0;

  let nodePositions, swimlanePositions, totalWidth, totalHeight;

  if (hasSwimlanes) {
    const result = layoutWithSwimlanes(model, sortedIds);
    nodePositions = result.nodePositions;
    swimlanePositions = result.swimlanePositions;
    totalWidth = result.totalWidth;
    totalHeight = result.totalHeight;
  } else {
    const result = layoutSingleColumn(model, sortedIds);
    nodePositions = result.nodePositions;
    swimlanePositions = [];
    totalWidth = result.totalWidth;
    totalHeight = result.totalHeight;
  }

  const edges = computeEdges(model, nodePositions);

  // Converte nodePositions de Map para Array
  const nodes = [];
  for (const id of sortedIds) {
    const pos = nodePositions.get(id);
    if (pos) nodes.push(pos);
  }

  return {
    title: model.title,
    viewBox: { width: totalWidth, height: totalHeight },
    nodes,
    edges,
    swimlanes: swimlanePositions || []
  };
}

module.exports = {
  computeLayout,
  topologicalSort,
  getNodeDimensions,
  getAnchorPoint,
  getBestDirections,
  computeEdgePath,
  computeEdges,
  layoutSingleColumn,
  layoutWithSwimlanes,
  // Constantes exportadas para uso externo
  TOP_MARGIN,
  LEFT_MARGIN,
  BOTTOM_MARGIN,
  VERTICAL_SPACING,
  ACTION_WIDTH,
  ACTION_HEIGHT,
  INITIAL_DIAMETER,
  FINAL_DIAMETER,
  DIAMOND_SIZE,
  BAR_WIDTH,
  BAR_HEIGHT,
  SWIMLANE_WIDTH,
  SWIMLANE_PADDING,
  SWIMLANE_HEADER_HEIGHT
};
