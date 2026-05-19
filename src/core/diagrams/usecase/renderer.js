/**
 * renderer.js - Renderizador SVG para diagramas de caso de uso
 *
 * Gera SVG completo com stickman para atores, elipses para casos de uso,
 * retangulo de fronteira do sistema e relacionamentos UML.
 */

'use strict';

var FONT_FAMILY = "'Segoe UI', Arial, Helvetica, sans-serif";
var FONT_SIZE_ACTOR = 12;
var FONT_SIZE_USECASE = 12;
var FONT_SIZE_SYSTEM = 14;
var FONT_SIZE_LABEL = 10;

/**
 * Renderiza o diagrama de caso de uso como uma string SVG completa.
 *
 * @param {Object} layout - Layout calculado pelo layout.js
 * @param {Object} model - Modelo parseado pelo model.js
 * @returns {string} String SVG completa
 */
function render(model, layout) {
  var parts = [];

  parts.push(openSvg(layout.width, layout.height));
  parts.push(renderDefs());
  parts.push(renderBackground(layout.width, layout.height));

  if (layout.systemBounds) {
    parts.push(renderSystemBoundary(layout.systemBounds, model.system || model.title || 'Sistema'));
  }

  for (var i = 0; i < layout.usecases.length; i++) {
    parts.push(renderUseCase(layout.usecases[i], layout.dimensions));
  }

  for (var j = 0; j < layout.actors.length; j++) {
    parts.push(renderActor(layout.actors[j], layout.dimensions));
  }

  for (var r = 0; r < layout.relationships.length; r++) {
    parts.push(renderRelationship(layout.relationships[r]));
  }

  parts.push(closeSvg());

  return parts.join('\n');
}

/**
 * Abre a tag SVG com viewBox e namespaces.
 */
function openSvg(width, height) {
  return '<svg xmlns="http://www.w3.org/2000/svg" '
    + 'width="' + width + '" '
    + 'height="' + height + '" '
    + 'viewBox="0 0 ' + width + ' ' + height + '" '
    + 'font-family="' + escapeAttr(FONT_FAMILY) + '">'
    ;
}

/**
 * Fecha a tag SVG.
 */
function closeSvg() {
  return '</svg>';
}

/**
 * Renderiza as definicoes de marcadores (defs) para setas.
 */
function renderDefs() {
  return '<defs>'
    // Seta preenchida para include/extend (dashed)
    + '<marker id="arrow-open" viewBox="0 0 10 10" '
    + 'refX="10" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">'
    + '<path d="M 0 0 L 10 5 L 0 10 Z" fill="#333" />'
    + '</marker>'
    // Triangulo vazio para generalizacao
    + '<marker id="arrow-generalization" viewBox="0 0 12 12" '
    + 'refX="12" refY="6" markerWidth="10" markerHeight="10" orient="auto-start-reverse">'
    + '<path d="M 0 0 L 12 6 L 0 12 Z" fill="#fff" stroke="#333" stroke-width="1.5" />'
    + '</marker>'
    + '</defs>';
}

/**
 * Renderiza o fundo branco do diagrama.
 */
function renderBackground(width, height) {
  return '<rect x="0" y="0" width="' + width + '" height="' + height + '" fill="#fff" />';
}

/**
 * Renderiza o retangulo de fronteira do sistema com o nome no topo.
 *
 * @param {Object} bounds - {x, y, width, height}
 * @param {string} name - Nome do sistema
 */
function renderSystemBoundary(bounds, name) {
  var parts = [];

  parts.push('<rect '
    + 'x="' + bounds.x + '" '
    + 'y="' + bounds.y + '" '
    + 'width="' + bounds.width + '" '
    + 'height="' + bounds.height + '" '
    + 'fill="none" '
    + 'stroke="#333" '
    + 'stroke-width="2" '
    + 'rx="4" '
    + '/>'
  );

  parts.push('<text '
    + 'x="' + (bounds.x + bounds.width / 2) + '" '
    + 'y="' + (bounds.y + 20) + '" '
    + 'text-anchor="middle" '
    + 'font-size="' + FONT_SIZE_SYSTEM + '" '
    + 'font-weight="bold" '
    + 'fill="#333">'
    + escapeXml(name)
    + '</text>'
  );

  return parts.join('\n');
}

/**
 * Renderiza uma figura stickman para um ator.
 *
 * Estrutura do stickman (proporcional ao ACTOR_HEIGHT=60):
 *   - Cabeca: circulo no topo (raio ~8)
 *   - Corpo: linha vertical central
 *   - Bracos: linha horizontal no meio do corpo
 *   - Pernas: duas linhas em V na base do corpo
 *   - Nome: texto centralizado abaixo
 *
 * @param {Object} actor - {name, kind, cx, cy} onde cy e o centro vertical total (incluindo label)
 * @param {Object} dims - Dimensoes do layout
 */
function renderActor(actor, dims) {
  var parts = [];

  // cy e o centro do bloco total (stickman + label)
  // O stickman ocupa a parte superior (ACTOR_HEIGHT), o label a inferior
  var bodyTopY = actor.cy - dims.actorTotalHeight / 2;

  var headRadius = 8;
  var headCY = bodyTopY + headRadius;
  var neckY = headCY + headRadius;
  var bodyBottomY = bodyTopY + dims.actorHeight * 0.75;
  var armY = neckY + (bodyBottomY - neckY) * 0.3;
  var armSpan = 14;
  var legSpan = 12;
  var legBottomY = bodyTopY + dims.actorHeight;
  var cx = actor.cx;

  // Grupo do ator
  parts.push('<g class="actor" data-name="' + escapeAttr(actor.name) + '">');

  // Cabeca
  parts.push('<circle '
    + 'cx="' + cx + '" '
    + 'cy="' + headCY + '" '
    + 'r="' + headRadius + '" '
    + 'fill="none" '
    + 'stroke="#333" '
    + 'stroke-width="2" '
    + '/>'
  );

  // Corpo (pescoco ate quadril)
  parts.push('<line '
    + 'x1="' + cx + '" y1="' + neckY + '" '
    + 'x2="' + cx + '" y2="' + bodyBottomY + '" '
    + 'stroke="#333" stroke-width="2" '
    + '/>'
  );

  // Bracos
  parts.push('<line '
    + 'x1="' + (cx - armSpan) + '" y1="' + armY + '" '
    + 'x2="' + (cx + armSpan) + '" y2="' + armY + '" '
    + 'stroke="#333" stroke-width="2" '
    + '/>'
  );

  // Perna esquerda
  parts.push('<line '
    + 'x1="' + cx + '" y1="' + bodyBottomY + '" '
    + 'x2="' + (cx - legSpan) + '" y2="' + legBottomY + '" '
    + 'stroke="#333" stroke-width="2" '
    + '/>'
  );

  // Perna direita
  parts.push('<line '
    + 'x1="' + cx + '" y1="' + bodyBottomY + '" '
    + 'x2="' + (cx + legSpan) + '" y2="' + legBottomY + '" '
    + 'stroke="#333" stroke-width="2" '
    + '/>'
  );

  // Nome abaixo do stickman
  var labelY = bodyTopY + dims.actorHeight + 14;
  parts.push('<text '
    + 'x="' + cx + '" '
    + 'y="' + labelY + '" '
    + 'text-anchor="middle" '
    + 'font-size="' + FONT_SIZE_ACTOR + '" '
    + 'fill="#333">'
    + escapeXml(actor.name)
    + '</text>'
  );

  parts.push('</g>');

  return parts.join('\n');
}

/**
 * Renderiza uma elipse para um caso de uso com o nome centralizado.
 *
 * @param {Object} uc - {id, name, cx, cy}
 * @param {Object} dims - Dimensoes do layout
 */
function renderUseCase(uc, dims) {
  var parts = [];
  var rx = dims.usecaseWidth / 2;
  var ry = dims.usecaseHeight / 2;

  parts.push('<g class="usecase" data-id="' + escapeAttr(uc.id) + '">');

  parts.push('<ellipse '
    + 'cx="' + uc.cx + '" '
    + 'cy="' + uc.cy + '" '
    + 'rx="' + rx + '" '
    + 'ry="' + ry + '" '
    + 'fill="#fefefe" '
    + 'stroke="#333" '
    + 'stroke-width="2" '
    + '/>'
  );

  parts.push('<text '
    + 'x="' + uc.cx + '" '
    + 'y="' + (uc.cy + 4) + '" '
    + 'text-anchor="middle" '
    + 'font-size="' + FONT_SIZE_USECASE + '" '
    + 'fill="#333">'
    + escapeXml(uc.name)
    + '</text>'
  );

  parts.push('</g>');

  return parts.join('\n');
}

/**
 * Renderiza um relacionamento entre elementos.
 *
 * @param {Object} rel - Dados do relacionamento com coordenadas
 */
function renderRelationship(rel) {
  switch (rel.type) {
    case 'association':
      return renderAssociation(rel);
    case 'include':
      return renderDashedArrow(rel, '<<include>>');
    case 'extend':
      return renderDashedArrow(rel, '<<extend>>');
    case 'generalization':
      return renderGeneralization(rel);
    default:
      return '';
  }
}

/**
 * Renderiza uma linha solida de associacao (ator para caso de uso).
 */
function renderAssociation(rel) {
  return '<line '
    + 'x1="' + rel.x1 + '" y1="' + rel.y1 + '" '
    + 'x2="' + rel.x2 + '" y2="' + rel.y2 + '" '
    + 'stroke="#333" '
    + 'stroke-width="1.5" '
    + '/>';
}

/**
 * Renderiza uma seta tracejada com label (include ou extend).
 *
 * @param {Object} rel - Dados do relacionamento
 * @param {string} label - "<<include>>" ou "<<extend>>"
 */
function renderDashedArrow(rel, label) {
  var parts = [];

  parts.push('<line '
    + 'x1="' + rel.x1 + '" y1="' + rel.y1 + '" '
    + 'x2="' + rel.x2 + '" y2="' + rel.y2 + '" '
    + 'stroke="#333" '
    + 'stroke-width="1.5" '
    + 'stroke-dasharray="6,4" '
    + 'marker-end="url(#arrow-open)" '
    + '/>'
  );

  // Label no ponto medio da linha
  var midX = (rel.x1 + rel.x2) / 2;
  var midY = (rel.y1 + rel.y2) / 2;

  // Fundo branco para legibilidade do texto
  parts.push('<rect '
    + 'x="' + (midX - 38) + '" '
    + 'y="' + (midY - 9) + '" '
    + 'width="76" '
    + 'height="16" '
    + 'fill="#fff" '
    + 'opacity="0.9" '
    + '/>'
  );

  parts.push('<text '
    + 'x="' + midX + '" '
    + 'y="' + (midY + 3) + '" '
    + 'text-anchor="middle" '
    + 'font-size="' + FONT_SIZE_LABEL + '" '
    + 'font-style="italic" '
    + 'fill="#333">'
    + escapeXml(label)
    + '</text>'
  );

  return parts.join('\n');
}

/**
 * Renderiza uma linha solida com triangulo vazio na ponta (generalizacao).
 */
function renderGeneralization(rel) {
  return '<line '
    + 'x1="' + rel.x1 + '" y1="' + rel.y1 + '" '
    + 'x2="' + rel.x2 + '" y2="' + rel.y2 + '" '
    + 'stroke="#333" '
    + 'stroke-width="1.5" '
    + 'marker-end="url(#arrow-generalization)" '
    + '/>';
}

/**
 * Escapa caracteres especiais para XML/SVG.
 *
 * @param {string} str - String original
 * @returns {string} String escapada para XML
 */
function escapeXml(str) {
  if (typeof str !== 'string') return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Escapa caracteres especiais para atributos XML.
 *
 * @param {string} str - String original
 * @returns {string} String escapada para atributos
 */
function escapeAttr(str) {
  if (typeof str !== 'string') return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

module.exports = { render };
