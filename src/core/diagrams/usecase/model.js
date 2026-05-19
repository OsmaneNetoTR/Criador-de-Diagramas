/**
 * model.js - Parser do diagrama de caso de uso
 *
 * Recebe o JSON bruto do editor e retorna um modelo limpo
 * com actors, usecases, system e relationships normalizados.
 */

'use strict';

/**
 * Analisa o JSON do diagrama de caso de uso e retorna um modelo normalizado.
 *
 * @param {Object} json - JSON bruto do editor
 * @returns {Object} Modelo limpo com actors, usecases, system e relationships
 */
function parse(json) {
  if (!json || typeof json !== 'object') {
    return createEmptyModel();
  }

  const actors = parseActors(json.actors);
  const usecases = parseUseCases(json.usecases);
  const system = parseSystem(json.system);
  const relationships = parseRelationships(json.relationships);

  return {
    type: 'usecase',
    title: typeof json.title === 'string' ? json.title.trim() : '',
    system,
    actors,
    usecases,
    relationships
  };
}

/**
 * Cria um modelo vazio com todos os campos obrigatorios.
 *
 * @returns {Object} Modelo vazio
 */
function createEmptyModel() {
  return {
    type: 'usecase',
    title: '',
    system: '',
    actors: [],
    usecases: [],
    relationships: []
  };
}

/**
 * Analisa e normaliza o array de atores.
 *
 * @param {Array} raw - Array bruto de atores
 * @returns {Array} Atores normalizados com name e kind
 */
function parseActors(raw) {
  if (!Array.isArray(raw)) {
    return [];
  }

  return raw
    .filter(function (item) {
      return item && typeof item === 'object' && typeof item.name === 'string' && item.name.trim() !== '';
    })
    .map(function (item) {
      var kind = item.kind;
      if (kind !== 'primary' && kind !== 'secondary') {
        kind = 'primary';
      }
      return {
        name: item.name.trim(),
        kind: kind
      };
    });
}

/**
 * Analisa e normaliza o array de casos de uso.
 *
 * @param {Array} raw - Array bruto de casos de uso
 * @returns {Array} Casos de uso normalizados com id e name
 */
function parseUseCases(raw) {
  if (!Array.isArray(raw)) {
    return [];
  }

  return raw
    .filter(function (item) {
      return item && typeof item === 'object'
        && typeof item.id === 'string' && item.id.trim() !== ''
        && typeof item.name === 'string' && item.name.trim() !== '';
    })
    .map(function (item) {
      return {
        id: item.id.trim(),
        name: item.name.trim()
      };
    });
}

/**
 * Analisa o nome do sistema (system boundary).
 *
 * @param {*} raw - Valor bruto do campo system
 * @returns {string} Nome do sistema ou string vazia
 */
function parseSystem(raw) {
  if (typeof raw === 'string' && raw.trim() !== '') {
    return raw.trim();
  }
  return '';
}

/**
 * Analisa e normaliza o array de relacionamentos.
 *
 * @param {Array} raw - Array bruto de relacionamentos
 * @returns {Array} Relacionamentos normalizados
 */
function parseRelationships(raw) {
  if (!Array.isArray(raw)) {
    return [];
  }

  var validTypes = ['association', 'include', 'extend', 'generalization'];

  return raw
    .filter(function (item) {
      return item && typeof item === 'object'
        && typeof item.type === 'string'
        && validTypes.indexOf(item.type) !== -1;
    })
    .map(function (item) {
      var rel = {
        type: item.type
      };

      if (typeof item.actor === 'string' && item.actor.trim() !== '') {
        rel.actor = item.actor.trim();
      }
      if (typeof item.usecase === 'string' && item.usecase.trim() !== '') {
        rel.usecase = item.usecase.trim();
      }
      if (typeof item.from === 'string' && item.from.trim() !== '') {
        rel.from = item.from.trim();
      }
      if (typeof item.to === 'string' && item.to.trim() !== '') {
        rel.to = item.to.trim();
      }

      return rel;
    });
}

module.exports = { parse, createEmptyModel };
