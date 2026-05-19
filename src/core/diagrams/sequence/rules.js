// rules.js - Validacao de diagramas de sequencia UML
'use strict';

const {
  VALID_LIFELINE_KINDS,
  VALID_MESSAGE_TYPES,
  VALID_FRAGMENT_TYPES,
  getLifelineIds
} = require('./model');

/**
 * Valida que todos os IDs de lifeline sao unicos.
 *
 * @param {object} model - Modelo parseado
 * @returns {string[]} Lista de erros encontrados
 */
function checkUniqueLifelineIds(model) {
  const errors = [];
  const seen = new Set();

  for (const lifeline of model.lifelines) {
    if (!lifeline.id || lifeline.id.trim() === '') {
      errors.push('Lifeline encontrada sem ID definido.');
      continue;
    }
    if (seen.has(lifeline.id)) {
      errors.push(`ID de lifeline duplicado: "${lifeline.id}". Cada lifeline deve ter um ID unico.`);
    }
    seen.add(lifeline.id);
  }

  return errors;
}

/**
 * Valida que lifelines possuem nome preenchido.
 *
 * @param {object} model - Modelo parseado
 * @returns {string[]} Lista de erros encontrados
 */
function checkLifelineNames(model) {
  const errors = [];

  for (const lifeline of model.lifelines) {
    if (!lifeline.name || lifeline.name.trim() === '') {
      errors.push(`Lifeline "${lifeline.id}" esta sem nome. Toda lifeline deve ter um nome visivel.`);
    }
  }

  return errors;
}

/**
 * Valida que o campo kind de cada lifeline e valido.
 *
 * @param {object} model - Modelo parseado
 * @returns {string[]} Lista de erros encontrados
 */
function checkLifelineKinds(model) {
  const errors = [];

  for (const lifeline of model.lifelines) {
    if (!VALID_LIFELINE_KINDS.includes(lifeline.kind)) {
      errors.push(
        `Lifeline "${lifeline.id}" possui tipo ("kind") invalido: "${lifeline.kind}". ` +
        `Tipos permitidos: ${VALID_LIFELINE_KINDS.join(', ')}.`
      );
    }
  }

  return errors;
}

/**
 * Valida que todas as mensagens referenciam lifelines existentes.
 *
 * @param {object} model - Modelo parseado
 * @returns {string[]} Lista de erros encontrados
 */
function checkMessageLifelineRefs(model) {
  const errors = [];
  const ids = getLifelineIds(model);

  for (let i = 0; i < model.messages.length; i++) {
    const msg = model.messages[i];

    if (!ids.has(msg.from)) {
      errors.push(
        `Mensagem ${i} ("${msg.label}"): origem "${msg.from}" nao corresponde a nenhuma lifeline existente.`
      );
    }

    if (!ids.has(msg.to)) {
      errors.push(
        `Mensagem ${i} ("${msg.label}"): destino "${msg.to}" nao corresponde a nenhuma lifeline existente.`
      );
    }
  }

  return errors;
}

/**
 * Valida que o tipo de cada mensagem e valido.
 *
 * @param {object} model - Modelo parseado
 * @returns {string[]} Lista de erros encontrados
 */
function checkMessageTypes(model) {
  const errors = [];

  for (let i = 0; i < model.messages.length; i++) {
    const msg = model.messages[i];
    if (!VALID_MESSAGE_TYPES.includes(msg.type)) {
      errors.push(
        `Mensagem ${i} ("${msg.label}"): tipo "${msg.type}" invalido. ` +
        `Tipos permitidos: ${VALID_MESSAGE_TYPES.join(', ')}.`
      );
    }
  }

  return errors;
}

/**
 * Valida self-messages (from === to).
 * Self-messages sao permitidos, mas devem ter label preenchido
 * e tipo diferente de "create" (nao se pode criar a si mesmo).
 *
 * @param {object} model - Modelo parseado
 * @returns {string[]} Lista de erros encontrados
 */
function checkSelfMessages(model) {
  const errors = [];

  for (let i = 0; i < model.messages.length; i++) {
    const msg = model.messages[i];
    if (msg.from === msg.to) {
      if (!msg.label || msg.label.trim() === '') {
        errors.push(
          `Mensagem ${i}: self-message na lifeline "${msg.from}" deve ter um label descritivo.`
        );
      }
      if (msg.type === 'create') {
        errors.push(
          `Mensagem ${i}: uma lifeline nao pode enviar mensagem "create" para si mesma ("${msg.from}").`
        );
      }
      if (msg.type === 'destroy') {
        errors.push(
          `Mensagem ${i}: uma lifeline nao pode enviar mensagem "destroy" para si mesma ("${msg.from}").`
        );
      }
    }
  }

  return errors;
}

/**
 * Valida que mensagens possuem label preenchido.
 *
 * @param {object} model - Modelo parseado
 * @returns {string[]} Lista de erros encontrados
 */
function checkMessageLabels(model) {
  const errors = [];

  for (let i = 0; i < model.messages.length; i++) {
    const msg = model.messages[i];
    if (!msg.label || msg.label.trim() === '') {
      errors.push(`Mensagem ${i} de "${msg.from}" para "${msg.to}": label esta vazio.`);
    }
  }

  return errors;
}

/**
 * Valida os fragmentos de interacao (alt, opt, loop, etc.).
 * Verifica:
 *   - tipo valido
 *   - start/end sao indices de mensagem validos
 *   - start <= end
 *   - elseStart esta entre start e end (quando presente)
 *   - fragmento alt deve ter elseLabel e elseStart
 *
 * @param {object} model - Modelo parseado
 * @returns {string[]} Lista de erros encontrados
 */
function checkFragments(model) {
  const errors = [];
  const msgCount = model.messages.length;

  for (let i = 0; i < model.fragments.length; i++) {
    const frag = model.fragments[i];

    // Tipo valido
    if (!VALID_FRAGMENT_TYPES.includes(frag.type)) {
      errors.push(
        `Fragmento ${i}: tipo "${frag.type}" invalido. ` +
        `Tipos permitidos: ${VALID_FRAGMENT_TYPES.join(', ')}.`
      );
    }

    // start valido
    if (frag.start < 0 || frag.start >= msgCount) {
      errors.push(
        `Fragmento ${i} ("${frag.type}"): indice "start" (${frag.start}) fora do intervalo de mensagens (0-${msgCount - 1}).`
      );
    }

    // end valido
    if (frag.end < 0 || frag.end >= msgCount) {
      errors.push(
        `Fragmento ${i} ("${frag.type}"): indice "end" (${frag.end}) fora do intervalo de mensagens (0-${msgCount - 1}).`
      );
    }

    // start <= end
    if (frag.start > frag.end) {
      errors.push(
        `Fragmento ${i} ("${frag.type}"): "start" (${frag.start}) deve ser menor ou igual a "end" (${frag.end}).`
      );
    }

    // Validacoes especificas para "alt"
    if (frag.type === 'alt') {
      if (frag.elseLabel == null || (typeof frag.elseLabel === 'string' && frag.elseLabel.trim() === '')) {
        errors.push(
          `Fragmento ${i} ("alt"): fragmento do tipo "alt" deve ter "elseLabel" preenchido.`
        );
      }

      if (frag.elseStart == null) {
        errors.push(
          `Fragmento ${i} ("alt"): fragmento do tipo "alt" deve ter "elseStart" definido.`
        );
      } else {
        if (frag.elseStart < frag.start || frag.elseStart > frag.end) {
          errors.push(
            `Fragmento ${i} ("alt"): "elseStart" (${frag.elseStart}) deve estar entre "start" (${frag.start}) e "end" (${frag.end}).`
          );
        }
      }
    }

    // Label obrigatorio para loop
    if (frag.type === 'loop') {
      if (!frag.label || frag.label.trim() === '') {
        errors.push(
          `Fragmento ${i} ("loop"): fragmento do tipo "loop" deve ter "label" com a condicao de repeticao.`
        );
      }
    }
  }

  return errors;
}

/**
 * Valida que nao existem fragmentos sobrepostos de forma invalida.
 * Fragmentos podem ser aninhados (um dentro do outro), mas nao podem
 * se sobrepor parcialmente.
 *
 * @param {object} model - Modelo parseado
 * @returns {string[]} Lista de erros encontrados
 */
function checkFragmentOverlaps(model) {
  const errors = [];
  const frags = model.fragments;

  for (let i = 0; i < frags.length; i++) {
    for (let j = i + 1; j < frags.length; j++) {
      const a = frags[i];
      const b = frags[j];

      // Sem intersecao: ok
      if (a.end < b.start || b.end < a.start) continue;

      // Totalmente contido: ok (aninhamento)
      if (a.start <= b.start && a.end >= b.end) continue;
      if (b.start <= a.start && b.end >= a.end) continue;

      // Sobreposicao parcial: erro
      errors.push(
        `Fragmentos ${i} ("${a.type}") e ${j} ("${b.type}") se sobrepoem parcialmente. ` +
        `Fragmentos devem ser completamente aninhados ou separados.`
      );
    }
  }

  return errors;
}

/**
 * Executa todas as validacoes no modelo de diagrama de sequencia.
 *
 * @param {object} model - Modelo parseado (saida de parseSequenceDiagram)
 * @returns {{ valid: boolean, errors: string[] }} Resultado da validacao
 */
function validate(model) {
  if (!model || typeof model !== 'object') {
    return {
      valid: false,
      errors: ['Modelo de diagrama invalido ou ausente.']
    };
  }

  if (!model.lifelines || model.lifelines.length === 0) {
    return {
      valid: false,
      errors: ['O diagrama deve conter ao menos uma lifeline.']
    };
  }

  if (!model.messages || model.messages.length === 0) {
    return {
      valid: false,
      errors: ['O diagrama deve conter ao menos uma mensagem.']
    };
  }

  const errors = [
    ...checkUniqueLifelineIds(model),
    ...checkLifelineNames(model),
    ...checkLifelineKinds(model),
    ...checkMessageLifelineRefs(model),
    ...checkMessageTypes(model),
    ...checkSelfMessages(model),
    ...checkMessageLabels(model),
    ...checkFragments(model),
    ...checkFragmentOverlaps(model)
  ];

  return {
    valid: errors.length === 0,
    errors
  };
}

module.exports = {
  validate,
  checkUniqueLifelineIds,
  checkLifelineNames,
  checkLifelineKinds,
  checkMessageLifelineRefs,
  checkMessageTypes,
  checkSelfMessages,
  checkMessageLabels,
  checkFragments,
  checkFragmentOverlaps
};
