// model.js - Parser e normalizador de dados JSON para diagramas de atividade UML
'use strict';

const VALID_NODE_TYPES = [
  'initial', 'final', 'action', 'decision', 'merge', 'fork', 'join'
];

/**
 * Normaliza um no de atividade, aplicando defaults para campos ausentes.
 *
 * @param {object} raw - Dados brutos do no
 * @returns {object} No normalizado
 */
function parseNode(raw) {
  return {
    id: String(raw.id || ''),
    type: VALID_NODE_TYPES.includes(raw.type) ? raw.type : 'action',
    label: String(raw.label || '')
  };
}

/**
 * Normaliza uma aresta do diagrama de atividade.
 *
 * @param {object} raw - Dados brutos da aresta
 * @returns {object} Aresta normalizada
 */
function parseEdge(raw) {
  return {
    from: String(raw.from || ''),
    to: String(raw.to || ''),
    label: raw.label ? String(raw.label) : ''
  };
}

/**
 * Normaliza uma swimlane (raia).
 *
 * @param {object} raw - Dados brutos da swimlane
 * @returns {object} Swimlane normalizada
 */
function parseSwimlane(raw) {
  const nodes = Array.isArray(raw.nodes)
    ? raw.nodes.map(id => String(id))
    : [];

  return {
    name: String(raw.name || ''),
    nodes
  };
}

/**
 * Faz o parse completo de um JSON de diagrama de atividade.
 * Retorna um objeto de modelo limpo e normalizado.
 *
 * @param {object} data - Dados JSON do diagrama
 * @returns {object} Modelo normalizado com title, nodes, edges e swimlanes
 */
function parseActivityDiagram(data) {
  if (!data || typeof data !== 'object') {
    return {
      title: '',
      nodes: [],
      edges: [],
      swimlanes: []
    };
  }

  const title = String(data.title || '');

  const nodes = Array.isArray(data.nodes)
    ? data.nodes.map(parseNode)
    : [];

  const edges = Array.isArray(data.edges)
    ? data.edges.map(parseEdge)
    : [];

  const swimlanes = Array.isArray(data.swimlanes)
    ? data.swimlanes.map(parseSwimlane)
    : [];

  return {
    title,
    nodes,
    edges,
    swimlanes
  };
}

/**
 * Extrai o conjunto de IDs de nos do modelo.
 *
 * @param {object} model - Modelo parseado
 * @returns {Set<string>} Conjunto de IDs
 */
function getNodeIds(model) {
  return new Set(model.nodes.map(n => n.id));
}

/**
 * Cria um mapa de ID -> no para acesso rapido.
 *
 * @param {object} model - Modelo parseado
 * @returns {Map<string, object>} Mapa de ID para no
 */
function getNodeMap(model) {
  const map = new Map();
  model.nodes.forEach(n => {
    map.set(n.id, n);
  });
  return map;
}

/**
 * Retorna as arestas que saem de um determinado no.
 *
 * @param {object} model - Modelo parseado
 * @param {string} nodeId - ID do no de origem
 * @returns {object[]} Array de arestas de saida
 */
function getOutgoingEdges(model, nodeId) {
  return model.edges.filter(e => e.from === nodeId);
}

/**
 * Retorna as arestas que chegam em um determinado no.
 *
 * @param {object} model - Modelo parseado
 * @param {string} nodeId - ID do no de destino
 * @returns {object[]} Array de arestas de entrada
 */
function getIncomingEdges(model, nodeId) {
  return model.edges.filter(e => e.to === nodeId);
}

/**
 * Retorna os nos filtrados por tipo.
 *
 * @param {object} model - Modelo parseado
 * @param {string} type - Tipo do no
 * @returns {object[]} Array de nos do tipo especificado
 */
function getNodesByType(model, type) {
  return model.nodes.filter(n => n.type === type);
}

/**
 * Constroi o mapa de adjacencia (grafo direcionado).
 * Chave = nodeId de origem, valor = array de nodeIds de destino.
 *
 * @param {object} model - Modelo parseado
 * @returns {Map<string, string[]>} Mapa de adjacencia
 */
function getAdjacencyMap(model) {
  const map = new Map();
  for (const node of model.nodes) {
    map.set(node.id, []);
  }
  for (const edge of model.edges) {
    const list = map.get(edge.from);
    if (list) {
      list.push(edge.to);
    }
  }
  return map;
}

/**
 * Determina a qual swimlane um no pertence.
 * Retorna o indice da swimlane ou -1 se nao pertence a nenhuma.
 *
 * @param {object} model - Modelo parseado
 * @param {string} nodeId - ID do no
 * @returns {number} Indice da swimlane ou -1
 */
function getSwimlaneIndex(model, nodeId) {
  for (let i = 0; i < model.swimlanes.length; i++) {
    if (model.swimlanes[i].nodes.includes(nodeId)) {
      return i;
    }
  }
  return -1;
}

module.exports = {
  parseActivityDiagram,
  parseNode,
  parseEdge,
  parseSwimlane,
  getNodeIds,
  getNodeMap,
  getOutgoingEdges,
  getIncomingEdges,
  getNodesByType,
  getAdjacencyMap,
  getSwimlaneIndex,
  VALID_NODE_TYPES
};
