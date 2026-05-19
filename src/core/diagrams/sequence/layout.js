// layout.js - Calculo de layout para diagramas de sequencia UML
'use strict';

const { getLifelineIndexMap, getFragmentLifelines } = require('./model');

// --- Constantes de layout ---

/** Espacamento horizontal entre lifelines */
const LIFELINE_SPACING = 180;

/** Largura da caixa da lifeline (header e footer) */
const LIFELINE_BOX_WIDTH = 120;

/** Altura da caixa da lifeline */
const LIFELINE_BOX_HEIGHT = 36;

/** Espaco vertical entre o topo do diagrama e o header da lifeline */
const TOP_MARGIN = 60;

/** Margem esquerda do diagrama */
const LEFT_MARGIN = 60;

/** Espaco vertical entre o header e a primeira mensagem */
const HEADER_GAP = 30;

/** Espaco vertical que cada mensagem ocupa */
const MESSAGE_HEIGHT = 50;

/** Largura da caixa de ativacao */
const ACTIVATION_WIDTH = 12;

/** Padding em torno dos fragmentos */
const FRAGMENT_PADDING = 10;

/** Largura da etiqueta do fragmento */
const FRAGMENT_LABEL_WIDTH = 70;

/** Altura da etiqueta do fragmento */
const FRAGMENT_LABEL_HEIGHT = 20;

/** Espaco extra para self-messages (largura do loop) */
const SELF_MESSAGE_WIDTH = 40;

/** Altura do self-message (arco de ida e volta) */
const SELF_MESSAGE_HEIGHT = 30;

/** Margem inferior apos a ultima mensagem */
const BOTTOM_MARGIN = 50;

/**
 * Calcula o centro X de uma lifeline pelo indice.
 *
 * @param {number} index - Indice da lifeline
 * @returns {number} Coordenada X central
 */
function lifelineCenterX(index) {
  return LEFT_MARGIN + LIFELINE_BOX_WIDTH / 2 + index * LIFELINE_SPACING;
}

/**
 * Calcula o Y de uma mensagem pelo indice.
 *
 * @param {number} msgIndex - Indice da mensagem
 * @returns {number} Coordenada Y da mensagem
 */
function messageY(msgIndex) {
  return TOP_MARGIN + LIFELINE_BOX_HEIGHT + HEADER_GAP + msgIndex * MESSAGE_HEIGHT;
}

/**
 * Rastreia a profundidade de ativacao para cada lifeline em cada mensagem.
 * Retorna um array de objetos { lifelineId, startY, endY, depth } representando
 * cada barra de ativacao.
 *
 * Logica simplificada: uma chamada sync/async/create abre ativacao no destino,
 * e um return fecha a ativacao mais recente do remetente.
 *
 * @param {object} model - Modelo parseado
 * @returns {object[]} Array de barras de ativacao
 */
function computeActivations(model) {
  const activations = [];
  // Pilha de ativacao por lifeline: { startMsgIndex, depth }
  const stacks = new Map();

  for (const ll of model.lifelines) {
    stacks.set(ll.id, []);
  }

  for (let i = 0; i < model.messages.length; i++) {
    const msg = model.messages[i];
    const isSelf = msg.from === msg.to;

    if (msg.type === 'sync' || msg.type === 'async' || msg.type === 'create') {
      // Abre ativacao no destino
      const targetStack = stacks.get(msg.to);
      if (targetStack) {
        targetStack.push({ startMsgIndex: i, depth: targetStack.length });
      }

      // Self-message: abre tambem uma segunda ativacao (chamada reflexiva)
      if (isSelf && targetStack) {
        targetStack.push({ startMsgIndex: i, depth: targetStack.length });
      }
    }

    if (msg.type === 'return') {
      // Fecha ativacao no remetente (quem esta retornando)
      const sourceStack = stacks.get(msg.from);
      if (sourceStack && sourceStack.length > 0) {
        const act = sourceStack.pop();
        activations.push({
          lifelineId: msg.from,
          startY: messageY(act.startMsgIndex),
          endY: messageY(i) + MESSAGE_HEIGHT / 4,
          depth: act.depth
        });
      }
    }
  }

  // Fecha ativacoes restantes (sem return explicito)
  const lastMsgIndex = model.messages.length - 1;
  for (const [lifelineId, stack] of stacks.entries()) {
    while (stack.length > 0) {
      const act = stack.pop();
      activations.push({
        lifelineId,
        startY: messageY(act.startMsgIndex),
        endY: messageY(lastMsgIndex) + MESSAGE_HEIGHT / 2,
        depth: act.depth
      });
    }
  }

  return activations;
}

/**
 * Calcula as posicoes dos headers das lifelines.
 *
 * @param {object} model - Modelo parseado
 * @returns {object[]} Array de { id, name, kind, x, y, width, height, centerX }
 */
function computeLifelineHeaders(model) {
  return model.lifelines.map((ll, i) => {
    const cx = lifelineCenterX(i);
    return {
      id: ll.id,
      name: ll.name,
      kind: ll.kind,
      x: cx - LIFELINE_BOX_WIDTH / 2,
      y: TOP_MARGIN,
      width: LIFELINE_BOX_WIDTH,
      height: LIFELINE_BOX_HEIGHT,
      centerX: cx
    };
  });
}

/**
 * Calcula as linhas tracejadas verticais de cada lifeline.
 *
 * @param {object} model - Modelo parseado
 * @returns {object[]} Array de { id, x, y1, y2 }
 */
function computeLifelineLines(model) {
  const totalMessages = model.messages.length;
  const bottomY = messageY(totalMessages - 1) + MESSAGE_HEIGHT + BOTTOM_MARGIN / 2;

  return model.lifelines.map((ll, i) => {
    const cx = lifelineCenterX(i);
    return {
      id: ll.id,
      x: cx,
      y1: TOP_MARGIN + LIFELINE_BOX_HEIGHT,
      y2: bottomY
    };
  });
}

/**
 * Calcula as posicoes dos footer boxes (replicacao UML standard).
 *
 * @param {object} model - Modelo parseado
 * @returns {object[]} Array de { id, name, kind, x, y, width, height, centerX }
 */
function computeLifelineFooters(model) {
  const totalMessages = model.messages.length;
  const footerY = messageY(totalMessages - 1) + MESSAGE_HEIGHT + BOTTOM_MARGIN / 2;

  return model.lifelines.map((ll, i) => {
    const cx = lifelineCenterX(i);
    return {
      id: ll.id,
      name: ll.name,
      kind: ll.kind,
      x: cx - LIFELINE_BOX_WIDTH / 2,
      y: footerY,
      width: LIFELINE_BOX_WIDTH,
      height: LIFELINE_BOX_HEIGHT,
      centerX: cx
    };
  });
}

/**
 * Calcula o layout de cada mensagem (coordenadas de linha e label).
 *
 * @param {object} model - Modelo parseado
 * @returns {object[]} Array de mensagens com posicoes calculadas
 */
function computeMessages(model) {
  const indexMap = getLifelineIndexMap(model);

  return model.messages.map((msg, i) => {
    const fromIdx = indexMap.get(msg.from);
    const toIdx = indexMap.get(msg.to);

    if (fromIdx == null || toIdx == null) {
      return null;
    }

    const y = messageY(i);
    const isSelf = msg.from === msg.to;

    if (isSelf) {
      const cx = lifelineCenterX(fromIdx);
      return {
        ...msg,
        isSelf: true,
        x1: cx + ACTIVATION_WIDTH / 2,
        y1: y,
        // O loop sai para a direita e volta
        loopRight: cx + ACTIVATION_WIDTH / 2 + SELF_MESSAGE_WIDTH,
        y2: y + SELF_MESSAGE_HEIGHT,
        labelX: cx + ACTIVATION_WIDTH / 2 + SELF_MESSAGE_WIDTH / 2,
        labelY: y - 5
      };
    }

    const fromX = lifelineCenterX(fromIdx);
    const toX = lifelineCenterX(toIdx);

    // Ajusta para a borda da caixa de ativacao
    const direction = toIdx > fromIdx ? 1 : -1;
    const x1 = fromX + direction * (ACTIVATION_WIDTH / 2);
    const x2 = toX - direction * (ACTIVATION_WIDTH / 2);

    // Label acima da linha, centrado
    const labelX = (x1 + x2) / 2;
    const labelY = y - 8;

    return {
      ...msg,
      isSelf: false,
      x1,
      y1: y,
      x2,
      y2: y,
      labelX,
      labelY
    };
  }).filter(Boolean);
}

/**
 * Calcula o retangulo de cada fragmento.
 *
 * @param {object} model - Modelo parseado
 * @returns {object[]} Array de fragmentos com posicoes calculadas
 */
function computeFragments(model) {
  const indexMap = getLifelineIndexMap(model);

  return model.fragments.map((frag) => {
    // Determina quais lifelines participam do fragmento
    const participatingIds = getFragmentLifelines(model, frag);
    let minIdx = Infinity;
    let maxIdx = -Infinity;

    for (const id of participatingIds) {
      const idx = indexMap.get(id);
      if (idx != null) {
        minIdx = Math.min(minIdx, idx);
        maxIdx = Math.max(maxIdx, idx);
      }
    }

    // Fallback: se nao encontrou lifelines, usa todo o range
    if (minIdx === Infinity) {
      minIdx = 0;
      maxIdx = model.lifelines.length - 1;
    }

    const x = lifelineCenterX(minIdx) - LIFELINE_BOX_WIDTH / 2 - FRAGMENT_PADDING;
    const width = lifelineCenterX(maxIdx) - lifelineCenterX(minIdx) + LIFELINE_BOX_WIDTH + FRAGMENT_PADDING * 2;
    const y = messageY(frag.start) - FRAGMENT_PADDING - FRAGMENT_LABEL_HEIGHT;
    const endMsgY = messageY(frag.end) + MESSAGE_HEIGHT / 2;
    const height = endMsgY - y + FRAGMENT_PADDING;

    const result = {
      type: frag.type,
      label: frag.label,
      x,
      y,
      width,
      height,
      // Posicao da etiqueta no canto superior esquerdo
      tagX: x,
      tagY: y,
      tagWidth: FRAGMENT_LABEL_WIDTH,
      tagHeight: FRAGMENT_LABEL_HEIGHT
    };

    // Linha "else" para fragmentos alt
    if (frag.type === 'alt' && frag.elseStart != null) {
      result.elseLabel = frag.elseLabel || '';
      result.elseY = messageY(frag.elseStart) - FRAGMENT_PADDING;
    }

    return result;
  });
}

/**
 * Calcula o tamanho total do diagrama (viewBox).
 *
 * @param {object} model - Modelo parseado
 * @returns {{ width: number, height: number }} Dimensoes do diagrama
 */
function computeViewBox(model) {
  const lifelineCount = model.lifelines.length;
  const msgCount = model.messages.length;

  const width = LEFT_MARGIN * 2 + (lifelineCount - 1) * LIFELINE_SPACING + LIFELINE_BOX_WIDTH + SELF_MESSAGE_WIDTH;
  const height = messageY(Math.max(0, msgCount - 1)) + MESSAGE_HEIGHT + BOTTOM_MARGIN + LIFELINE_BOX_HEIGHT + 20;

  return { width, height };
}

/**
 * Gera o layout completo do diagrama de sequencia.
 *
 * @param {object} model - Modelo parseado (saida de parseSequenceDiagram)
 * @returns {object} Layout completo com todas as posicoes calculadas
 */
function computeLayout(model) {
  return {
    title: model.title,
    viewBox: computeViewBox(model),
    lifelineHeaders: computeLifelineHeaders(model),
    lifelineLines: computeLifelineLines(model),
    lifelineFooters: computeLifelineFooters(model),
    activations: computeActivations(model),
    messages: computeMessages(model),
    fragments: computeFragments(model)
  };
}

module.exports = {
  computeLayout,
  computeActivations,
  computeLifelineHeaders,
  computeLifelineLines,
  computeLifelineFooters,
  computeMessages,
  computeFragments,
  computeViewBox,
  lifelineCenterX,
  messageY,
  // Constantes exportadas para uso externo
  LIFELINE_SPACING,
  LIFELINE_BOX_WIDTH,
  LIFELINE_BOX_HEIGHT,
  TOP_MARGIN,
  LEFT_MARGIN,
  HEADER_GAP,
  MESSAGE_HEIGHT,
  ACTIVATION_WIDTH,
  FRAGMENT_PADDING,
  SELF_MESSAGE_WIDTH,
  SELF_MESSAGE_HEIGHT,
  BOTTOM_MARGIN
};
