// model.js - Parser e normalizador de dados JSON para diagramas de sequencia UML
'use strict';

const VALID_LIFELINE_KINDS = ['object', 'actor'];
const VALID_MESSAGE_TYPES = ['sync', 'async', 'return', 'create', 'destroy'];
const VALID_FRAGMENT_TYPES = ['alt', 'opt', 'loop', 'par', 'break', 'critical'];

/**
 * Normaliza uma lifeline, aplicando defaults para campos ausentes.
 *
 * @param {object} raw - Dados brutos da lifeline
 * @returns {object} Lifeline normalizada
 */
function parseLifeline(raw) {
  return {
    id: String(raw.id || ''),
    name: String(raw.name || ''),
    kind: VALID_LIFELINE_KINDS.includes(raw.kind) ? raw.kind : 'object'
  };
}

/**
 * Normaliza uma mensagem, aplicando defaults para campos ausentes.
 *
 * @param {object} raw - Dados brutos da mensagem
 * @param {number} index - Indice da mensagem no array
 * @returns {object} Mensagem normalizada
 */
function parseMessage(raw, index) {
  return {
    index,
    from: String(raw.from || ''),
    to: String(raw.to || ''),
    label: String(raw.label || ''),
    type: VALID_MESSAGE_TYPES.includes(raw.type) ? raw.type : 'sync'
  };
}

/**
 * Normaliza um fragmento de interacao (alt, opt, loop, etc.).
 *
 * @param {object} raw - Dados brutos do fragmento
 * @returns {object} Fragmento normalizado
 */
function parseFragment(raw) {
  const fragment = {
    type: VALID_FRAGMENT_TYPES.includes(raw.type) ? raw.type : 'opt',
    label: String(raw.label || ''),
    start: typeof raw.start === 'number' ? raw.start : 0,
    end: typeof raw.end === 'number' ? raw.end : 0
  };

  if (raw.elseLabel != null) {
    fragment.elseLabel = String(raw.elseLabel);
  }

  if (typeof raw.elseStart === 'number') {
    fragment.elseStart = raw.elseStart;
  }

  return fragment;
}

/**
 * Faz o parse completo de um JSON de diagrama de sequencia.
 * Retorna um objeto de modelo limpo e normalizado.
 *
 * @param {object} data - Dados JSON do diagrama
 * @returns {object} Modelo normalizado com title, lifelines, messages e fragments
 */
function parseSequenceDiagram(data) {
  if (!data || typeof data !== 'object') {
    return {
      title: '',
      lifelines: [],
      messages: [],
      fragments: []
    };
  }

  const title = String(data.title || '');

  const lifelines = Array.isArray(data.lifelines)
    ? data.lifelines.map(parseLifeline)
    : [];

  const messages = Array.isArray(data.messages)
    ? data.messages.map((msg, i) => parseMessage(msg, i))
    : [];

  const fragments = Array.isArray(data.fragments)
    ? data.fragments.map(parseFragment)
    : [];

  return {
    title,
    lifelines,
    messages,
    fragments
  };
}

/**
 * Extrai o conjunto de IDs de lifelines do modelo.
 *
 * @param {object} model - Modelo parseado
 * @returns {Set<string>} Conjunto de IDs
 */
function getLifelineIds(model) {
  return new Set(model.lifelines.map(l => l.id));
}

/**
 * Cria um mapa de ID -> indice da lifeline para acesso rapido.
 *
 * @param {object} model - Modelo parseado
 * @returns {Map<string, number>} Mapa de ID para indice
 */
function getLifelineIndexMap(model) {
  const map = new Map();
  model.lifelines.forEach((l, i) => {
    map.set(l.id, i);
  });
  return map;
}

/**
 * Identifica mensagens que sao self-messages (from === to).
 *
 * @param {object} model - Modelo parseado
 * @returns {object[]} Array de self-messages
 */
function getSelfMessages(model) {
  return model.messages.filter(m => m.from === m.to);
}

/**
 * Retorna as lifelines que participam de um fragmento (entre start e end).
 *
 * @param {object} model - Modelo parseado
 * @param {object} fragment - Fragmento
 * @returns {Set<string>} Conjunto de IDs de lifelines no fragmento
 */
function getFragmentLifelines(model, fragment) {
  const ids = new Set();
  for (let i = fragment.start; i <= fragment.end && i < model.messages.length; i++) {
    ids.add(model.messages[i].from);
    ids.add(model.messages[i].to);
  }
  return ids;
}

module.exports = {
  parseSequenceDiagram,
  parseLifeline,
  parseMessage,
  parseFragment,
  getLifelineIds,
  getLifelineIndexMap,
  getSelfMessages,
  getFragmentLifelines,
  VALID_LIFELINE_KINDS,
  VALID_MESSAGE_TYPES,
  VALID_FRAGMENT_TYPES
};
