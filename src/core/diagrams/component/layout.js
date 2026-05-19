// layout.js - Algoritmo de auto-layout para diagramas de componente UML
'use strict';

// Constantes de layout
var COMP_WIDTH = 180;              // Largura base do componente
var COMP_HEIGHT = 80;              // Altura base do componente
var INTERFACE_LINE_HEIGHT = 16;    // Altura extra por interface listada
var GAP_X = 100;                   // Espaco horizontal entre componentes
var GAP_Y = 100;                   // Espaco vertical entre linhas
var COLS_PER_ROW = 3;              // Componentes por linha
var PADDING = 20;                  // Padding geral do diagrama
var LOLLIPOP_RADIUS = 6;          // Raio do circulo da interface provided
var LOLLIPOP_LINE = 30;           // Comprimento da linha da interface provided
var SOCKET_RADIUS = 8;            // Raio do arco da interface required
var SOCKET_LINE = 22;             // Comprimento da linha da interface required
var PACKAGE_PADDING = 30;         // Padding interno do pacote
var PACKAGE_HEADER_HEIGHT = 30;   // Altura do header (tab) do pacote
var PACKAGE_TAB_WIDTH = 80;       // Largura da tab do pacote
var PACKAGE_TAB_HEIGHT = 20;      // Altura da tab do pacote
var CHAR_WIDTH = 7;               // Largura aproximada por caractere
var COMPONENT_ICON_SIZE = 16;     // Tamanho do icone de componente

/**
 * Calcula a altura do componente levando em conta o numero de interfaces.
 *
 * @param {object} comp - Componente parseado
 * @returns {number} Altura calculada
 */
function calculateComponentHeight(comp) {
  var maxInterfaces = Math.max(
    comp.interfaces.provided.length,
    comp.interfaces.required.length
  );
  var interfaceExtra = maxInterfaces > 1 ? (maxInterfaces - 1) * INTERFACE_LINE_HEIGHT : 0;
  return Math.max(COMP_HEIGHT, COMP_HEIGHT + interfaceExtra);
}

/**
 * Calcula a largura do componente baseada no nome e estereotipo.
 *
 * @param {object} comp - Componente parseado
 * @returns {number} Largura calculada
 */
function calculateComponentWidth(comp) {
  var nameWidth = comp.name.length * CHAR_WIDTH + 40; // 40 para icone + padding
  var stereoWidth = comp.stereotype
    ? (comp.stereotype.length + 4) * CHAR_WIDTH + 20 // +4 para guillemets
    : 0;
  return Math.max(COMP_WIDTH, nameWidth, stereoWidth);
}

/**
 * Distribui posicoes das interfaces provided (lado direito) do componente.
 * Retorna array de {name, x, y} para cada interface lollipop.
 *
 * @param {object} comp - Componente parseado
 * @param {object} box - Box do componente {x, y, width, height}
 * @returns {object[]} Posicoes das interfaces provided
 */
function layoutProvidedInterfaces(comp, box) {
  var interfaces = comp.interfaces.provided;
  if (interfaces.length === 0) return [];

  var totalHeight = (interfaces.length - 1) * INTERFACE_LINE_HEIGHT;
  var startY = box.y + (box.height - totalHeight) / 2;

  return interfaces.map(function (name, i) {
    return {
      name: name,
      // Ponto de conexao com o componente (borda direita)
      attachX: box.x + box.width,
      attachY: startY + i * INTERFACE_LINE_HEIGHT,
      // Ponta do lollipop (circulo)
      tipX: box.x + box.width + LOLLIPOP_LINE,
      tipY: startY + i * INTERFACE_LINE_HEIGHT,
      side: 'right'
    };
  });
}

/**
 * Distribui posicoes das interfaces required (lado esquerdo) do componente.
 * Retorna array de {name, x, y} para cada interface socket.
 *
 * @param {object} comp - Componente parseado
 * @param {object} box - Box do componente {x, y, width, height}
 * @returns {object[]} Posicoes das interfaces required
 */
function layoutRequiredInterfaces(comp, box) {
  var interfaces = comp.interfaces.required;
  if (interfaces.length === 0) return [];

  var totalHeight = (interfaces.length - 1) * INTERFACE_LINE_HEIGHT;
  var startY = box.y + (box.height - totalHeight) / 2;

  return interfaces.map(function (name, i) {
    return {
      name: name,
      // Ponto de conexao com o componente (borda esquerda)
      attachX: box.x,
      attachY: startY + i * INTERFACE_LINE_HEIGHT,
      // Ponta do socket (arco)
      tipX: box.x - SOCKET_LINE,
      tipY: startY + i * INTERFACE_LINE_HEIGHT,
      side: 'left'
    };
  });
}

/**
 * Calcula o layout de componentes sem pacotes (arranjo em grid simples).
 *
 * @param {object[]} components - Array de componentes
 * @param {number} startX - Posicao X inicial
 * @param {number} startY - Posicao Y inicial
 * @returns {object} Map de nome -> box e dimensoes totais
 */
function layoutComponentsInGrid(components, startX, startY) {
  var boxes = new Map();
  var currentX = startX;
  var currentY = startY;
  var maxRowHeight = 0;
  var maxX = startX;
  var col = 0;

  for (var i = 0; i < components.length; i++) {
    var comp = components[i];
    var w = calculateComponentWidth(comp);
    var h = calculateComponentHeight(comp);

    // Espaco extra lateral para interfaces
    var leftExtra = comp.interfaces.required.length > 0 ? SOCKET_LINE + SOCKET_RADIUS + 10 : 0;
    var rightExtra = comp.interfaces.provided.length > 0 ? LOLLIPOP_LINE + LOLLIPOP_RADIUS + 10 : 0;

    var box = {
      name: comp.name,
      x: currentX + leftExtra,
      y: currentY,
      width: w,
      height: h
    };

    boxes.set(comp.name, box);

    var totalCellWidth = leftExtra + w + rightExtra + GAP_X;
    currentX += totalCellWidth;
    maxX = Math.max(maxX, currentX);
    maxRowHeight = Math.max(maxRowHeight, h);
    col++;

    if (col >= COLS_PER_ROW) {
      col = 0;
      currentX = startX;
      currentY += maxRowHeight + GAP_Y;
      maxRowHeight = 0;
    }
  }

  // Altura final
  var maxY = currentY + maxRowHeight;

  return {
    boxes: boxes,
    width: maxX,
    height: maxY
  };
}

/**
 * Agrupa componentes por pacote. Componentes sem pacote ficam em grupo separado.
 *
 * @param {object} model - Modelo parseado
 * @returns {object} Mapa de pacote -> componentes e componentes soltos
 */
function groupComponentsByPackage(model) {
  var packagedComponents = new Set();
  var packageMap = new Map();

  for (var p = 0; p < model.packages.length; p++) {
    var pkg = model.packages[p];
    var comps = [];
    for (var c = 0; c < pkg.components.length; c++) {
      var compName = pkg.components[c];
      // Encontra o componente no modelo
      for (var m = 0; m < model.components.length; m++) {
        if (model.components[m].name === compName) {
          comps.push(model.components[m]);
          packagedComponents.add(compName);
          break;
        }
      }
    }
    packageMap.set(pkg.name, comps);
  }

  // Componentes soltos (sem pacote)
  var loose = [];
  for (var i = 0; i < model.components.length; i++) {
    if (!packagedComponents.has(model.components[i].name)) {
      loose.push(model.components[i]);
    }
  }

  return {
    packageMap: packageMap,
    looseComponents: loose
  };
}

/**
 * Encontra o par de interfaces para uma conexao: o lollipop (provided) e o socket (required).
 * Retorna as coordenadas de conexao ou null se nao encontrar.
 *
 * @param {object} conn - Conexao do modelo
 * @param {Map} providedPositions - Mapa de "componentName:interfaceName" -> posicao
 * @param {Map} requiredPositions - Mapa de "componentName:interfaceName" -> posicao
 * @param {Map} componentBoxes - Mapa de nome -> box do componente
 * @returns {object|null} Linha do conector
 */
function resolveConnectorLine(conn, providedPositions, requiredPositions, componentBoxes) {
  var fromBox = componentBoxes.get(conn.from);
  var toBox = componentBoxes.get(conn.to);

  if (!fromBox || !toBox) return null;

  // Se a conexao especifica uma interface, procura o match exato
  if (conn.interface) {
    var provKey = conn.to + ':' + conn.interface;
    var reqKey = conn.from + ':' + conn.interface;
    var provPos = providedPositions.get(provKey);
    var reqPos = requiredPositions.get(reqKey);

    if (provPos && reqPos) {
      return {
        from: conn.from,
        to: conn.to,
        label: conn.label || conn.interface,
        x1: reqPos.tipX,
        y1: reqPos.tipY,
        x2: provPos.tipX,
        y2: provPos.tipY
      };
    }

    // Se so tem provided, conecta do centro da borda esquerda do from
    if (provPos) {
      return {
        from: conn.from,
        to: conn.to,
        label: conn.label || conn.interface,
        x1: fromBox.x + fromBox.width,
        y1: fromBox.y + fromBox.height / 2,
        x2: provPos.tipX,
        y2: provPos.tipY
      };
    }

    // Se so tem required, conecta ao centro da borda direita do to
    if (reqPos) {
      return {
        from: conn.from,
        to: conn.to,
        label: conn.label || conn.interface,
        x1: reqPos.tipX,
        y1: reqPos.tipY,
        x2: toBox.x,
        y2: toBox.y + toBox.height / 2
      };
    }
  }

  // Fallback: conecta centro a centro
  return {
    from: conn.from,
    to: conn.to,
    label: conn.label || null,
    x1: fromBox.x + fromBox.width,
    y1: fromBox.y + fromBox.height / 2,
    x2: toBox.x,
    y2: toBox.y + toBox.height / 2
  };
}

/**
 * Executa o algoritmo de layout completo para diagrama de componentes.
 * Posiciona componentes, interfaces, pacotes e calcula conectores.
 *
 * @param {object} model - Modelo parseado pelo model.js
 * @returns {object} Layout completo com componentBoxes, interfaces, connectors, packages, width, height
 */
function calculateLayout(model) {
  if (!model.components || model.components.length === 0) {
    return {
      componentBoxes: [],
      providedInterfaces: [],
      requiredInterfaces: [],
      connectorLines: [],
      packageBoxes: [],
      width: 0,
      height: 0
    };
  }

  var groups = groupComponentsByPackage(model);
  var allBoxes = new Map();
  var allProvided = [];
  var allRequired = [];
  var packageBoxes = [];

  var currentY = PADDING;
  var globalMaxWidth = 0;

  // Layout de pacotes
  var packageNames = [];
  groups.packageMap.forEach(function (comps, pkgName) {
    packageNames.push(pkgName);
  });

  for (var p = 0; p < packageNames.length; p++) {
    var pkgName = packageNames[p];
    var pkgComps = groups.packageMap.get(pkgName);

    if (pkgComps.length === 0) continue;

    var pkgStartX = PADDING + PACKAGE_PADDING;
    var pkgStartY = currentY + PACKAGE_HEADER_HEIGHT + PACKAGE_TAB_HEIGHT + PACKAGE_PADDING;

    var gridResult = layoutComponentsInGrid(pkgComps, pkgStartX, pkgStartY);

    // Copia boxes para mapa global
    gridResult.boxes.forEach(function (box, name) {
      allBoxes.set(name, box);
    });

    // Calcula interfaces para cada componente do pacote
    for (var c = 0; c < pkgComps.length; c++) {
      var comp = pkgComps[c];
      var box = gridResult.boxes.get(comp.name);
      if (box) {
        var prov = layoutProvidedInterfaces(comp, box);
        var req = layoutRequiredInterfaces(comp, box);
        allProvided.push.apply(allProvided, prov);
        allRequired.push.apply(allRequired, req);
      }
    }

    var pkgWidth = Math.max(gridResult.width + PACKAGE_PADDING - PADDING, 300);
    var pkgHeight = gridResult.height - currentY - PACKAGE_HEADER_HEIGHT - PACKAGE_TAB_HEIGHT + PACKAGE_PADDING * 2;

    packageBoxes.push({
      name: pkgName,
      x: PADDING,
      y: currentY,
      width: pkgWidth,
      height: pkgHeight + PACKAGE_HEADER_HEIGHT + PACKAGE_TAB_HEIGHT,
      tabWidth: Math.max(PACKAGE_TAB_WIDTH, pkgName.length * CHAR_WIDTH + 20),
      tabHeight: PACKAGE_TAB_HEIGHT
    });

    currentY += pkgHeight + PACKAGE_HEADER_HEIGHT + PACKAGE_TAB_HEIGHT + GAP_Y;
    globalMaxWidth = Math.max(globalMaxWidth, PADDING + pkgWidth + PADDING);
  }

  // Layout de componentes soltos
  if (groups.looseComponents.length > 0) {
    var looseResult = layoutComponentsInGrid(groups.looseComponents, PADDING, currentY);

    looseResult.boxes.forEach(function (box, name) {
      allBoxes.set(name, box);
    });

    for (var l = 0; l < groups.looseComponents.length; l++) {
      var looseComp = groups.looseComponents[l];
      var looseBox = looseResult.boxes.get(looseComp.name);
      if (looseBox) {
        var looseProv = layoutProvidedInterfaces(looseComp, looseBox);
        var looseReq = layoutRequiredInterfaces(looseComp, looseBox);
        allProvided.push.apply(allProvided, looseProv);
        allRequired.push.apply(allRequired, looseReq);
      }
    }

    currentY = looseResult.height;
    globalMaxWidth = Math.max(globalMaxWidth, looseResult.width + PADDING);
  }

  // Indexa posicoes de interfaces para resolucao de conectores
  var providedPositions = new Map();
  var requiredPositions = new Map();

  // Mapeia por "componentName:interfaceName"
  allBoxes.forEach(function (box, compName) {
    for (var i = 0; i < allProvided.length; i++) {
      var prov = allProvided[i];
      // Verifica se esta interface pertence a este componente pela posicao
      if (prov.attachX === box.x + box.width &&
          prov.attachY >= box.y && prov.attachY <= box.y + box.height) {
        providedPositions.set(compName + ':' + prov.name, prov);
      }
    }
    for (var j = 0; j < allRequired.length; j++) {
      var req = allRequired[j];
      if (req.attachX === box.x &&
          req.attachY >= box.y && req.attachY <= box.y + box.height) {
        requiredPositions.set(compName + ':' + req.name, req);
      }
    }
  });

  // Calcula linhas de conectores
  var connectorLines = [];
  for (var cn = 0; cn < model.connections.length; cn++) {
    var line = resolveConnectorLine(
      model.connections[cn],
      providedPositions,
      requiredPositions,
      allBoxes
    );
    if (line) {
      connectorLines.push(line);
    }
  }

  // Dimensoes totais
  var totalWidth = globalMaxWidth + PADDING;
  var totalHeight = currentY + PADDING;

  // Ajusta considerando interfaces que se projetam para fora
  allBoxes.forEach(function (box) {
    totalWidth = Math.max(totalWidth, box.x + box.width + LOLLIPOP_LINE + LOLLIPOP_RADIUS + PADDING);
    totalHeight = Math.max(totalHeight, box.y + box.height + PADDING);
  });

  return {
    componentBoxes: Array.from(allBoxes.values()),
    providedInterfaces: allProvided,
    requiredInterfaces: allRequired,
    connectorLines: connectorLines,
    packageBoxes: packageBoxes,
    width: totalWidth,
    height: totalHeight
  };
}

module.exports = {
  calculateLayout,
  calculateComponentHeight,
  calculateComponentWidth,
  layoutProvidedInterfaces,
  layoutRequiredInterfaces,
  layoutComponentsInGrid,
  groupComponentsByPackage,
  resolveConnectorLine,
  COMP_WIDTH,
  COMP_HEIGHT,
  GAP_X,
  GAP_Y,
  COLS_PER_ROW,
  PADDING,
  LOLLIPOP_RADIUS,
  LOLLIPOP_LINE,
  SOCKET_RADIUS,
  SOCKET_LINE,
  PACKAGE_PADDING,
  PACKAGE_HEADER_HEIGHT,
  COMPONENT_ICON_SIZE
};
