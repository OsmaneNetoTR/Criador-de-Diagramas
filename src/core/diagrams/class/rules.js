// rules.js - Regras de validacao UML para diagramas de classe
'use strict';

const { getClassNames, getInheritanceMap, VALID_VISIBILITY } = require('./model');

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
 * Verifica se existem classes com nomes duplicados.
 *
 * @param {object} model - Modelo parseado
 * @returns {object[]} Array de erros encontrados
 */
function checkDuplicateClassNames(model) {
  const errors = [];
  const seen = new Map();

  for (const cls of model.classes) {
    const name = cls.name;
    if (seen.has(name)) {
      errors.push(createError(
        'duplicate-class',
        `Nome de classe duplicado: "${name}". Cada classe deve ter um nome unico no diagrama.`,
        name
      ));
    } else {
      seen.set(name, true);
    }
  }

  return errors;
}

/**
 * Verifica se todos os relacionamentos referenciam classes existentes.
 *
 * @param {object} model - Modelo parseado
 * @returns {object[]} Array de erros encontrados
 */
function checkRelationshipReferences(model) {
  const errors = [];
  const classNames = getClassNames(model);

  for (const rel of model.relationships) {
    if (!classNames.has(rel.from)) {
      errors.push(createError(
        'invalid-reference',
        `Relacionamento referencia classe inexistente: "${rel.from}". Verifique se o nome da classe esta correto.`,
        rel.from
      ));
    }
    if (!classNames.has(rel.to)) {
      errors.push(createError(
        'invalid-reference',
        `Relacionamento referencia classe inexistente: "${rel.to}". Verifique se o nome da classe esta correto.`,
        rel.to
      ));
    }
  }

  return errors;
}

/**
 * Verifica se todos os marcadores de visibilidade sao validos (+, -, #, ~).
 *
 * @param {object} model - Modelo parseado
 * @returns {object[]} Array de erros encontrados
 */
function checkVisibilityMarkers(model) {
  const errors = [];

  for (const cls of model.classes) {
    for (const attr of cls.attributes) {
      if (!VALID_VISIBILITY.includes(attr.visibility)) {
        errors.push(createError(
          'invalid-visibility',
          `Visibilidade invalida "${attr.visibility}" no atributo "${attr.name}" da classe "${cls.name}". ` +
          `Use: + (publico), - (privado), # (protegido) ou ~ (pacote).`,
          `${cls.name}.${attr.name}`
        ));
      }
    }

    for (const method of cls.methods) {
      if (!VALID_VISIBILITY.includes(method.visibility)) {
        errors.push(createError(
          'invalid-visibility',
          `Visibilidade invalida "${method.visibility}" no metodo "${method.name}" da classe "${cls.name}". ` +
          `Use: + (publico), - (privado), # (protegido) ou ~ (pacote).`,
          `${cls.name}.${method.name}()`
        ));
      }
    }
  }

  return errors;
}

/**
 * Verifica se existe heranca ciclica no diagrama.
 * Usa DFS para detectar ciclos no grafo de heranca.
 *
 * @param {object} model - Modelo parseado
 * @returns {object[]} Array de erros encontrados
 */
function checkCyclicInheritance(model) {
  const errors = [];
  const inheritanceMap = getInheritanceMap(model);
  const classNames = getClassNames(model);

  // Estados de visita: 0 = nao visitado, 1 = em processamento, 2 = finalizado
  const state = new Map();
  for (const name of classNames) {
    state.set(name, 0);
  }

  // Rastreia o caminho atual para reportar o ciclo
  const path = [];

  function dfs(node) {
    if (state.get(node) === 1) {
      // Encontrou ciclo - extrai o ciclo do caminho
      const cycleStart = path.indexOf(node);
      const cycle = path.slice(cycleStart).concat(node);
      errors.push(createError(
        'cyclic-inheritance',
        `Heranca ciclica detectada: ${cycle.join(' -> ')}. ` +
        `Heranca ciclica nao e permitida em UML.`,
        node
      ));
      return;
    }

    if (state.get(node) === 2) {
      return; // Ja processado
    }

    state.set(node, 1);
    path.push(node);

    const parents = inheritanceMap.get(node) || [];
    for (const parent of parents) {
      if (classNames.has(parent)) {
        dfs(parent);
      }
    }

    path.pop();
    state.set(node, 2);
  }

  for (const name of classNames) {
    if (state.get(name) === 0) {
      dfs(name);
    }
  }

  return errors;
}

/**
 * Verifica se classes abstratas tem pelo menos um metodo abstrato
 * ou sao marcadas como estereotipo interface.
 * (Regra de aviso, nao de erro critico)
 *
 * @param {object} model - Modelo parseado
 * @returns {object[]} Array de avisos encontrados
 */
function checkAbstractClassConsistency(model) {
  const errors = [];

  for (const cls of model.classes) {
    // Verifica se metodos abstratos estao em classes abstratas ou interfaces
    const isInterface = cls.stereotype && cls.stereotype.toLowerCase() === 'interface';
    for (const method of cls.methods) {
      if (method.isAbstract && !cls.isAbstract && !isInterface) {
        errors.push(createError(
          'abstract-method-in-concrete',
          `Metodo abstrato "${method.name}" encontrado na classe concreta "${cls.name}". ` +
          `Metodos abstratos so podem existir em classes abstratas ou interfaces.`,
          `${cls.name}.${method.name}()`
        ));
      }
    }
  }

  return errors;
}

/**
 * Verifica se classes nao tem nomes vazios.
 *
 * @param {object} model - Modelo parseado
 * @returns {object[]} Array de erros encontrados
 */
function checkEmptyNames(model) {
  const errors = [];

  for (let i = 0; i < model.classes.length; i++) {
    const cls = model.classes[i];
    if (!cls.name || cls.name.trim() === '') {
      errors.push(createError(
        'empty-class-name',
        `Classe na posicao ${i + 1} tem nome vazio. Todas as classes devem ter um nome.`,
        `class[${i}]`
      ));
    }

    for (const attr of cls.attributes) {
      if (!attr.name || attr.name.trim() === '') {
        errors.push(createError(
          'empty-attribute-name',
          `Atributo com nome vazio encontrado na classe "${cls.name}".`,
          cls.name
        ));
      }
    }

    for (const method of cls.methods) {
      if (!method.name || method.name.trim() === '') {
        errors.push(createError(
          'empty-method-name',
          `Metodo com nome vazio encontrado na classe "${cls.name}".`,
          cls.name
        ));
      }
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
function validateClassDiagram(model) {
  const allRules = [
    checkEmptyNames,
    checkDuplicateClassNames,
    checkRelationshipReferences,
    checkVisibilityMarkers,
    checkCyclicInheritance,
    checkAbstractClassConsistency
  ];

  const errors = [];
  for (const rule of allRules) {
    const ruleErrors = rule(model);
    errors.push(...ruleErrors);
  }

  return errors;
}

module.exports = {
  validateClassDiagram,
  checkDuplicateClassNames,
  checkRelationshipReferences,
  checkVisibilityMarkers,
  checkCyclicInheritance,
  checkAbstractClassConsistency,
  checkEmptyNames,
  createError
};
