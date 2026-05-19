// model.js - Parser e normalizador de dados JSON para diagramas de componente UML
'use strict';

/**
 * Normaliza uma interface (provided ou required) para string limpa.
 *
 * @param {*} raw - Valor bruto
 * @returns {string} Nome da interface normalizado
 */
function parseInterfaceName(raw) {
  return String(raw || '').trim();
}

/**
 * Normaliza o bloco de interfaces de um componente.
 *
 * @param {object} raw - Objeto bruto com provided e required
 * @returns {object} Interfaces normalizadas
 */
function parseInterfaces(raw) {
  if (!raw || typeof raw !== 'object') {
    return { provided: [], required: [] };
  }

  const provided = Array.isArray(raw.provided)
    ? raw.provided.map(parseInterfaceName).filter(function (n) { return n !== ''; })
    : [];

  const required = Array.isArray(raw.required)
    ? raw.required.map(parseInterfaceName).filter(function (n) { return n !== ''; })
    : [];

  return { provided, required };
}

/**
 * Normaliza um componente, aplicando defaults para campos ausentes.
 *
 * @param {object} raw - Dados brutos do componente
 * @returns {object} Componente normalizado
 */
function parseComponent(raw) {
  if (!raw || typeof raw !== 'object') {
    return {
      name: '',
      stereotype: null,
      interfaces: { provided: [], required: [] }
    };
  }

  return {
    name: String(raw.name || '').trim(),
    stereotype: raw.stereotype ? String(raw.stereotype).trim() : null,
    interfaces: parseInterfaces(raw.interfaces)
  };
}

/**
 * Normaliza uma conexao entre componentes.
 *
 * @param {object} raw - Dados brutos da conexao
 * @returns {object} Conexao normalizada
 */
function parseConnection(raw) {
  if (!raw || typeof raw !== 'object') {
    return { from: '', to: '', interface: null, label: null };
  }

  return {
    from: String(raw.from || '').trim(),
    to: String(raw.to || '').trim(),
    interface: raw.interface ? String(raw.interface).trim() : null,
    label: raw.label ? String(raw.label).trim() : null
  };
}

/**
 * Normaliza um pacote (package) de componentes.
 *
 * @param {object} raw - Dados brutos do pacote
 * @returns {object} Pacote normalizado
 */
function parsePackage(raw) {
  if (!raw || typeof raw !== 'object') {
    return { name: '', components: [] };
  }

  const components = Array.isArray(raw.components)
    ? raw.components.map(function (c) { return String(c || '').trim(); }).filter(function (c) { return c !== ''; })
    : [];

  return {
    name: String(raw.name || '').trim(),
    components: components
  };
}

/**
 * Faz o parse completo de um JSON de diagrama de componentes.
 * Retorna um objeto de modelo limpo e normalizado.
 *
 * @param {object} data - Dados JSON do diagrama
 * @returns {object} Modelo normalizado com title, components, connections e packages
 */
function parseComponentDiagram(data) {
  if (!data || typeof data !== 'object') {
    return {
      title: '',
      components: [],
      connections: [],
      packages: []
    };
  }

  const title = String(data.title || '').trim();

  const components = Array.isArray(data.components)
    ? data.components.map(parseComponent)
    : [];

  const connections = Array.isArray(data.connections)
    ? data.connections.map(parseConnection)
    : [];

  const packages = Array.isArray(data.packages)
    ? data.packages.map(parsePackage)
    : [];

  return {
    title,
    components,
    connections,
    packages
  };
}

/**
 * Extrai o conjunto de nomes de componentes do modelo.
 *
 * @param {object} model - Modelo parseado
 * @returns {Set<string>} Conjunto de nomes de componentes
 */
function getComponentNames(model) {
  return new Set(model.components.map(function (c) { return c.name; }));
}

/**
 * Extrai o mapa de interfaces fornecidas (provided) por componente.
 * Chave = nome do componente, valor = Set de nomes de interfaces provided.
 *
 * @param {object} model - Modelo parseado
 * @returns {Map<string, Set<string>>} Mapa de interfaces provided
 */
function getProvidedInterfaceMap(model) {
  const map = new Map();
  for (const comp of model.components) {
    map.set(comp.name, new Set(comp.interfaces.provided));
  }
  return map;
}

/**
 * Extrai o mapa de interfaces requeridas (required) por componente.
 * Chave = nome do componente, valor = Set de nomes de interfaces required.
 *
 * @param {object} model - Modelo parseado
 * @returns {Map<string, Set<string>>} Mapa de interfaces required
 */
function getRequiredInterfaceMap(model) {
  const map = new Map();
  for (const comp of model.components) {
    map.set(comp.name, new Set(comp.interfaces.required));
  }
  return map;
}

/**
 * Retorna um Set com todos os nomes de interfaces (provided + required) do modelo.
 *
 * @param {object} model - Modelo parseado
 * @returns {Set<string>} Todos os nomes de interfaces
 */
function getAllInterfaceNames(model) {
  const names = new Set();
  for (const comp of model.components) {
    for (const iface of comp.interfaces.provided) {
      names.add(iface);
    }
    for (const iface of comp.interfaces.required) {
      names.add(iface);
    }
  }
  return names;
}

module.exports = {
  parseComponentDiagram,
  parseComponent,
  parseConnection,
  parsePackage,
  parseInterfaces,
  getComponentNames,
  getProvidedInterfaceMap,
  getRequiredInterfaceMap,
  getAllInterfaceNames
};
