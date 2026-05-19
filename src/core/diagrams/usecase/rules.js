/**
 * rules.js - Validacao UML para diagramas de caso de uso
 *
 * Valida o modelo parseado e retorna erros em portugues (PT-BR).
 * Verifica duplicatas, referencias invalidas e estrutura dos relacionamentos.
 */

'use strict';

/**
 * Valida o modelo de caso de uso e retorna uma lista de erros.
 *
 * @param {Object} model - Modelo parseado pelo model.js
 * @returns {Array<string>} Lista de mensagens de erro em PT-BR (vazia se valido)
 */
function validate(model) {
  var errors = [];

  if (!model || typeof model !== 'object') {
    errors.push('Modelo de caso de uso invalido ou ausente.');
    return errors;
  }

  checkDuplicateActors(model.actors, errors);
  checkDuplicateUseCases(model.usecases, errors);
  checkRelationships(model.relationships, model.actors, model.usecases, errors);

  return errors;
}

/**
 * Verifica se existem atores com nomes duplicados.
 *
 * @param {Array} actors - Lista de atores
 * @param {Array<string>} errors - Lista de erros acumulados
 */
function checkDuplicateActors(actors, errors) {
  if (!Array.isArray(actors)) {
    return;
  }

  var seen = {};
  for (var i = 0; i < actors.length; i++) {
    var name = actors[i].name;
    if (seen[name]) {
      errors.push('Ator duplicado: "' + name + '". Cada ator deve ter um nome unico.');
    } else {
      seen[name] = true;
    }
  }
}

/**
 * Verifica se existem casos de uso com IDs duplicados.
 *
 * @param {Array} usecases - Lista de casos de uso
 * @param {Array<string>} errors - Lista de erros acumulados
 */
function checkDuplicateUseCases(usecases, errors) {
  if (!Array.isArray(usecases)) {
    return;
  }

  var seen = {};
  for (var i = 0; i < usecases.length; i++) {
    var id = usecases[i].id;
    if (seen[id]) {
      errors.push('Caso de uso com ID duplicado: "' + id + '". Cada caso de uso deve ter um ID unico.');
    } else {
      seen[id] = true;
    }
  }
}

/**
 * Valida todos os relacionamentos do diagrama.
 *
 * @param {Array} relationships - Lista de relacionamentos
 * @param {Array} actors - Lista de atores
 * @param {Array} usecases - Lista de casos de uso
 * @param {Array<string>} errors - Lista de erros acumulados
 */
function checkRelationships(relationships, actors, usecases, errors) {
  if (!Array.isArray(relationships)) {
    return;
  }

  var actorNames = buildActorNameSet(actors);
  var usecaseIds = buildUseCaseIdSet(usecases);

  for (var i = 0; i < relationships.length; i++) {
    var rel = relationships[i];
    var index = i + 1;

    switch (rel.type) {
      case 'association':
        validateAssociation(rel, index, actorNames, usecaseIds, errors);
        break;
      case 'include':
        validateIncludeExtend(rel, index, 'include', usecaseIds, errors);
        break;
      case 'extend':
        validateIncludeExtend(rel, index, 'extend', usecaseIds, errors);
        break;
      case 'generalization':
        validateGeneralization(rel, index, actorNames, usecaseIds, errors);
        break;
      default:
        errors.push('Relacionamento #' + index + ': tipo "' + rel.type + '" nao reconhecido. Tipos validos: association, include, extend, generalization.');
    }
  }
}

/**
 * Constroi um conjunto com os nomes dos atores para busca rapida.
 *
 * @param {Array} actors - Lista de atores
 * @returns {Object} Mapa de nomes de atores
 */
function buildActorNameSet(actors) {
  var set = {};
  if (Array.isArray(actors)) {
    for (var i = 0; i < actors.length; i++) {
      set[actors[i].name] = true;
    }
  }
  return set;
}

/**
 * Constroi um conjunto com os IDs dos casos de uso para busca rapida.
 *
 * @param {Array} usecases - Lista de casos de uso
 * @returns {Object} Mapa de IDs de casos de uso
 */
function buildUseCaseIdSet(usecases) {
  var set = {};
  if (Array.isArray(usecases)) {
    for (var i = 0; i < usecases.length; i++) {
      set[usecases[i].id] = true;
    }
  }
  return set;
}

/**
 * Valida um relacionamento de associacao (actor + usecase).
 *
 * @param {Object} rel - Relacionamento
 * @param {number} index - Indice (1-based) para mensagens
 * @param {Object} actorNames - Conjunto de nomes de atores
 * @param {Object} usecaseIds - Conjunto de IDs de casos de uso
 * @param {Array<string>} errors - Lista de erros acumulados
 */
function validateAssociation(rel, index, actorNames, usecaseIds, errors) {
  if (!rel.actor) {
    errors.push('Relacionamento #' + index + ' (association): campo "actor" e obrigatorio.');
  } else if (!actorNames[rel.actor]) {
    errors.push('Relacionamento #' + index + ' (association): ator "' + rel.actor + '" nao existe no diagrama.');
  }

  if (!rel.usecase) {
    errors.push('Relacionamento #' + index + ' (association): campo "usecase" e obrigatorio.');
  } else if (!usecaseIds[rel.usecase]) {
    errors.push('Relacionamento #' + index + ' (association): caso de uso "' + rel.usecase + '" nao existe no diagrama.');
  }
}

/**
 * Valida um relacionamento include ou extend (from + to, ambos usecases).
 *
 * @param {Object} rel - Relacionamento
 * @param {number} index - Indice (1-based) para mensagens
 * @param {string} type - "include" ou "extend"
 * @param {Object} usecaseIds - Conjunto de IDs de casos de uso
 * @param {Array<string>} errors - Lista de erros acumulados
 */
function validateIncludeExtend(rel, index, type, usecaseIds, errors) {
  var label = type === 'include' ? '<<include>>' : '<<extend>>';

  if (!rel.from) {
    errors.push('Relacionamento #' + index + ' (' + label + '): campo "from" e obrigatorio (ID do caso de uso de origem).');
  } else if (!usecaseIds[rel.from]) {
    errors.push('Relacionamento #' + index + ' (' + label + '): caso de uso de origem "' + rel.from + '" nao existe no diagrama.');
  }

  if (!rel.to) {
    errors.push('Relacionamento #' + index + ' (' + label + '): campo "to" e obrigatorio (ID do caso de uso de destino).');
  } else if (!usecaseIds[rel.to]) {
    errors.push('Relacionamento #' + index + ' (' + label + '): caso de uso de destino "' + rel.to + '" nao existe no diagrama.');
  }

  if (rel.from && rel.to && rel.from === rel.to) {
    errors.push('Relacionamento #' + index + ' (' + label + '): "from" e "to" nao podem ser o mesmo caso de uso.');
  }
}

/**
 * Valida um relacionamento de generalizacao (from + to, ambos atores OU ambos usecases).
 *
 * @param {Object} rel - Relacionamento
 * @param {number} index - Indice (1-based) para mensagens
 * @param {Object} actorNames - Conjunto de nomes de atores
 * @param {Object} usecaseIds - Conjunto de IDs de casos de uso
 * @param {Array<string>} errors - Lista de erros acumulados
 */
function validateGeneralization(rel, index, actorNames, usecaseIds, errors) {
  if (!rel.from) {
    errors.push('Relacionamento #' + index + ' (generalization): campo "from" e obrigatorio.');
    return;
  }
  if (!rel.to) {
    errors.push('Relacionamento #' + index + ' (generalization): campo "to" e obrigatorio.');
    return;
  }

  if (rel.from === rel.to) {
    errors.push('Relacionamento #' + index + ' (generalization): "from" e "to" nao podem ser iguais.');
    return;
  }

  var fromIsActor = !!actorNames[rel.from];
  var fromIsUseCase = !!usecaseIds[rel.from];
  var toIsActor = !!actorNames[rel.to];
  var toIsUseCase = !!usecaseIds[rel.to];

  if (!fromIsActor && !fromIsUseCase) {
    errors.push('Relacionamento #' + index + ' (generalization): origem "' + rel.from + '" nao existe como ator nem como caso de uso.');
    return;
  }
  if (!toIsActor && !toIsUseCase) {
    errors.push('Relacionamento #' + index + ' (generalization): destino "' + rel.to + '" nao existe como ator nem como caso de uso.');
    return;
  }

  if (fromIsActor && !toIsActor) {
    errors.push('Relacionamento #' + index + ' (generalization): "from" e um ator mas "to" nao e. Ambos devem ser do mesmo tipo (ator-ator ou caso de uso-caso de uso).');
  } else if (fromIsUseCase && !toIsUseCase) {
    errors.push('Relacionamento #' + index + ' (generalization): "from" e um caso de uso mas "to" nao e. Ambos devem ser do mesmo tipo (ator-ator ou caso de uso-caso de uso).');
  }
}

module.exports = { validate };
