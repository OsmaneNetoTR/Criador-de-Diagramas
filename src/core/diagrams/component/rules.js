// rules.js - Regras de validacao UML para diagramas de componente
'use strict';

const {
  getComponentNames,
  getProvidedInterfaceMap,
  getRequiredInterfaceMap
} = require('./model');

/**
 * Cria um objeto de erro padronizado.
 *
 * @param {string} rule - Identificador da regra
 * @param {string} message - Mensagem de erro em PT-BR
 * @param {string} [element] - Elemento relacionado ao erro
 * @returns {object} Objeto de erro
 */
function createError(rule, message, element) {
  const error = { rule, message };
  if (element) {
    error.element = element;
  }
  return error;
}

/**
 * Verifica se existem componentes com nomes duplicados.
 *
 * @param {object} model - Modelo parseado
 * @returns {object[]} Array de erros encontrados
 */
function checkDuplicateComponentNames(model) {
  const errors = [];
  const seen = new Map();

  for (const comp of model.components) {
    const name = comp.name;
    if (!name || name.trim() === '') {
      continue; // nomes vazios verificados em outra regra
    }
    if (seen.has(name)) {
      errors.push(createError(
        'duplicate-component',
        'Nome de componente duplicado: "' + name + '". Cada componente deve ter um nome unico no diagrama.',
        name
      ));
    } else {
      seen.set(name, true);
    }
  }

  return errors;
}

/**
 * Verifica se componentes nao tem nomes vazios.
 *
 * @param {object} model - Modelo parseado
 * @returns {object[]} Array de erros encontrados
 */
function checkEmptyComponentNames(model) {
  const errors = [];

  for (var i = 0; i < model.components.length; i++) {
    const comp = model.components[i];
    if (!comp.name || comp.name.trim() === '') {
      errors.push(createError(
        'empty-component-name',
        'Componente na posicao ' + (i + 1) + ' tem nome vazio. Todos os componentes devem ter um nome.',
        'component[' + i + ']'
      ));
    }
  }

  return errors;
}

/**
 * Verifica se todas as conexoes referenciam componentes existentes.
 *
 * @param {object} model - Modelo parseado
 * @returns {object[]} Array de erros encontrados
 */
function checkConnectionReferences(model) {
  const errors = [];
  const componentNames = getComponentNames(model);

  for (const conn of model.connections) {
    if (!componentNames.has(conn.from)) {
      errors.push(createError(
        'invalid-connection-reference',
        'Conexao referencia componente inexistente: "' + conn.from + '". Verifique se o nome do componente esta correto.',
        conn.from
      ));
    }
    if (!componentNames.has(conn.to)) {
      errors.push(createError(
        'invalid-connection-reference',
        'Conexao referencia componente inexistente: "' + conn.to + '". Verifique se o nome do componente esta correto.',
        conn.to
      ));
    }
  }

  return errors;
}

/**
 * Verifica se as interfaces referenciadas nas conexoes existem nos componentes.
 * Uma conexao com campo "interface" deve ter essa interface declarada como
 * provided no componente destino (to) ou required no componente origem (from).
 *
 * @param {object} model - Modelo parseado
 * @returns {object[]} Array de erros encontrados
 */
function checkConnectionInterfaces(model) {
  const errors = [];
  const componentNames = getComponentNames(model);
  const providedMap = getProvidedInterfaceMap(model);
  const requiredMap = getRequiredInterfaceMap(model);

  for (const conn of model.connections) {
    if (!conn.interface) {
      continue; // conexao sem interface especifica, nada a validar
    }

    // So valida se ambos os componentes existem (erros de referencia sao capturados em outra regra)
    if (!componentNames.has(conn.from) || !componentNames.has(conn.to)) {
      continue;
    }

    const ifaceName = conn.interface;
    const providedByTarget = providedMap.get(conn.to) || new Set();
    const requiredBySource = requiredMap.get(conn.from) || new Set();

    const isProvided = providedByTarget.has(ifaceName);
    const isRequired = requiredBySource.has(ifaceName);

    if (!isProvided && !isRequired) {
      errors.push(createError(
        'undeclared-interface',
        'Interface "' + ifaceName + '" na conexao de "' + conn.from + '" para "' + conn.to +
        '" nao esta declarada em nenhum dos componentes. ' +
        'Declare como "provided" em "' + conn.to + '" ou "required" em "' + conn.from + '".',
        ifaceName
      ));
    }
  }

  return errors;
}

/**
 * Verifica se os componentes referenciados nos pacotes existem no diagrama.
 *
 * @param {object} model - Modelo parseado
 * @returns {object[]} Array de erros encontrados
 */
function checkPackageComponentRefs(model) {
  const errors = [];
  const componentNames = getComponentNames(model);

  for (const pkg of model.packages) {
    for (const compName of pkg.components) {
      if (!componentNames.has(compName)) {
        errors.push(createError(
          'invalid-package-reference',
          'Pacote "' + pkg.name + '" referencia componente inexistente: "' + compName +
          '". Verifique se o nome do componente esta correto.',
          pkg.name + '/' + compName
        ));
      }
    }
  }

  return errors;
}

/**
 * Verifica se algum componente aparece em mais de um pacote.
 * Um componente so pode pertencer a um unico pacote.
 *
 * @param {object} model - Modelo parseado
 * @returns {object[]} Array de erros encontrados
 */
function checkComponentInMultiplePackages(model) {
  const errors = [];
  const componentToPackage = new Map();

  for (const pkg of model.packages) {
    for (const compName of pkg.components) {
      if (componentToPackage.has(compName)) {
        const otherPkg = componentToPackage.get(compName);
        errors.push(createError(
          'component-multiple-packages',
          'Componente "' + compName + '" esta em multiplos pacotes: "' + otherPkg +
          '" e "' + pkg.name + '". Cada componente pode pertencer a apenas um pacote.',
          compName
        ));
      } else {
        componentToPackage.set(compName, pkg.name);
      }
    }
  }

  return errors;
}

/**
 * Verifica se pacotes nao tem nomes vazios.
 *
 * @param {object} model - Modelo parseado
 * @returns {object[]} Array de erros encontrados
 */
function checkEmptyPackageNames(model) {
  const errors = [];

  for (var i = 0; i < model.packages.length; i++) {
    const pkg = model.packages[i];
    if (!pkg.name || pkg.name.trim() === '') {
      errors.push(createError(
        'empty-package-name',
        'Pacote na posicao ' + (i + 1) + ' tem nome vazio. Todos os pacotes devem ter um nome.',
        'package[' + i + ']'
      ));
    }
  }

  return errors;
}

/**
 * Executa todas as regras de validacao e retorna todos os erros encontrados.
 *
 * @param {object} model - Modelo parseado pelo model.js
 * @returns {object[]} Array de todos os erros encontrados
 */
function validateComponentDiagram(model) {
  const allRules = [
    checkEmptyComponentNames,
    checkDuplicateComponentNames,
    checkConnectionReferences,
    checkConnectionInterfaces,
    checkEmptyPackageNames,
    checkPackageComponentRefs,
    checkComponentInMultiplePackages
  ];

  const errors = [];
  for (const rule of allRules) {
    const ruleErrors = rule(model);
    errors.push.apply(errors, ruleErrors);
  }

  return errors;
}

module.exports = {
  validateComponentDiagram,
  checkDuplicateComponentNames,
  checkEmptyComponentNames,
  checkConnectionReferences,
  checkConnectionInterfaces,
  checkPackageComponentRefs,
  checkComponentInMultiplePackages,
  checkEmptyPackageNames,
  createError
};
