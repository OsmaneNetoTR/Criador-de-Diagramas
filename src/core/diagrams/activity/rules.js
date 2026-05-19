// rules.js - Validacao de diagramas de atividade UML
'use strict';

const {
  VALID_NODE_TYPES,
  getNodeIds,
  getOutgoingEdges,
  getIncomingEdges,
  getNodesByType
} = require('./model');

/**
 * Valida que todos os IDs de nos sao unicos.
 *
 * @param {object} model - Modelo parseado
 * @returns {string[]} Lista de erros encontrados
 */
function checkUniqueNodeIds(model) {
  const errors = [];
  const seen = new Set();

  for (const node of model.nodes) {
    if (!node.id || node.id.trim() === '') {
      errors.push('No encontrado sem ID definido.');
      continue;
    }
    if (seen.has(node.id)) {
      errors.push(
        `ID de no duplicado: "${node.id}". Cada no deve ter um ID unico.`
      );
    }
    seen.add(node.id);
  }

  return errors;
}

/**
 * Valida que o tipo de cada no e valido.
 *
 * @param {object} model - Modelo parseado
 * @returns {string[]} Lista de erros encontrados
 */
function checkNodeTypes(model) {
  const errors = [];

  for (const node of model.nodes) {
    if (!VALID_NODE_TYPES.includes(node.type)) {
      errors.push(
        `No "${node.id}": tipo "${node.type}" invalido. ` +
        `Tipos permitidos: ${VALID_NODE_TYPES.join(', ')}.`
      );
    }
  }

  return errors;
}

/**
 * Valida que todas as arestas referenciam nos existentes.
 *
 * @param {object} model - Modelo parseado
 * @returns {string[]} Lista de erros encontrados
 */
function checkEdgeNodeRefs(model) {
  const errors = [];
  const ids = getNodeIds(model);

  for (let i = 0; i < model.edges.length; i++) {
    const edge = model.edges[i];

    if (!ids.has(edge.from)) {
      errors.push(
        `Aresta ${i}: origem "${edge.from}" nao corresponde a nenhum no existente.`
      );
    }

    if (!ids.has(edge.to)) {
      errors.push(
        `Aresta ${i}: destino "${edge.to}" nao corresponde a nenhum no existente.`
      );
    }
  }

  return errors;
}

/**
 * Valida que existe exatamente um no inicial.
 *
 * @param {object} model - Modelo parseado
 * @returns {string[]} Lista de erros encontrados
 */
function checkInitialNode(model) {
  const errors = [];
  const initialNodes = getNodesByType(model, 'initial');

  if (initialNodes.length === 0) {
    errors.push(
      'O diagrama deve conter exatamente um no inicial. Nenhum no do tipo "initial" foi encontrado.'
    );
  } else if (initialNodes.length > 1) {
    const ids = initialNodes.map(n => `"${n.id}"`).join(', ');
    errors.push(
      `O diagrama deve conter exatamente um no inicial, mas foram encontrados ${initialNodes.length}: ${ids}.`
    );
  }

  return errors;
}

/**
 * Valida que existe pelo menos um no final.
 *
 * @param {object} model - Modelo parseado
 * @returns {string[]} Lista de erros encontrados
 */
function checkFinalNode(model) {
  const errors = [];
  const finalNodes = getNodesByType(model, 'final');

  if (finalNodes.length === 0) {
    errors.push(
      'O diagrama deve conter ao menos um no final. Nenhum no do tipo "final" foi encontrado.'
    );
  }

  return errors;
}

/**
 * Valida que nos do tipo "action" possuem label preenchido.
 *
 * @param {object} model - Modelo parseado
 * @returns {string[]} Lista de erros encontrados
 */
function checkActionLabels(model) {
  const errors = [];

  for (const node of model.nodes) {
    if (node.type === 'action' && (!node.label || node.label.trim() === '')) {
      errors.push(
        `No de acao "${node.id}" esta sem label. Toda acao deve ter uma descricao.`
      );
    }
  }

  return errors;
}

/**
 * Valida que nos de decisao (decision) possuem ao menos 2 arestas de saida.
 *
 * @param {object} model - Modelo parseado
 * @returns {string[]} Lista de erros encontrados
 */
function checkDecisionOutgoing(model) {
  const errors = [];
  const decisionNodes = getNodesByType(model, 'decision');

  for (const node of decisionNodes) {
    const outgoing = getOutgoingEdges(model, node.id);
    if (outgoing.length < 2) {
      errors.push(
        `No de decisao "${node.id}" deve ter ao menos 2 arestas de saida, ` +
        `mas possui ${outgoing.length}. Uma decisao precisa de pelo menos dois caminhos.`
      );
    }
  }

  return errors;
}

/**
 * Valida que nos de fork possuem multiplas arestas de saida
 * e nos de join possuem multiplas arestas de entrada.
 *
 * @param {object} model - Modelo parseado
 * @returns {string[]} Lista de erros encontrados
 */
function checkForkJoinEdges(model) {
  const errors = [];

  // Fork: multiplas saidas
  const forkNodes = getNodesByType(model, 'fork');
  for (const node of forkNodes) {
    const outgoing = getOutgoingEdges(model, node.id);
    if (outgoing.length < 2) {
      errors.push(
        `No de fork "${node.id}" deve ter ao menos 2 arestas de saida ` +
        `(ramificacao paralela), mas possui ${outgoing.length}.`
      );
    }
  }

  // Join: multiplas entradas
  const joinNodes = getNodesByType(model, 'join');
  for (const node of joinNodes) {
    const incoming = getIncomingEdges(model, node.id);
    if (incoming.length < 2) {
      errors.push(
        `No de join "${node.id}" deve ter ao menos 2 arestas de entrada ` +
        `(sincronizacao paralela), mas possui ${incoming.length}.`
      );
    }
  }

  return errors;
}

/**
 * Valida que o no inicial nao possui arestas de entrada
 * e os nos finais nao possuem arestas de saida.
 *
 * @param {object} model - Modelo parseado
 * @returns {string[]} Lista de erros encontrados
 */
function checkInitialFinalEdges(model) {
  const errors = [];

  // No inicial nao deve ter arestas de entrada
  const initialNodes = getNodesByType(model, 'initial');
  for (const node of initialNodes) {
    const incoming = getIncomingEdges(model, node.id);
    if (incoming.length > 0) {
      errors.push(
        `No inicial "${node.id}" nao deve ter arestas de entrada, ` +
        `mas possui ${incoming.length}.`
      );
    }

    // No inicial deve ter exatamente uma aresta de saida
    const outgoing = getOutgoingEdges(model, node.id);
    if (outgoing.length !== 1) {
      errors.push(
        `No inicial "${node.id}" deve ter exatamente 1 aresta de saida, ` +
        `mas possui ${outgoing.length}.`
      );
    }
  }

  // Nos finais nao devem ter arestas de saida
  const finalNodes = getNodesByType(model, 'final');
  for (const node of finalNodes) {
    const outgoing = getOutgoingEdges(model, node.id);
    if (outgoing.length > 0) {
      errors.push(
        `No final "${node.id}" nao deve ter arestas de saida, ` +
        `mas possui ${outgoing.length}.`
      );
    }
  }

  return errors;
}

/**
 * Valida que as referencias de nos nas swimlanes existem no diagrama.
 *
 * @param {object} model - Modelo parseado
 * @returns {string[]} Lista de erros encontrados
 */
function checkSwimlaneNodeRefs(model) {
  const errors = [];
  const ids = getNodeIds(model);

  for (let i = 0; i < model.swimlanes.length; i++) {
    const lane = model.swimlanes[i];

    if (!lane.name || lane.name.trim() === '') {
      errors.push(`Swimlane ${i} esta sem nome. Toda swimlane deve ter um nome.`);
    }

    for (const nodeId of lane.nodes) {
      if (!ids.has(nodeId)) {
        errors.push(
          `Swimlane "${lane.name}" (${i}): referencia ao no "${nodeId}" ` +
          `que nao existe no diagrama.`
        );
      }
    }
  }

  return errors;
}

/**
 * Valida que nenhum no aparece em mais de uma swimlane.
 *
 * @param {object} model - Modelo parseado
 * @returns {string[]} Lista de erros encontrados
 */
function checkSwimlaneOverlap(model) {
  const errors = [];
  const assigned = new Map();

  for (let i = 0; i < model.swimlanes.length; i++) {
    const lane = model.swimlanes[i];

    for (const nodeId of lane.nodes) {
      if (assigned.has(nodeId)) {
        errors.push(
          `No "${nodeId}" esta atribuido a mais de uma swimlane: ` +
          `"${assigned.get(nodeId)}" e "${lane.name}". ` +
          `Cada no pode pertencer a apenas uma swimlane.`
        );
      } else {
        assigned.set(nodeId, lane.name);
      }
    }
  }

  return errors;
}

/**
 * Executa todas as validacoes no modelo de diagrama de atividade.
 *
 * @param {object} model - Modelo parseado (saida de parseActivityDiagram)
 * @returns {{ valid: boolean, errors: string[] }} Resultado da validacao
 */
function validate(model) {
  if (!model || typeof model !== 'object') {
    return {
      valid: false,
      errors: ['Modelo de diagrama invalido ou ausente.']
    };
  }

  if (!model.nodes || model.nodes.length === 0) {
    return {
      valid: false,
      errors: ['O diagrama deve conter ao menos um no.']
    };
  }

  const errors = [
    ...checkUniqueNodeIds(model),
    ...checkNodeTypes(model),
    ...checkEdgeNodeRefs(model),
    ...checkInitialNode(model),
    ...checkFinalNode(model),
    ...checkActionLabels(model),
    ...checkDecisionOutgoing(model),
    ...checkForkJoinEdges(model),
    ...checkInitialFinalEdges(model),
    ...checkSwimlaneNodeRefs(model),
    ...checkSwimlaneOverlap(model)
  ];

  return {
    valid: errors.length === 0,
    errors
  };
}

module.exports = {
  validate,
  checkUniqueNodeIds,
  checkNodeTypes,
  checkEdgeNodeRefs,
  checkInitialNode,
  checkFinalNode,
  checkActionLabels,
  checkDecisionOutgoing,
  checkForkJoinEdges,
  checkInitialFinalEdges,
  checkSwimlaneNodeRefs,
  checkSwimlaneOverlap
};
