// model.js - Parser e validador de dados JSON para diagramas de classe UML
'use strict';

const VALID_VISIBILITY = ['+', '-', '#', '~'];
const VALID_RELATIONSHIP_TYPES = [
  'association', 'aggregation', 'composition',
  'inheritance', 'dependency', 'realization'
];

/**
 * Normaliza um atributo, aplicando defaults para campos ausentes.
 */
function parseAttribute(raw) {
  return {
    visibility: VALID_VISIBILITY.includes(raw.visibility) ? raw.visibility : '-',
    name: String(raw.name || ''),
    type: String(raw.type || ''),
    isStatic: Boolean(raw.isStatic)
  };
}

/**
 * Normaliza um parametro de metodo.
 */
function parseParam(raw) {
  return {
    name: String(raw.name || ''),
    type: String(raw.type || '')
  };
}

/**
 * Normaliza um metodo, aplicando defaults para campos ausentes.
 */
function parseMethod(raw) {
  const params = Array.isArray(raw.params)
    ? raw.params.map(parseParam)
    : [];

  return {
    visibility: VALID_VISIBILITY.includes(raw.visibility) ? raw.visibility : '+',
    name: String(raw.name || ''),
    params,
    return: String(raw.return || 'void'),
    isAbstract: Boolean(raw.isAbstract),
    isStatic: Boolean(raw.isStatic)
  };
}

/**
 * Normaliza uma classe, aplicando defaults e parseando atributos/metodos.
 */
function parseClass(raw) {
  const attributes = Array.isArray(raw.attributes)
    ? raw.attributes.map(parseAttribute)
    : [];

  const methods = Array.isArray(raw.methods)
    ? raw.methods.map(parseMethod)
    : [];

  return {
    name: String(raw.name || ''),
    stereotype: raw.stereotype ? String(raw.stereotype) : null,
    isAbstract: Boolean(raw.isAbstract),
    attributes,
    methods
  };
}

/**
 * Normaliza um relacionamento, aplicando defaults.
 */
function parseRelationship(raw) {
  const type = VALID_RELATIONSHIP_TYPES.includes(raw.type)
    ? raw.type
    : 'association';

  return {
    type,
    from: String(raw.from || ''),
    to: String(raw.to || ''),
    label: raw.label ? String(raw.label) : null,
    fromMultiplicity: raw.fromMultiplicity ? String(raw.fromMultiplicity) : null,
    toMultiplicity: raw.toMultiplicity ? String(raw.toMultiplicity) : null
  };
}

/**
 * Faz o parse completo de um JSON de diagrama de classe.
 * Retorna um objeto de modelo limpo e normalizado.
 *
 * @param {object} data - Dados JSON do diagrama
 * @returns {object} Modelo normalizado com title, classes e relationships
 */
function parseClassDiagram(data) {
  if (!data || typeof data !== 'object') {
    return {
      title: '',
      classes: [],
      relationships: []
    };
  }

  const title = String(data.title || '');

  const classes = Array.isArray(data.classes)
    ? data.classes.map(parseClass)
    : [];

  const relationships = Array.isArray(data.relationships)
    ? data.relationships.map(parseRelationship)
    : [];

  return {
    title,
    classes,
    relationships
  };
}

/**
 * Extrai o conjunto de nomes de classes do modelo.
 *
 * @param {object} model - Modelo parseado
 * @returns {Set<string>} Conjunto de nomes de classes
 */
function getClassNames(model) {
  return new Set(model.classes.map(c => c.name));
}

/**
 * Cria um mapa de adjacencia de heranca (inheritance/realization).
 * Chave = classe filha, valor = array de classes pai.
 *
 * @param {object} model - Modelo parseado
 * @returns {Map<string, string[]>} Mapa de heranca
 */
function getInheritanceMap(model) {
  const map = new Map();
  for (const rel of model.relationships) {
    if (rel.type === 'inheritance' || rel.type === 'realization') {
      const children = map.get(rel.from) || [];
      children.push(rel.to);
      map.set(rel.from, children);
    }
  }
  return map;
}

module.exports = {
  parseClassDiagram,
  parseAttribute,
  parseMethod,
  parseClass,
  parseRelationship,
  getClassNames,
  getInheritanceMap,
  VALID_VISIBILITY,
  VALID_RELATIONSHIP_TYPES
};
