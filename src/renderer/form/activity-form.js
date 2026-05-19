'use strict';

class ActivityForm {
  constructor() {
    this.container = null;
    this.onChange = null;
    this._nodeDatalist = null;
    this._nodeCountEl = null;
    this._edgeCountEl = null;
    this._swimCountEl = null;
  }

  build(container) {
    this.container = container;
    container.innerHTML = '';

    container.appendChild(this._createField('Título', 'form-title', 'text', 'Nome do diagrama'));

    // Datalist de IDs de nós (autocomplete em arestas)
    this._nodeDatalist = document.createElement('datalist');
    this._nodeDatalist.id = 'act-node-dl';
    container.appendChild(this._nodeDatalist);

    // ── Nós ───────────────────────────────────────────────
    const nodesHeader = document.createElement('div');
    nodesHeader.className = 'form-section';
    nodesHeader.innerHTML = `
      <div class="form-section-title">
        <span>Nós</span>
        <span class="form-section-count"></span>
      </div>`;
    container.appendChild(nodesHeader);
    this._nodeCountEl = nodesHeader.querySelector('.form-section-count');

    this.nodesContainer = document.createElement('div');
    container.appendChild(this.nodesContainer);

    const addNodeBtn = document.createElement('button');
    addNodeBtn.type = 'button';
    addNodeBtn.className = 'btn-add';
    addNodeBtn.textContent = '+ Adicionar Nó';
    addNodeBtn.addEventListener('click', () => { this._addNodeRow(); this._fireChange(); });
    container.appendChild(addNodeBtn);

    // ── Arestas ───────────────────────────────────────────
    const edgesHeader = document.createElement('div');
    edgesHeader.className = 'form-section';
    edgesHeader.style.marginTop = '12px';
    edgesHeader.innerHTML = `
      <div class="form-section-title">
        <span>Arestas</span>
        <span class="form-section-count"></span>
      </div>`;
    container.appendChild(edgesHeader);
    this._edgeCountEl = edgesHeader.querySelector('.form-section-count');

    this.edgesContainer = document.createElement('div');
    container.appendChild(this.edgesContainer);

    const addEdgeBtn = document.createElement('button');
    addEdgeBtn.type = 'button';
    addEdgeBtn.className = 'btn-add';
    addEdgeBtn.textContent = '+ Adicionar Aresta';
    addEdgeBtn.addEventListener('click', () => { this._addEdgeRow(); this._fireChange(); });
    container.appendChild(addEdgeBtn);

    // ── Swimlanes ─────────────────────────────────────────
    const swimHeader = document.createElement('div');
    swimHeader.className = 'form-section';
    swimHeader.style.marginTop = '12px';
    swimHeader.innerHTML = `
      <div class="form-section-title">
        <span>Swimlanes <small style="font-weight:normal;text-transform:none;letter-spacing:0">(opcional)</small></span>
        <span class="form-section-count"></span>
      </div>`;
    container.appendChild(swimHeader);
    this._swimCountEl = swimHeader.querySelector('.form-section-count');

    this.swimContainer = document.createElement('div');
    container.appendChild(this.swimContainer);

    const addSwimBtn = document.createElement('button');
    addSwimBtn.type = 'button';
    addSwimBtn.className = 'btn-add';
    addSwimBtn.textContent = '+ Adicionar Swimlane';
    addSwimBtn.addEventListener('click', () => { this._addSwimRow(); this._fireChange(); });
    container.appendChild(addSwimBtn);

    this._updateEmptyState(this.nodesContainer, 'Nenhum nó. Adicione um nó inicial para começar.');
    this._updateEmptyState(this.edgesContainer, 'Nenhuma aresta ainda.');
  }

  _createField(label, id, type, placeholder) {
    const div = document.createElement('div');
    div.className = 'form-field';
    const lbl = document.createElement('label');
    lbl.textContent = label;
    lbl.setAttribute('for', id);
    const input = document.createElement('input');
    input.type = type || 'text';
    input.id = id;
    input.placeholder = placeholder || '';
    input.addEventListener('input', () => this._fireChange());
    div.appendChild(lbl);
    div.appendChild(input);
    return div;
  }

  _addNodeRow(data) {
    const row = document.createElement('div');
    row.className = 'form-sub-item';

    const id = document.createElement('input');
    id.type = 'text';
    id.placeholder = 'ID';
    id.style.flex = '0 0 50px';
    id.value = data ? data.id : '';
    id.addEventListener('input', () => {
      this._updateNodeDatalist();
      this._fireChange();
    });

    const type = document.createElement('select');
    type.title = 'Tipo do nó';
    type.style.width = '75px';
    ['initial', 'action', 'decision', 'fork', 'join', 'final'].forEach(v => {
      const opt = document.createElement('option');
      opt.value = v;
      opt.textContent = v;
      type.appendChild(opt);
    });
    type.value = data ? data.type : 'action';
    type.addEventListener('change', () => this._fireChange());

    const label = document.createElement('input');
    label.type = 'text';
    label.placeholder = 'Label';
    label.value = data && data.label ? data.label : '';
    label.addEventListener('input', () => this._fireChange());

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'btn-remove';
    removeBtn.textContent = '×';
    removeBtn.addEventListener('click', () => {
      row.remove();
      this._updateNodeDatalist();
      this._updateCount(this._nodeCountEl, this.nodesContainer, '.form-sub-item');
      this._updateEmptyState(this.nodesContainer, 'Nenhum nó. Adicione um nó inicial para começar.');
      this._fireChange();
    });

    row.appendChild(id);
    row.appendChild(type);
    row.appendChild(label);
    row.appendChild(removeBtn);
    this.nodesContainer.appendChild(row);

    this._updateNodeDatalist();
    this._updateCount(this._nodeCountEl, this.nodesContainer, '.form-sub-item');
    this._updateEmptyState(this.nodesContainer, 'Nenhum nó. Adicione um nó inicial para começar.');
  }

  _addEdgeRow(data) {
    const row = document.createElement('div');
    row.className = 'form-sub-item';

    const from = document.createElement('input');
    from.type = 'text';
    from.placeholder = 'De (ID)';
    from.setAttribute('list', 'act-node-dl');
    from.value = data ? data.from : '';
    from.addEventListener('input', () => this._fireChange());

    const arrow = document.createElement('span');
    arrow.textContent = '→';
    arrow.style.color = 'var(--text-muted)';
    arrow.style.fontSize = '11px';
    arrow.style.flexShrink = '0';

    const to = document.createElement('input');
    to.type = 'text';
    to.placeholder = 'Para (ID)';
    to.setAttribute('list', 'act-node-dl');
    to.value = data ? data.to : '';
    to.addEventListener('input', () => this._fireChange());

    const label = document.createElement('input');
    label.type = 'text';
    label.placeholder = 'Label';
    label.style.flex = '0 0 55px';
    label.value = data && data.label ? data.label : '';
    label.addEventListener('input', () => this._fireChange());

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'btn-remove';
    removeBtn.textContent = '×';
    removeBtn.addEventListener('click', () => {
      row.remove();
      this._updateCount(this._edgeCountEl, this.edgesContainer, '.form-sub-item');
      this._updateEmptyState(this.edgesContainer, 'Nenhuma aresta ainda.');
      this._fireChange();
    });

    row.appendChild(from);
    row.appendChild(arrow);
    row.appendChild(to);
    row.appendChild(label);
    row.appendChild(removeBtn);
    this.edgesContainer.appendChild(row);

    this._updateCount(this._edgeCountEl, this.edgesContainer, '.form-sub-item');
    this._updateEmptyState(this.edgesContainer, 'Nenhuma aresta ainda.');
  }

  _addSwimRow(data) {
    const row = document.createElement('div');
    row.className = 'form-sub-item';

    const name = document.createElement('input');
    name.type = 'text';
    name.placeholder = 'Nome';
    name.value = data ? data.name : '';
    name.addEventListener('input', () => this._fireChange());

    const nodes = document.createElement('input');
    nodes.type = 'text';
    nodes.placeholder = 'IDs separados por vírgula';
    nodes.title = 'IDs dos nós pertencentes a este swimlane';
    nodes.value = data && data.nodes ? data.nodes.join(', ') : '';
    nodes.addEventListener('input', () => this._fireChange());

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'btn-remove';
    removeBtn.textContent = '×';
    removeBtn.addEventListener('click', () => {
      row.remove();
      this._updateCount(this._swimCountEl, this.swimContainer, '.form-sub-item');
      this._fireChange();
    });

    row.appendChild(name);
    row.appendChild(nodes);
    row.appendChild(removeBtn);
    this.swimContainer.appendChild(row);

    this._updateCount(this._swimCountEl, this.swimContainer, '.form-sub-item');
  }

  // ── Helpers ─────────────────────────────────────────────

  _updateNodeDatalist() {
    if (!this._nodeDatalist) return;
    this._nodeDatalist.innerHTML = '';
    this.nodesContainer.querySelectorAll('.form-sub-item').forEach(row => {
      const idInput = row.querySelectorAll('input')[0];
      if (idInput && idInput.value.trim()) {
        const opt = document.createElement('option');
        opt.value = idInput.value.trim();
        const labelInput = row.querySelectorAll('input')[1];
        if (labelInput && labelInput.value.trim()) opt.label = labelInput.value.trim();
        this._nodeDatalist.appendChild(opt);
      }
    });
  }

  _updateCount(el, container, selector) {
    if (!el) return;
    const n = container.querySelectorAll(selector).length;
    el.textContent = n > 0 ? n : '';
  }

  _updateEmptyState(container, msg) {
    const hasItems = container.querySelector('.form-card, .form-sub-item') !== null;
    let hint = container.querySelector('.form-empty-hint');
    if (!hasItems) {
      if (!hint) {
        hint = document.createElement('div');
        hint.className = 'form-empty-hint';
        hint.textContent = msg;
        container.appendChild(hint);
      }
    } else if (hint) {
      hint.remove();
    }
  }

  _fireChange() {
    if (this.onChange) this.onChange();
  }

  // ── Serialização ────────────────────────────────────────

  toJson() {
    const title = this.container.querySelector('#form-title');
    const data = {
      type: 'activity',
      title: title ? title.value : '',
      nodes: [],
      edges: [],
      swimlanes: []
    };

    this.nodesContainer.querySelectorAll('.form-sub-item').forEach(row => {
      const inputs = row.querySelectorAll('input');
      const sel = row.querySelector('select');
      const id = inputs[0] ? inputs[0].value.trim() : '';
      if (id) {
        const node = { id, type: sel ? sel.value : 'action' };
        const lbl = inputs[1] ? inputs[1].value.trim() : '';
        if (lbl) node.label = lbl;
        data.nodes.push(node);
      }
    });

    this.edgesContainer.querySelectorAll('.form-sub-item').forEach(row => {
      const inputs = row.querySelectorAll('input');
      const from = inputs[0] ? inputs[0].value.trim() : '';
      const to = inputs[1] ? inputs[1].value.trim() : '';
      if (from && to) {
        const edge = { from, to };
        const lbl = inputs[2] ? inputs[2].value.trim() : '';
        if (lbl) edge.label = lbl;
        data.edges.push(edge);
      }
    });

    this.swimContainer.querySelectorAll('.form-sub-item').forEach(row => {
      const inputs = row.querySelectorAll('input');
      const name = inputs[0] ? inputs[0].value.trim() : '';
      if (name) {
        data.swimlanes.push({
          name,
          nodes: inputs[1] ? inputs[1].value.split(',').map(s => s.trim()).filter(Boolean) : []
        });
      }
    });

    if (data.swimlanes.length === 0) delete data.swimlanes;

    return JSON.stringify(data, null, 2);
  }

  fromJson(data) {
    const title = this.container.querySelector('#form-title');
    if (title) title.value = data.title || '';

    this.nodesContainer.innerHTML = '';
    if (data.nodes) data.nodes.forEach(n => this._addNodeRow(n));

    this.edgesContainer.innerHTML = '';
    if (data.edges) data.edges.forEach(e => this._addEdgeRow(e));

    this.swimContainer.innerHTML = '';
    if (data.swimlanes) data.swimlanes.forEach(s => this._addSwimRow(s));

    this._updateNodeDatalist();
    this._updateCount(this._nodeCountEl, this.nodesContainer, '.form-sub-item');
    this._updateCount(this._edgeCountEl, this.edgesContainer, '.form-sub-item');
    this._updateCount(this._swimCountEl, this.swimContainer, '.form-sub-item');
    this._updateEmptyState(this.nodesContainer, 'Nenhum nó. Adicione um nó inicial para começar.');
    this._updateEmptyState(this.edgesContainer, 'Nenhuma aresta ainda.');
  }
}

module.exports = { ActivityForm };
