// renderer.js - Motor de renderizacao SVG para diagramas de componente UML
'use strict';

var layout = require('./layout');
var LOLLIPOP_RADIUS = layout.LOLLIPOP_RADIUS;
var SOCKET_RADIUS = layout.SOCKET_RADIUS;
var COMPONENT_ICON_SIZE = layout.COMPONENT_ICON_SIZE;
var PADDING = layout.PADDING;

// Cores e estilos
var COLORS = {
  componentFill: '#E3F2FD',
  componentStroke: '#333333',
  headerFill: '#BBDEFB',
  interfaceStroke: '#1565C0',
  interfaceFill: '#FFFFFF',
  connectorStroke: '#444444',
  connectorLabel: '#555555',
  packageFill: '#FAFAFA',
  packageStroke: '#666666',
  packageHeaderFill: '#EEEEEE',
  text: '#222222',
  stereotypeText: '#666666',
  interfaceLabelText: '#1565C0',
  iconFill: '#E3F2FD',
  iconStroke: '#333333',
  background: '#FFFFFF'
};

var FONTS = {
  componentName: 'bold 13px "Segoe UI", "Liberation Sans", Arial, sans-serif',
  stereotype: '11px "Segoe UI", "Liberation Sans", Arial, sans-serif',
  interfaceLabel: '10px "Segoe UI", "Liberation Sans", Arial, sans-serif',
  connectorLabel: '11px "Segoe UI", "Liberation Sans", Arial, sans-serif',
  packageName: 'bold 13px "Segoe UI", "Liberation Sans", Arial, sans-serif',
  title: 'bold 18px "Segoe UI", "Liberation Sans", Arial, sans-serif'
};

/**
 * Escapa caracteres especiais para uso em XML/SVG.
 *
 * @param {string} str - String original
 * @returns {string} String escapada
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
 * Gera as definicoes SVG (markers e symbols).
 *
 * @returns {string} Bloco <defs> do SVG
 */
function renderDefs() {
  return '<defs>'
    // Icone de componente UML (retangulo com duas tabs)
    + '<symbol id="component-icon" viewBox="0 0 20 20">'
    + '<rect x="4" y="2" width="14" height="16" fill="' + COLORS.iconFill + '" '
    + 'stroke="' + COLORS.iconStroke + '" stroke-width="1.5" rx="1"/>'
    + '<rect x="0" y="5" width="8" height="4" fill="' + COLORS.iconFill + '" '
    + 'stroke="' + COLORS.iconStroke + '" stroke-width="1" rx="0.5"/>'
    + '<rect x="0" y="12" width="8" height="4" fill="' + COLORS.iconFill + '" '
    + 'stroke="' + COLORS.iconStroke + '" stroke-width="1" rx="0.5"/>'
    + '</symbol>'
    + '</defs>';
}

/**
 * Renderiza o icone de componente UML (retangulo pequeno com duas tabs laterais).
 * Posicionado no canto superior direito do componente.
 *
 * @param {number} x - Posicao X (canto superior direito do componente)
 * @param {number} y - Posicao Y (topo do componente)
 * @returns {string} SVG do icone
 */
function renderComponentIcon(x, y) {
  var iconX = x - COMPONENT_ICON_SIZE - 6;
  var iconY = y + 4;

  return '<use href="#component-icon" x="' + iconX + '" y="' + iconY
    + '" width="' + COMPONENT_ICON_SIZE + '" height="' + COMPONENT_ICON_SIZE + '"/>';
}

/**
 * Renderiza a caixa de um componente UML.
 *
 * @param {object} comp - Componente do modelo
 * @param {object} box - Box do layout {x, y, width, height}
 * @returns {string} SVG do componente
 */
function renderComponentBox(comp, box) {
  var parts = [];
  var x = box.x;
  var y = box.y;
  var w = box.width;
  var h = box.height;

  // Retangulo principal do componente
  parts.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" '
    + 'fill="' + COLORS.componentFill + '" stroke="' + COLORS.componentStroke + '" '
    + 'stroke-width="2" rx="2" ry="2"/>');

  // Icone de componente UML no canto superior direito
  parts.push(renderComponentIcon(x + w, y));

  // Texto do estereotipo (guillemets) acima do nome
  var textY = y + h / 2;
  if (comp.stereotype) {
    textY = y + h / 2 - 8;
    parts.push('<text x="' + (x + w / 2) + '" y="' + textY + '" text-anchor="middle" '
      + 'fill="' + COLORS.stereotypeText + '" style="font: ' + FONTS.stereotype + '">'
      + escapeXml('«' + comp.stereotype + '»')
      + '</text>');
    textY += 16;
  }

  // Nome do componente centralizado
  parts.push('<text x="' + (x + w / 2) + '" y="' + textY + '" text-anchor="middle" '
    + 'fill="' + COLORS.text + '" style="font: ' + FONTS.componentName + '">'
    + escapeXml(comp.name)
    + '</text>');

  return parts.join('\n    ');
}

/**
 * Renderiza uma interface provided (lollipop): linha + circulo.
 * O lollipop sai do lado direito do componente.
 *
 * @param {object} iface - Dados da interface {name, attachX, attachY, tipX, tipY}
 * @returns {string} SVG da interface provided
 */
function renderProvidedInterface(iface) {
  var parts = [];

  // Linha do componente ate o circulo
  parts.push('<line x1="' + iface.attachX + '" y1="' + iface.attachY + '" '
    + 'x2="' + iface.tipX + '" y2="' + iface.tipY + '" '
    + 'stroke="' + COLORS.interfaceStroke + '" stroke-width="1.5"/>');

  // Circulo (lollipop)
  parts.push('<circle cx="' + iface.tipX + '" cy="' + iface.tipY + '" r="' + LOLLIPOP_RADIUS + '" '
    + 'fill="' + COLORS.interfaceFill + '" stroke="' + COLORS.interfaceStroke + '" stroke-width="1.5"/>');

  // Label abaixo do lollipop
  parts.push('<text x="' + iface.tipX + '" y="' + (iface.tipY + LOLLIPOP_RADIUS + 12) + '" '
    + 'text-anchor="middle" fill="' + COLORS.interfaceLabelText + '" '
    + 'style="font: ' + FONTS.interfaceLabel + '">'
    + escapeXml(iface.name)
    + '</text>');

  return parts.join('\n    ');
}

/**
 * Renderiza uma interface required (socket): linha + arco semicircular.
 * O socket sai do lado esquerdo do componente.
 *
 * @param {object} iface - Dados da interface {name, attachX, attachY, tipX, tipY}
 * @returns {string} SVG da interface required
 */
function renderRequiredInterface(iface) {
  var parts = [];

  // Linha do componente ate o arco
  parts.push('<line x1="' + iface.attachX + '" y1="' + iface.attachY + '" '
    + 'x2="' + (iface.tipX + SOCKET_RADIUS) + '" y2="' + iface.tipY + '" '
    + 'stroke="' + COLORS.interfaceStroke + '" stroke-width="1.5"/>');

  // Arco semicircular (socket) - meia lua aberta para a esquerda
  // Desenhado como path: arco de 180 graus
  var arcX = iface.tipX + SOCKET_RADIUS;
  var arcTopY = iface.tipY - SOCKET_RADIUS;
  var arcBottomY = iface.tipY + SOCKET_RADIUS;

  parts.push('<path d="M ' + arcX + ' ' + arcTopY
    + ' A ' + SOCKET_RADIUS + ' ' + SOCKET_RADIUS + ' 0 0 0 '
    + arcX + ' ' + arcBottomY + '" '
    + 'fill="none" stroke="' + COLORS.interfaceStroke + '" stroke-width="1.5"/>');

  // Label abaixo do socket
  parts.push('<text x="' + iface.tipX + '" y="' + (iface.tipY + SOCKET_RADIUS + 12) + '" '
    + 'text-anchor="middle" fill="' + COLORS.interfaceLabelText + '" '
    + 'style="font: ' + FONTS.interfaceLabel + '">'
    + escapeXml(iface.name)
    + '</text>');

  return parts.join('\n    ');
}

/**
 * Renderiza uma linha de conexao entre interfaces (socket -> lollipop).
 *
 * @param {object} line - Dados da conexao {x1, y1, x2, y2, label}
 * @returns {string} SVG da conexao
 */
function renderConnectorLine(line) {
  var parts = [];

  // Linha do conector
  parts.push('<line x1="' + line.x1 + '" y1="' + line.y1 + '" '
    + 'x2="' + line.x2 + '" y2="' + line.y2 + '" '
    + 'stroke="' + COLORS.connectorStroke + '" stroke-width="1.5"/>');

  // Label no ponto medio
  if (line.label) {
    var midX = (line.x1 + line.x2) / 2;
    var midY = (line.y1 + line.y2) / 2;

    // Fundo branco para legibilidade
    var labelWidth = line.label.length * 7 + 10;
    parts.push('<rect x="' + (midX - labelWidth / 2) + '" y="' + (midY - 10) + '" '
      + 'width="' + labelWidth + '" height="16" '
      + 'fill="' + COLORS.background + '" opacity="0.9" rx="2"/>');

    parts.push('<text x="' + midX + '" y="' + (midY + 2) + '" text-anchor="middle" '
      + 'fill="' + COLORS.connectorLabel + '" style="font: ' + FONTS.connectorLabel + '">'
      + escapeXml(line.label)
      + '</text>');
  }

  return parts.join('\n    ');
}

/**
 * Renderiza um pacote UML: retangulo com tab no canto superior esquerdo.
 *
 * @param {object} pkg - Dados do pacote {name, x, y, width, height, tabWidth, tabHeight}
 * @returns {string} SVG do pacote
 */
function renderPackageBox(pkg) {
  var parts = [];

  // Tab do pacote (retangulo menor no topo-esquerdo)
  parts.push('<rect x="' + pkg.x + '" y="' + pkg.y + '" '
    + 'width="' + pkg.tabWidth + '" height="' + pkg.tabHeight + '" '
    + 'fill="' + COLORS.packageHeaderFill + '" stroke="' + COLORS.packageStroke + '" '
    + 'stroke-width="1.5" rx="2" ry="2"/>');

  // Nome do pacote na tab
  parts.push('<text x="' + (pkg.x + pkg.tabWidth / 2) + '" y="' + (pkg.y + pkg.tabHeight / 2 + 4) + '" '
    + 'text-anchor="middle" fill="' + COLORS.text + '" '
    + 'style="font: ' + FONTS.packageName + '">'
    + escapeXml(pkg.name)
    + '</text>');

  // Corpo do pacote (retangulo principal abaixo da tab)
  var bodyY = pkg.y + pkg.tabHeight;
  var bodyHeight = pkg.height - pkg.tabHeight;

  parts.push('<rect x="' + pkg.x + '" y="' + bodyY + '" '
    + 'width="' + pkg.width + '" height="' + bodyHeight + '" '
    + 'fill="' + COLORS.packageFill + '" stroke="' + COLORS.packageStroke + '" '
    + 'stroke-width="1.5" rx="2" ry="2"/>');

  return parts.join('\n    ');
}

/**
 * Renderiza o titulo do diagrama.
 *
 * @param {string} title - Titulo do diagrama
 * @param {number} width - Largura total do SVG
 * @returns {string} SVG do titulo ou string vazia
 */
function renderTitle(title, width) {
  if (!title) return '';

  return '<text x="' + (width / 2) + '" y="30" text-anchor="middle" '
    + 'fill="' + COLORS.text + '" style="font: ' + FONTS.title + '">'
    + escapeXml(title)
    + '</text>';
}

/**
 * Gera o SVG completo do diagrama de componentes.
 *
 * @param {object} model - Modelo parseado pelo model.js
 * @param {object} diagramLayout - Layout calculado pelo layout.js
 * @returns {string} String SVG completa
 */
function renderComponentDiagram(model, diagramLayout) {
  if (!diagramLayout.componentBoxes || diagramLayout.componentBoxes.length === 0) {
    return renderEmptyDiagram();
  }

  var titleOffset = model.title ? 50 : 0;
  var totalWidth = diagramLayout.width + 40;
  var totalHeight = diagramLayout.height + titleOffset + 20;

  // Mapa de componente por nome para acesso rapido
  var compMap = new Map();
  for (var i = 0; i < model.components.length; i++) {
    compMap.set(model.components[i].name, model.components[i]);
  }

  // Mapa de box por nome
  var boxMap = new Map();
  for (var b = 0; b < diagramLayout.componentBoxes.length; b++) {
    var box = diagramLayout.componentBoxes[b];
    boxMap.set(box.name, box);
  }

  var svgParts = [];

  // Cabecalho SVG
  svgParts.push('<svg xmlns="http://www.w3.org/2000/svg" '
    + 'viewBox="0 0 ' + totalWidth + ' ' + totalHeight + '" '
    + 'width="' + totalWidth + '" height="' + totalHeight + '">');

  // Definicoes (markers, symbols)
  svgParts.push(renderDefs());

  // Fundo
  svgParts.push('  <rect width="100%" height="100%" fill="' + COLORS.background + '"/>');

  // Titulo
  if (model.title) {
    svgParts.push('  ' + renderTitle(model.title, totalWidth));
  }

  // Grupo principal com offset para titulo
  svgParts.push('  <g transform="translate(20, ' + titleOffset + ')">');

  // Pacotes (renderizados primeiro, ficam atras)
  if (diagramLayout.packageBoxes.length > 0) {
    svgParts.push('    <!-- Pacotes -->');
    for (var p = 0; p < diagramLayout.packageBoxes.length; p++) {
      svgParts.push('    ' + renderPackageBox(diagramLayout.packageBoxes[p]));
    }
  }

  // Conectores (renderizados antes dos componentes para ficarem atras)
  if (diagramLayout.connectorLines.length > 0) {
    svgParts.push('    <!-- Conectores -->');
    for (var cn = 0; cn < diagramLayout.connectorLines.length; cn++) {
      svgParts.push('    ' + renderConnectorLine(diagramLayout.connectorLines[cn]));
    }
  }

  // Componentes
  svgParts.push('    <!-- Componentes -->');
  for (var c = 0; c < diagramLayout.componentBoxes.length; c++) {
    var compBox = diagramLayout.componentBoxes[c];
    var comp = compMap.get(compBox.name);
    if (comp) {
      svgParts.push('    ' + renderComponentBox(comp, compBox));
    }
  }

  // Interfaces provided (lollipops)
  if (diagramLayout.providedInterfaces.length > 0) {
    svgParts.push('    <!-- Interfaces Provided (lollipop) -->');
    for (var pi = 0; pi < diagramLayout.providedInterfaces.length; pi++) {
      svgParts.push('    ' + renderProvidedInterface(diagramLayout.providedInterfaces[pi]));
    }
  }

  // Interfaces required (sockets)
  if (diagramLayout.requiredInterfaces.length > 0) {
    svgParts.push('    <!-- Interfaces Required (socket) -->');
    for (var ri = 0; ri < diagramLayout.requiredInterfaces.length; ri++) {
      svgParts.push('    ' + renderRequiredInterface(diagramLayout.requiredInterfaces[ri]));
    }
  }

  svgParts.push('  </g>');
  svgParts.push('</svg>');

  return svgParts.join('\n');
}

/**
 * Renderiza um SVG vazio quando nao ha componentes.
 *
 * @returns {string} SVG de diagrama vazio
 */
function renderEmptyDiagram() {
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 200" width="400" height="200">',
    '  <rect width="100%" height="100%" fill="' + COLORS.background + '"/>',
    '  <text x="200" y="100" text-anchor="middle" fill="#999999" ',
    '    style="font: 14px \'Segoe UI\', Arial, sans-serif">',
    '    Nenhum componente definido no diagrama',
    '  </text>',
    '</svg>'
  ].join('\n');
}

module.exports = {
  renderComponentDiagram,
  renderComponentBox,
  renderProvidedInterface,
  renderRequiredInterface,
  renderConnectorLine,
  renderPackageBox,
  renderDefs,
  renderTitle,
  renderEmptyDiagram,
  escapeXml,
  COLORS,
  FONTS
};
