// layout.js - Algoritmo de auto-layout para diagramas de classe UML
'use strict';

// Constantes de layout
const CHAR_WIDTH = 8;          // Largura aproximada por caractere (monospace)
const LINE_HEIGHT = 20;        // Altura de cada linha de texto
const HEADER_HEIGHT = 40;      // Altura da secao de nome da classe
const STEREOTYPE_EXTRA = 20;   // Altura extra para estereotipo
const MIN_WIDTH = 160;         // Largura minima de uma classe
const PADDING = 16;            // Padding interno horizontal
const GAP_X = 80;              // Espaco horizontal entre classes
const GAP_Y = 80;              // Espaco vertical entre classes
const SECTION_SEPARATOR = 1;   // Altura da linha separadora

/**
 * Formata a string de exibicao de um atributo.
 */
function formatAttribute(attr) {
  const staticPrefix = attr.isStatic ? '$' : '';
  const typeStr = attr.type ? `: ${attr.type}` : '';
  return `${attr.visibility} ${staticPrefix}${attr.name}${typeStr}`;
}

/**
 * Formata a string de exibicao de um metodo.
 */
function formatMethod(method) {
  const staticPrefix = method.isStatic ? '$' : '';
  const params = method.params
    .map(p => p.type ? `${p.name}: ${p.type}` : p.name)
    .join(', ');
  const returnStr = method.return && method.return !== 'void'
    ? `: ${method.return}`
    : '';
  return `${method.visibility} ${staticPrefix}${method.name}(${params})${returnStr}`;
}

/**
 * Calcula a largura necessaria para uma classe com base nos textos mais longos.
 */
function calculateClassWidth(cls) {
  const lines = [];

  // Nome da classe (com estereotipo se houver)
  lines.push(cls.name);
  if (cls.stereotype) {
    lines.push(`<<${cls.stereotype}>>`);
  }

  // Atributos
  for (const attr of cls.attributes) {
    lines.push(formatAttribute(attr));
  }

  // Metodos
  for (const method of cls.methods) {
    lines.push(formatMethod(method));
  }

  const maxLineLength = lines.reduce((max, line) => Math.max(max, line.length), 0);
  const calculatedWidth = maxLineLength * CHAR_WIDTH + PADDING * 2;

  return Math.max(MIN_WIDTH, calculatedWidth);
}

/**
 * Calcula a altura necessaria para uma classe.
 */
function calculateClassHeight(cls) {
  let height = HEADER_HEIGHT;

  // Altura extra para estereotipo
  if (cls.stereotype) {
    height += STEREOTYPE_EXTRA;
  }

  // Secao de atributos (minimo 1 linha vazia se nao houver atributos)
  const attrLines = Math.max(cls.attributes.length, 1);
  height += attrLines * LINE_HEIGHT + SECTION_SEPARATOR;

  // Secao de metodos (minimo 1 linha vazia se nao houver metodos)
  const methodLines = Math.max(cls.methods.length, 1);
  height += methodLines * LINE_HEIGHT + SECTION_SEPARATOR;

  // Padding inferior
  height += PADDING / 2;

  return height;
}

/**
 * Constroi um mapa de conexoes entre classes baseado nos relacionamentos.
 * Retorna um Map onde cada classe aponta para um Set de classes conectadas.
 */
function buildConnectionMap(model) {
  const connections = new Map();

  for (const cls of model.classes) {
    connections.set(cls.name, new Set());
  }

  for (const rel of model.relationships) {
    if (connections.has(rel.from) && connections.has(rel.to)) {
      connections.get(rel.from).add(rel.to);
      connections.get(rel.to).add(rel.from);
    }
  }

  return connections;
}

/**
 * Determina a hierarquia de heranca para posicionamento vertical.
 * Retorna um Map de classe -> nivel (0 = raiz, niveis maiores = mais abaixo).
 */
function buildHierarchyLevels(model) {
  const levels = new Map();
  const childToParent = new Map();

  // Mapeia heranca: filho -> pais
  for (const rel of model.relationships) {
    if (rel.type === 'inheritance' || rel.type === 'realization') {
      const parents = childToParent.get(rel.from) || [];
      parents.push(rel.to);
      childToParent.set(rel.from, parents);
    }
  }

  // Identifica raizes (classes que nao herdam de ninguem, mas sao herdadas)
  const allClasses = new Set(model.classes.map(c => c.name));
  const children = new Set(childToParent.keys());
  const parentClasses = new Set();
  for (const parents of childToParent.values()) {
    for (const p of parents) {
      parentClasses.add(p);
    }
  }

  // Atribui nivel 0 para raizes de heranca, 1+ para filhos
  function assignLevel(className, level) {
    const current = levels.get(className);
    if (current === undefined || level < current) {
      levels.set(className, level);
    }
  }

  // BFS para atribuir niveis
  const roots = [...parentClasses].filter(p => !children.has(p));

  // Se nao houver heranca, todas sao nivel 0
  if (roots.length === 0) {
    for (const cls of allClasses) {
      levels.set(cls, 0);
    }
    return levels;
  }

  // Atribui nivel 0 para raizes
  for (const root of roots) {
    assignLevel(root, 0);
  }

  // Propaga niveis para filhos
  const visited = new Set();
  const queue = [...roots];
  while (queue.length > 0) {
    const current = queue.shift();
    if (visited.has(current)) continue;
    visited.add(current);

    const currentLevel = levels.get(current) || 0;

    // Encontra filhos deste no
    for (const [child, parents] of childToParent.entries()) {
      if (parents.includes(current)) {
        assignLevel(child, currentLevel + 1);
        if (!visited.has(child)) {
          queue.push(child);
        }
      }
    }
  }

  // Classes sem heranca recebem nivel 0
  for (const cls of allClasses) {
    if (!levels.has(cls)) {
      levels.set(cls, 0);
    }
  }

  return levels;
}

/**
 * Ordena classes por nivel hierarquico e conexoes para melhor posicionamento.
 */
function sortClassesByHierarchy(model, levels, connections) {
  const sorted = [...model.classes].sort((a, b) => {
    const levelA = levels.get(a.name) || 0;
    const levelB = levels.get(b.name) || 0;

    // Primeiro, ordena por nivel (pais antes de filhos)
    if (levelA !== levelB) return levelA - levelB;

    // Depois, por numero de conexoes (mais conectados primeiro)
    const connA = connections.get(a.name) ? connections.get(a.name).size : 0;
    const connB = connections.get(b.name) ? connections.get(b.name).size : 0;
    if (connA !== connB) return connB - connA;

    // Por ultimo, alfabeticamente
    return a.name.localeCompare(b.name);
  });

  return sorted;
}

/**
 * Calcula o ponto de conexao (ancora) de um relacionamento em uma classe.
 * Retorna o ponto mais proximo da borda da classe na direcao do alvo.
 */
function calculateConnectionPoint(sourceBox, targetBox) {
  const sx = sourceBox.x + sourceBox.width / 2;
  const sy = sourceBox.y + sourceBox.height / 2;
  const tx = targetBox.x + targetBox.width / 2;
  const ty = targetBox.y + targetBox.height / 2;

  const dx = tx - sx;
  const dy = ty - sy;

  // Calcula intersecao com a borda do retangulo fonte
  const hw = sourceBox.width / 2;
  const hh = sourceBox.height / 2;

  let px, py;

  if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) {
    // Classes sobrepostas, conecta pelo topo
    return { x: sx, y: sourceBox.y };
  }

  // Testa intersecao com cada lado
  const ratioX = Math.abs(dx) > 0.001 ? hw / Math.abs(dx) : Infinity;
  const ratioY = Math.abs(dy) > 0.001 ? hh / Math.abs(dy) : Infinity;

  if (ratioX < ratioY) {
    // Intersecao com lado esquerdo ou direito
    px = sx + (dx > 0 ? hw : -hw);
    py = sy + dy * ratioX;
  } else {
    // Intersecao com lado superior ou inferior
    px = sx + dx * ratioY;
    py = sy + (dy > 0 ? hh : -hh);
  }

  return { x: px, y: py };
}

/**
 * Executa o algoritmo de layout completo.
 * Posiciona as classes em um grid hierarquico e calcula as conexoes.
 *
 * @param {object} model - Modelo parseado pelo model.js
 * @returns {object} Layout com classBoxes e relationshipLines
 */
function calculateLayout(model) {
  if (!model.classes || model.classes.length === 0) {
    return {
      classBoxes: [],
      relationshipLines: [],
      width: 0,
      height: 0
    };
  }

  const connections = buildConnectionMap(model);
  const levels = buildHierarchyLevels(model);
  const sortedClasses = sortClassesByHierarchy(model, levels, connections);

  // Calcula dimensoes de cada classe
  const dimensions = new Map();
  for (const cls of sortedClasses) {
    dimensions.set(cls.name, {
      width: calculateClassWidth(cls),
      height: calculateClassHeight(cls)
    });
  }

  // Agrupa classes por nivel hierarquico
  const levelGroups = new Map();
  for (const cls of sortedClasses) {
    const level = levels.get(cls.name) || 0;
    if (!levelGroups.has(level)) {
      levelGroups.set(level, []);
    }
    levelGroups.get(level).push(cls);
  }

  // Posiciona classes nivel por nivel
  const classBoxes = new Map();
  let currentY = GAP_Y;
  const sortedLevels = [...levelGroups.keys()].sort((a, b) => a - b);

  for (const level of sortedLevels) {
    const classesInLevel = levelGroups.get(level);
    let currentX = GAP_X;
    let maxHeight = 0;

    // Calcula largura total do nivel para centralizar
    for (const cls of classesInLevel) {
      const dim = dimensions.get(cls.name);
      const box = {
        name: cls.name,
        x: currentX,
        y: currentY,
        width: dim.width,
        height: dim.height,
        // Informacoes das secoes internas
        headerHeight: HEADER_HEIGHT + (cls.stereotype ? STEREOTYPE_EXTRA : 0),
        attributeCount: cls.attributes.length,
        methodCount: cls.methods.length
      };

      classBoxes.set(cls.name, box);

      currentX += dim.width + GAP_X;
      maxHeight = Math.max(maxHeight, dim.height);
    }

    currentY += maxHeight + GAP_Y;
  }

  // Calcula linhas dos relacionamentos
  const relationshipLines = model.relationships.map(rel => {
    const sourceBox = classBoxes.get(rel.from);
    const targetBox = classBoxes.get(rel.to);

    if (!sourceBox || !targetBox) {
      return null;
    }

    const sourcePoint = calculateConnectionPoint(sourceBox, targetBox);
    const targetPoint = calculateConnectionPoint(targetBox, sourceBox);

    // Calcula ponto medio para label
    const midX = (sourcePoint.x + targetPoint.x) / 2;
    const midY = (sourcePoint.y + targetPoint.y) / 2;

    return {
      type: rel.type,
      from: rel.from,
      to: rel.to,
      label: rel.label,
      fromMultiplicity: rel.fromMultiplicity,
      toMultiplicity: rel.toMultiplicity,
      sourcePoint,
      targetPoint,
      midPoint: { x: midX, y: midY }
    };
  }).filter(Boolean);

  // Calcula dimensoes totais do diagrama
  let maxX = 0;
  let maxY = 0;
  for (const box of classBoxes.values()) {
    maxX = Math.max(maxX, box.x + box.width);
    maxY = Math.max(maxY, box.y + box.height);
  }

  return {
    classBoxes: [...classBoxes.values()],
    relationshipLines,
    width: maxX + GAP_X,
    height: maxY + GAP_Y
  };
}

module.exports = {
  calculateLayout,
  calculateClassWidth,
  calculateClassHeight,
  calculateConnectionPoint,
  buildConnectionMap,
  buildHierarchyLevels,
  formatAttribute,
  formatMethod,
  CHAR_WIDTH,
  LINE_HEIGHT,
  HEADER_HEIGHT,
  STEREOTYPE_EXTRA,
  MIN_WIDTH,
  PADDING,
  GAP_X,
  GAP_Y
};
