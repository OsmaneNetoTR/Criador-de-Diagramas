/**
 * layout.js - Auto-layout para diagramas de caso de uso
 *
 * Posiciona atores primarios a esquerda, secundarios a direita,
 * casos de uso centralizados no retangulo de fronteira do sistema.
 */

'use strict';

/** Dimensoes do stickman (ator) */
var ACTOR_WIDTH = 30;
var ACTOR_HEIGHT = 60;
var ACTOR_LABEL_HEIGHT = 20;
var ACTOR_TOTAL_HEIGHT = ACTOR_HEIGHT + ACTOR_LABEL_HEIGHT;

/** Dimensoes da elipse de caso de uso */
var USECASE_WIDTH = 140;
var USECASE_HEIGHT = 50;

/** Espacamento e padding */
var VERTICAL_GAP = 60;
var DIAGRAM_PADDING = 60;
var SYSTEM_PADDING = 40;

/** Espaco entre a coluna de atores e a fronteira do sistema */
var ACTOR_SYSTEM_GAP = 80;

/**
 * Calcula o layout completo do diagrama de caso de uso.
 *
 * @param {Object} model - Modelo parseado (model.js)
 * @returns {Object} Layout com posicoes de atores, usecases, system boundary e dimensoes totais
 */
function computeLayout(model) {
  var primaryActors = [];
  var secondaryActors = [];

  separateActors(model.actors, primaryActors, secondaryActors);

  var usecasePositions = layoutUseCases(model.usecases);
  var systemBounds = computeSystemBounds(usecasePositions, model.usecases.length);

  var primaryPositions = layoutActorColumn(primaryActors, systemBounds, 'left');
  var secondaryPositions = layoutActorColumn(secondaryActors, systemBounds, 'right');

  var allActorPositions = mergeActorPositions(primaryPositions, secondaryPositions);

  var offsetResult = applyOffsets(allActorPositions, usecasePositions, systemBounds);

  return {
    actors: offsetResult.actors,
    usecases: offsetResult.usecases,
    systemBounds: offsetResult.systemBounds,
    width: offsetResult.width,
    height: offsetResult.height,
    relationships: buildRelationshipPaths(model.relationships, offsetResult.actors, offsetResult.usecases),
    dimensions: {
      actorWidth: ACTOR_WIDTH,
      actorHeight: ACTOR_HEIGHT,
      actorTotalHeight: ACTOR_TOTAL_HEIGHT,
      usecaseWidth: USECASE_WIDTH,
      usecaseHeight: USECASE_HEIGHT
    }
  };
}

/**
 * Separa atores em primarios e secundarios.
 */
function separateActors(actors, primary, secondary) {
  if (!Array.isArray(actors)) {
    return;
  }
  for (var i = 0; i < actors.length; i++) {
    if (actors[i].kind === 'secondary') {
      secondary.push(actors[i]);
    } else {
      primary.push(actors[i]);
    }
  }
}

/**
 * Calcula posicoes dos casos de uso dentro da area do sistema.
 * Os usecases sao empilhados verticalmente, centralizados horizontalmente.
 *
 * @param {Array} usecases - Lista de casos de uso
 * @returns {Array} Array de posicoes {id, name, x, y} (coordenadas relativas ao centro do sistema)
 */
function layoutUseCases(usecases) {
  if (!Array.isArray(usecases) || usecases.length === 0) {
    return [];
  }

  var positions = [];
  var totalHeight = usecases.length * USECASE_HEIGHT + (usecases.length - 1) * VERTICAL_GAP;
  var startY = -totalHeight / 2;

  for (var i = 0; i < usecases.length; i++) {
    positions.push({
      id: usecases[i].id,
      name: usecases[i].name,
      x: 0,
      y: startY + i * (USECASE_HEIGHT + VERTICAL_GAP) + USECASE_HEIGHT / 2
    });
  }

  return positions;
}

/**
 * Calcula os limites do retangulo de fronteira do sistema.
 *
 * @param {Array} usecasePositions - Posicoes relativas dos usecases
 * @param {number} count - Numero de usecases
 * @returns {Object} Bounds {x, y, width, height} relativas (centradas em 0,0)
 */
function computeSystemBounds(usecasePositions, count) {
  if (count === 0) {
    return {
      x: 0,
      y: 0,
      width: USECASE_WIDTH + SYSTEM_PADDING * 2,
      height: 100 + SYSTEM_PADDING * 2
    };
  }

  var minY = Infinity;
  var maxY = -Infinity;

  for (var i = 0; i < usecasePositions.length; i++) {
    var pos = usecasePositions[i];
    var top = pos.y - USECASE_HEIGHT / 2;
    var bottom = pos.y + USECASE_HEIGHT / 2;
    if (top < minY) minY = top;
    if (bottom > maxY) maxY = bottom;
  }

  var contentHeight = maxY - minY;
  var contentWidth = USECASE_WIDTH;

  return {
    x: -contentWidth / 2 - SYSTEM_PADDING,
    y: minY - SYSTEM_PADDING,
    width: contentWidth + SYSTEM_PADDING * 2,
    height: contentHeight + SYSTEM_PADDING * 2
  };
}

/**
 * Posiciona uma coluna de atores ao lado do sistema.
 *
 * @param {Array} actors - Lista de atores
 * @param {Object} systemBounds - Limites do sistema
 * @param {string} side - "left" ou "right"
 * @returns {Array} Posicoes de atores {name, kind, cx, cy}
 */
function layoutActorColumn(actors, systemBounds, side) {
  if (actors.length === 0) {
    return [];
  }

  var positions = [];
  var totalHeight = actors.length * ACTOR_TOTAL_HEIGHT + (actors.length - 1) * VERTICAL_GAP;
  var systemCenterY = systemBounds.y + systemBounds.height / 2;
  var startY = systemCenterY - totalHeight / 2;

  var cx;
  if (side === 'left') {
    cx = systemBounds.x - ACTOR_SYSTEM_GAP - ACTOR_WIDTH / 2;
  } else {
    cx = systemBounds.x + systemBounds.width + ACTOR_SYSTEM_GAP + ACTOR_WIDTH / 2;
  }

  for (var i = 0; i < actors.length; i++) {
    positions.push({
      name: actors[i].name,
      kind: actors[i].kind,
      cx: cx,
      cy: startY + i * (ACTOR_TOTAL_HEIGHT + VERTICAL_GAP) + ACTOR_TOTAL_HEIGHT / 2
    });
  }

  return positions;
}

/**
 * Combina listas de posicoes de atores primarios e secundarios.
 */
function mergeActorPositions(primary, secondary) {
  var result = [];
  for (var i = 0; i < primary.length; i++) {
    result.push(primary[i]);
  }
  for (var j = 0; j < secondary.length; j++) {
    result.push(secondary[j]);
  }
  return result;
}

/**
 * Aplica offsets para garantir que tudo fique em coordenadas positivas
 * com o padding do diagrama.
 *
 * @returns {Object} Layout final com coordenadas absolutas
 */
function applyOffsets(actorPositions, usecasePositions, systemBounds) {
  var minX = systemBounds.x;
  var minY = systemBounds.y;
  var maxX = systemBounds.x + systemBounds.width;
  var maxY = systemBounds.y + systemBounds.height;

  for (var i = 0; i < actorPositions.length; i++) {
    var a = actorPositions[i];
    var aLeft = a.cx - ACTOR_WIDTH / 2;
    var aRight = a.cx + ACTOR_WIDTH / 2;
    var aTop = a.cy - ACTOR_TOTAL_HEIGHT / 2;
    var aBottom = a.cy + ACTOR_TOTAL_HEIGHT / 2;

    if (aLeft < minX) minX = aLeft;
    if (aRight > maxX) maxX = aRight;
    if (aTop < minY) minY = aTop;
    if (aBottom > maxY) maxY = aBottom;
  }

  var offsetX = DIAGRAM_PADDING - minX;
  var offsetY = DIAGRAM_PADDING - minY;

  var actors = [];
  for (var j = 0; j < actorPositions.length; j++) {
    var ap = actorPositions[j];
    actors.push({
      name: ap.name,
      kind: ap.kind,
      cx: ap.cx + offsetX,
      cy: ap.cy + offsetY
    });
  }

  var usecases = [];
  for (var k = 0; k < usecasePositions.length; k++) {
    var up = usecasePositions[k];
    usecases.push({
      id: up.id,
      name: up.name,
      cx: up.x + offsetX,
      cy: up.y + offsetY
    });
  }

  var sb = {
    x: systemBounds.x + offsetX,
    y: systemBounds.y + offsetY,
    width: systemBounds.width,
    height: systemBounds.height
  };

  var totalWidth = (maxX - minX) + DIAGRAM_PADDING * 2;
  var totalHeight = (maxY - minY) + DIAGRAM_PADDING * 2;

  return {
    actors: actors,
    usecases: usecases,
    systemBounds: sb,
    width: totalWidth,
    height: totalHeight
  };
}

/**
 * Constroi dados de caminho para cada relacionamento, ligando pontos de conexao.
 *
 * @param {Array} relationships - Relacionamentos do modelo
 * @param {Array} actorPositions - Posicoes finais dos atores
 * @param {Array} usecasePositions - Posicoes finais dos usecases
 * @returns {Array} Dados de relacionamento com coordenadas de origem e destino
 */
function buildRelationshipPaths(relationships, actorPositions, usecasePositions) {
  if (!Array.isArray(relationships)) {
    return [];
  }

  var actorMap = {};
  for (var i = 0; i < actorPositions.length; i++) {
    actorMap[actorPositions[i].name] = actorPositions[i];
  }

  var usecaseMap = {};
  for (var j = 0; j < usecasePositions.length; j++) {
    usecaseMap[usecasePositions[j].id] = usecasePositions[j];
  }

  var result = [];

  for (var r = 0; r < relationships.length; r++) {
    var rel = relationships[r];
    var path = { type: rel.type, x1: 0, y1: 0, x2: 0, y2: 0 };

    if (rel.type === 'association') {
      var actor = actorMap[rel.actor];
      var uc = usecaseMap[rel.usecase];
      if (actor && uc) {
        path.x1 = actor.cx;
        path.y1 = actor.cy;
        path.x2 = uc.cx;
        path.y2 = uc.cy;
        result.push(path);
      }
    } else if (rel.type === 'include' || rel.type === 'extend') {
      var fromUc = usecaseMap[rel.from];
      var toUc = usecaseMap[rel.to];
      if (fromUc && toUc) {
        path.x1 = fromUc.cx;
        path.y1 = fromUc.cy;
        path.x2 = toUc.cx;
        path.y2 = toUc.cy;
        path.label = rel.type === 'include' ? '<<include>>' : '<<extend>>';
        result.push(path);
      }
    } else if (rel.type === 'generalization') {
      var fromEl = actorMap[rel.from] || usecaseMap[rel.from];
      var toEl = actorMap[rel.to] || usecaseMap[rel.to];
      if (fromEl && toEl) {
        path.x1 = fromEl.cx;
        path.y1 = fromEl.cy;
        path.x2 = toEl.cx;
        path.y2 = toEl.cy;
        result.push(path);
      }
    }
  }

  return result;
}

module.exports = { computeLayout };
