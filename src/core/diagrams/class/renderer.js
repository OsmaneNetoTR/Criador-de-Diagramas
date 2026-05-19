// renderer.js - Motor de renderizacao SVG para diagramas de classe UML
'use strict';

const {
  LINE_HEIGHT,
  PADDING,
  formatAttribute,
  formatMethod
} = require('./layout');

// Cores e estilos
const COLORS = {
  classFill: '#FFFDE7',
  classStroke: '#333333',
  headerFill: '#FFF9C4',
  sectionStroke: '#CCCCCC',
  text: '#222222',
  stereotypeText: '#666666',
  relationLine: '#444444',
  relationLabel: '#555555',
  multiplicityText: '#555555',
  diamondFillEmpty: '#FFFFFF',
  diamondFillFull: '#444444',
  triangleFill: '#FFFFFF',
  background: '#FFFFFF'
};

const FONTS = {
  className: 'bold 14px "Segoe UI", "Liberation Sans", Arial, sans-serif',
  classNameAbstract: 'bold italic 14px "Segoe UI", "Liberation Sans", Arial, sans-serif',
  stereotype: '12px "Segoe UI", "Liberation Sans", Arial, sans-serif',
  attribute: '12px "Consolas", "Liberation Mono", "Courier New", monospace',
  method: '12px "Consolas", "Liberation Mono", "Courier New", monospace',
  methodAbstract: 'italic 12px "Consolas", "Liberation Mono", "Courier New", monospace',
  label: '11px "Segoe UI", "Liberation Sans", Arial, sans-serif',
  multiplicity: '11px "Segoe UI", "Liberation Sans", Arial, sans-serif',
  title: 'bold 18px "Segoe UI", "Liberation Sans", Arial, sans-serif'
};

/**
 * Escapa caracteres especiais para uso em XML/SVG.
 */
function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Gera as definicoes de marcadores SVG (setas, losangos, triangulos).
 */
function renderMarkerDefs() {
  return `
  <defs>
    <!-- Seta aberta (association, dependency) -->
    <marker id="arrow-open" markerWidth="12" markerHeight="8" refX="11" refY="4"
            orient="auto" markerUnits="userSpaceOnUse">
      <polyline points="1,1 11,4 1,7" fill="none" stroke="${COLORS.relationLine}" stroke-width="1.5"/>
    </marker>

    <!-- Triangulo vazio (inheritance) -->
    <marker id="triangle-empty" markerWidth="16" markerHeight="12" refX="15" refY="6"
            orient="auto" markerUnits="userSpaceOnUse">
      <polygon points="1,1 15,6 1,11" fill="${COLORS.triangleFill}" stroke="${COLORS.relationLine}" stroke-width="1.5"/>
    </marker>

    <!-- Triangulo vazio tracejado (realization) -->
    <marker id="triangle-empty-dashed" markerWidth="16" markerHeight="12" refX="15" refY="6"
            orient="auto" markerUnits="userSpaceOnUse">
      <polygon points="1,1 15,6 1,11" fill="${COLORS.triangleFill}" stroke="${COLORS.relationLine}" stroke-width="1.5"/>
    </marker>

    <!-- Losango vazio (aggregation) - no lado source -->
    <marker id="diamond-empty" markerWidth="16" markerHeight="10" refX="1" refY="5"
            orient="auto" markerUnits="userSpaceOnUse">
      <polygon points="1,5 8,1 15,5 8,9" fill="${COLORS.diamondFillEmpty}" stroke="${COLORS.relationLine}" stroke-width="1.5"/>
    </marker>

    <!-- Losango cheio (composition) - no lado source -->
    <marker id="diamond-filled" markerWidth="16" markerHeight="10" refX="1" refY="5"
            orient="auto" markerUnits="userSpaceOnUse">
      <polygon points="1,5 8,1 15,5 8,9" fill="${COLORS.diamondFillFull}" stroke="${COLORS.relationLine}" stroke-width="1.5"/>
    </marker>
  </defs>`;
}

/**
 * Renderiza a caixa de uma classe UML com suas 3 secoes.
 */
function renderClassBox(cls, box) {
  const parts = [];
  const x = box.x;
  const y = box.y;
  const w = box.width;
  const h = box.height;

  // Retangulo externo da classe
  parts.push(
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" ` +
    `fill="${COLORS.classFill}" stroke="${COLORS.classStroke}" stroke-width="2" rx="0" ry="0"/>`
  );

  // === SECAO DO NOME (header) ===
  const headerH = box.headerHeight;

  // Fundo do header
  parts.push(
    `<rect x="${x}" y="${y}" width="${w}" height="${headerH}" ` +
    `fill="${COLORS.headerFill}" stroke="none"/>`
  );

  // Borda inferior do header
  parts.push(
    `<line x1="${x}" y1="${y + headerH}" x2="${x + w}" y2="${y + headerH}" ` +
    `stroke="${COLORS.classStroke}" stroke-width="1"/>`
  );

  let nameY = y + 14;

  // Estereotipo (guillemets)
  if (cls.stereotype) {
    nameY += 6;
    parts.push(
      `<text x="${x + w / 2}" y="${nameY}" text-anchor="middle" ` +
      `fill="${COLORS.stereotypeText}" font="${FONTS.stereotype}" ` +
      `style="font: ${FONTS.stereotype}">` +
      `${escapeXml('«' + cls.stereotype + '»')}</text>`
    );
    nameY += 18;
  } else {
    nameY += 12;
  }

  // Nome da classe
  const nameFont = cls.isAbstract ? FONTS.classNameAbstract : FONTS.className;
  parts.push(
    `<text x="${x + w / 2}" y="${nameY}" text-anchor="middle" ` +
    `fill="${COLORS.text}" style="font: ${nameFont}">` +
    `${escapeXml(cls.name)}</text>`
  );

  // === SECAO DE ATRIBUTOS ===
  let attrY = y + headerH;

  if (cls.attributes.length === 0) {
    // Espaco vazio com altura minima
    attrY += LINE_HEIGHT;
  } else {
    for (const attr of cls.attributes) {
      attrY += LINE_HEIGHT;
      const text = formatAttribute(attr);
      const textStyle = attr.isStatic
        ? `font: ${FONTS.attribute}; text-decoration: underline`
        : `font: ${FONTS.attribute}`;

      parts.push(
        `<text x="${x + PADDING}" y="${attrY - 4}" ` +
        `fill="${COLORS.text}" style="${textStyle}">` +
        `${escapeXml(text)}</text>`
      );
    }
  }

  // Separador entre atributos e metodos
  const separatorY = attrY + 4;
  parts.push(
    `<line x1="${x}" y1="${separatorY}" x2="${x + w}" y2="${separatorY}" ` +
    `stroke="${COLORS.classStroke}" stroke-width="1"/>`
  );

  // === SECAO DE METODOS ===
  let methodY = separatorY;

  if (cls.methods.length === 0) {
    // Espaco vazio
    methodY += LINE_HEIGHT;
  } else {
    for (const method of cls.methods) {
      methodY += LINE_HEIGHT;
      const text = formatMethod(method);

      let textStyle = method.isAbstract
        ? `font: ${FONTS.methodAbstract}`
        : `font: ${FONTS.method}`;

      if (method.isStatic) {
        textStyle += '; text-decoration: underline';
      }

      parts.push(
        `<text x="${x + PADDING}" y="${methodY - 4}" ` +
        `fill="${COLORS.text}" style="${textStyle}">` +
        `${escapeXml(text)}</text>`
      );
    }
  }

  return parts.join('\n    ');
}

/**
 * Retorna os atributos de marcador SVG para cada tipo de relacionamento.
 */
function getRelationshipMarkers(type) {
  switch (type) {
    case 'association':
      return { markerEnd: 'url(#arrow-open)', dashArray: null };
    case 'dependency':
      return { markerEnd: 'url(#arrow-open)', dashArray: '6,4' };
    case 'inheritance':
      return { markerEnd: 'url(#triangle-empty)', dashArray: null };
    case 'realization':
      return { markerEnd: 'url(#triangle-empty-dashed)', dashArray: '6,4' };
    case 'aggregation':
      return { markerStart: 'url(#diamond-empty)', dashArray: null };
    case 'composition':
      return { markerStart: 'url(#diamond-filled)', dashArray: null };
    default:
      return { markerEnd: 'url(#arrow-open)', dashArray: null };
  }
}

/**
 * Calcula um offset perpendicular para posicionar labels de multiplicidade
 * proximas das extremidades da linha, mas deslocadas para nao sobrepor.
 */
function calculateLabelOffset(source, target, distance) {
  const dx = target.x - source.x;
  const dy = target.y - source.y;
  const len = Math.sqrt(dx * dx + dy * dy);

  if (len < 0.001) return { x: source.x, y: source.y - 12 };

  // Ponto a 'distance' pixels do source ao longo da linha
  const px = source.x + (dx / len) * distance;
  const py = source.y + (dy / len) * distance;

  // Offset perpendicular para o label nao ficar em cima da linha
  const perpX = -(dy / len) * 14;
  const perpY = (dx / len) * 14;

  return { x: px + perpX, y: py + perpY };
}

/**
 * Renderiza uma linha de relacionamento com marcadores e labels.
 */
function renderRelationshipLine(line) {
  const parts = [];
  const markers = getRelationshipMarkers(line.type);

  // Linha principal
  let lineAttrs = `x1="${line.sourcePoint.x}" y1="${line.sourcePoint.y}" ` +
    `x2="${line.targetPoint.x}" y2="${line.targetPoint.y}" ` +
    `stroke="${COLORS.relationLine}" stroke-width="1.5"`;

  if (markers.dashArray) {
    lineAttrs += ` stroke-dasharray="${markers.dashArray}"`;
  }
  if (markers.markerEnd) {
    lineAttrs += ` marker-end="${markers.markerEnd}"`;
  }
  if (markers.markerStart) {
    lineAttrs += ` marker-start="${markers.markerStart}"`;
  }

  parts.push(`<line ${lineAttrs}/>`);

  // Label do relacionamento (no ponto medio)
  if (line.label) {
    parts.push(
      `<text x="${line.midPoint.x}" y="${line.midPoint.y - 8}" ` +
      `text-anchor="middle" fill="${COLORS.relationLabel}" ` +
      `style="font: ${FONTS.label}">` +
      `${escapeXml(line.label)}</text>`
    );
  }

  // Multiplicidade na origem (from)
  if (line.fromMultiplicity) {
    const pos = calculateLabelOffset(line.sourcePoint, line.targetPoint, 22);
    parts.push(
      `<text x="${pos.x}" y="${pos.y}" ` +
      `text-anchor="middle" fill="${COLORS.multiplicityText}" ` +
      `style="font: ${FONTS.multiplicity}">` +
      `${escapeXml(line.fromMultiplicity)}</text>`
    );
  }

  // Multiplicidade no destino (to)
  if (line.toMultiplicity) {
    const pos = calculateLabelOffset(line.targetPoint, line.sourcePoint, 22);
    parts.push(
      `<text x="${pos.x}" y="${pos.y}" ` +
      `text-anchor="middle" fill="${COLORS.multiplicityText}" ` +
      `style="font: ${FONTS.multiplicity}">` +
      `${escapeXml(line.toMultiplicity)}</text>`
    );
  }

  return parts.join('\n    ');
}

/**
 * Renderiza o titulo do diagrama.
 */
function renderTitle(title, width) {
  if (!title) return '';

  return `<text x="${width / 2}" y="30" text-anchor="middle" ` +
    `fill="${COLORS.text}" style="font: ${FONTS.title}">` +
    `${escapeXml(title)}</text>`;
}

/**
 * Gera o SVG completo do diagrama de classes.
 *
 * @param {object} model - Modelo parseado pelo model.js
 * @param {object} layout - Layout calculado pelo layout.js
 * @returns {string} String SVG completa
 */
function renderClassDiagram(model, layout) {
  if (!layout.classBoxes || layout.classBoxes.length === 0) {
    return renderEmptyDiagram();
  }

  const titleOffset = model.title ? 50 : 0;
  const totalWidth = layout.width + 40;
  const totalHeight = layout.height + titleOffset + 20;

  // Cria um mapa de classe por nome para acesso rapido
  const classMap = new Map();
  for (const cls of model.classes) {
    classMap.set(cls.name, cls);
  }

  // Cria um mapa de box por nome
  const boxMap = new Map();
  for (const box of layout.classBoxes) {
    boxMap.set(box.name, box);
  }

  // Monta SVG
  const svgParts = [];

  // Cabecalho SVG
  svgParts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" ` +
    `viewBox="0 0 ${totalWidth} ${totalHeight}" ` +
    `width="${totalWidth}" height="${totalHeight}">`
  );

  // Definicoes de marcadores
  svgParts.push(renderMarkerDefs());

  // Fundo
  svgParts.push(
    `  <rect width="100%" height="100%" fill="${COLORS.background}"/>`
  );

  // Titulo
  if (model.title) {
    svgParts.push(`  ${renderTitle(model.title, totalWidth)}`);
  }

  // Grupo principal com offset para titulo
  svgParts.push(`  <g transform="translate(20, ${titleOffset})">`);

  // Renderiza relacionamentos primeiro (ficam atras das caixas)
  svgParts.push('    <!-- Relacionamentos -->');
  for (const line of layout.relationshipLines) {
    svgParts.push(`    ${renderRelationshipLine(line)}`);
  }

  // Renderiza caixas de classe
  svgParts.push('    <!-- Classes -->');
  for (const box of layout.classBoxes) {
    const cls = classMap.get(box.name);
    if (cls) {
      svgParts.push(`    ${renderClassBox(cls, box)}`);
    }
  }

  svgParts.push('  </g>');
  svgParts.push('</svg>');

  return svgParts.join('\n');
}

/**
 * Renderiza um SVG vazio quando nao ha classes.
 */
function renderEmptyDiagram() {
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 200" width="400" height="200">',
    `  <rect width="100%" height="100%" fill="${COLORS.background}"/>`,
    `  <text x="200" y="100" text-anchor="middle" fill="#999999" `,
    `    style="font: 14px \'Segoe UI\', Arial, sans-serif">`,
    '    Nenhuma classe definida no diagrama',
    '  </text>',
    '</svg>'
  ].join('\n');
}

module.exports = {
  renderClassDiagram,
  renderClassBox,
  renderRelationshipLine,
  renderMarkerDefs,
  renderTitle,
  renderEmptyDiagram,
  escapeXml,
  COLORS,
  FONTS
};
