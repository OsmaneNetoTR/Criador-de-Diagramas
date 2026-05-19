'use strict';

class ComponentForm {
  constructor() {
    this.container = null;
    this.onChange = null;
    this._compDatalist = null;
    this._compCountEl = null;
    this._connCountEl = null;
  }

  build(container) {
    this.container = container;
    container.innerHTML = '';

    container.appendChild(this._createField('Título', 'form-title', 'text', 'Nome do diagrama'));

    // Datalist de nomes de componentes (autocomplete em conexões)
    this._compDatalist = document.createElement('datalist');
    this._compDatalist.id = 'comp-names-dl';
    container.appendChild(this._compDatalist);

    // ── Componentes ───────────────────────────────────────
    const compHeader = document.createElement('div');
    compHeader.className = 'form-section';
    compHeader.innerHTML = `
      <div class="form-section-title">
        <span>Componentes</span>
        <span class="form-section-count"></span>
      </div>`;
    container.appendChild(compHeader);
    this._compCountEl = compHeader.querySelector('.form-section-count');

    this.compsContainer = document.createElement('div');
    container.appendChild(this.compsContainer);

    const addCompBtn = document.createElement('button');
    addCompBtn.type = 'button';
    addCompBtn.className = 'btn-add';
    addCompBtn.textContent = '+ Adicionar Componente';
    addCompBtn.addEventListener('click', () => { this._addComponentCard(); this._fireChange(); });
    container.appendChild(addCompBtn);

    // ── Conexões ──────────────────────────────────────────
    const connHeader = document.createElement('div');
    connHeader.className = 'form-section';
    connHeader.style.marginTop = '12px';
    connHeader.innerHTML = `
      <div class="form-section-title">
        <span>Conexões</span>
        <span class="form-section-count"></span>
      </div>`;
    container.appendChild(connHeader);
    this._connCountEl = connHeader.querySelector('.form-section-count');

    this.connsContainer = document.createElement('div');
    container.appendChild(this.connsContainer);

    const addConnBtn = document.createElement('button');
    addConnBtn.type = 'button';
    addConnBtn.className = 'btn-add';
    addConnBtn.textContent = '+ Adicionar Conexão';
    addConnBtn.addEventListener('click', () => { this._addConnectionCard(); this._fireChange(); });
    container.appendChild(addConnBtn);

    this._updateEmptyState(this.compsContainer, 'Nenhum componente. Clique em + para adicionar.');
    this._updateEmptyState(this.connsContainer, 'Nenhuma conexão ainda.');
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

  _addComponentCard(data) {
    const card = document.createElement('div');
    card.className = 'form-card';

    const header = document.createElement('div');
    header.className = 'form-card-header';
    const titleSpan = document.createElement('span');
    titleSpan.className = 'form-card-title';
    titleSpan.textContent = (data && data.name) ? data.name : 'Novo Componente';
    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'btn-remove';
    removeBtn.textContent = '×';
    removeBtn.addEventListener('click', () => {
      card.remove();
      this._updateCompDatalist();
      this._updateCount(this._compCountEl, this.compsContainer, '.form-card');
      this._updateEmptyState(this.compsContainer, 'Nenhum componente. Clique em + para adicionar.');
      this._fireChange();
    });
    header.appendChild(titleSpan);
    header.appendChild(removeBtn);
    card.appendChild(header);

    const nameField = this._createInlineField('Nome', 'text', data ? data.name : '');
    const nameInput = nameField.querySelector('input');
    nameInput.addEventListener('input', () => {
      titleSpan.textContent = nameInput.value.trim() || 'Novo Componente';
      this._updateCompDatalist();
    });
    card.appendChild(nameField);

    const providedSection = this._createInterfaceSection('Interfaces Fornecidas',
      data && data.interfaces ? data.interfaces.provided : [],
      () => this._fireChange()
    );
    card.appendChild(providedSection);

    const requiredSection = this._createInterfaceSection('Interfaces Requeridas',
      data && data.interfaces ? data.interfaces.required : [],
      () => this._fireChange()
    );
    card.appendChild(requiredSection);

    card._getData = () => {
      const name = nameField.querySelector('input').value.trim();
      if (!name) return null;
      return {
        name,
        interfaces: {
          provided: this._getInterfaceList(providedSection),
          required: this._getInterfaceList(requiredSection)
        }
      };
    };

    this.compsContainer.appendChild(card);
    this._updateCompDatalist();
    this._updateCount(this._compCountEl, this.compsContainer, '.form-card');
    this._updateEmptyState(this.compsContainer, 'Nenhum componente. Clique em + para adicionar.');
  }

  _createInterfaceSection(title, items, onChangeCallback) {
    const section = document.createElement('div');
    section.className = 'form-sub-section';

    const header = document.createElement('div');
    header.className = 'form-sub-title';
    header.innerHTML = `<span>${title}</span>`;
    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'btn-remove';
    addBtn.textContent = '+';
    addBtn.style.color = 'var(--accent)';
    addBtn.style.fontSize = '14px';
    addBtn.title = `Adicionar interface`;
    addBtn.addEventListener('click', () => {
      this._addInterfaceRow(list, '');
      onChangeCallback();
    });
    header.appendChild(addBtn);
    section.appendChild(header);

    const list = document.createElement('div');
    list.className = 'sub-list';
    section.appendChild(list);

    if (items) items.forEach(item => this._addInterfaceRow(list, item));

    return section;
  }

  _addInterfaceRow(container, value) {
    const row = document.createElement('div');
    row.className = 'form-sub-item';

    const input = document.createElement('input');
    input.type = 'text';
    input.placeholder = 'Nome da interface';
    input.value = value || '';
    input.addEventListener('input', () => this._fireChange());

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'btn-remove';
    removeBtn.textContent = '×';
    removeBtn.addEventListener('click', () => { row.remove(); this._fireChange(); });

    row.appendChild(input);
    row.appendChild(removeBtn);
    container.appendChild(row);
  }

  _getInterfaceList(section) {
    const list = [];
    section.querySelectorAll('.form-sub-item input').forEach(input => {
      if (input.value.trim()) list.push(input.value.trim());
    });
    return list;
  }

  _addConnectionCard(data) {
    const card = document.createElement('div');
    card.className = 'form-card';

    const header = document.createElement('div');
    header.className = 'form-card-header';
    const titleSpan = document.createElement('span');
    titleSpan.className = 'form-card-title';
    titleSpan.textContent = (data && data.from && data.to)
      ? `${data.from} → ${data.to}`
      : 'Nova Conexão';
    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'btn-remove';
    removeBtn.textContent = '×';
    removeBtn.addEventListener('click', () => {
      card.remove();
      this._updateCount(this._connCountEl, this.connsContainer, '.form-card');
      this._updateEmptyState(this.connsContainer, 'Nenhuma conexão ainda.');
      this._fireChange();
    });
    header.appendChild(titleSpan);
    header.appendChild(removeBtn);
    card.appendChild(header);

    const fromField = this._createInlineField('De', 'text', data ? data.from : '');
    fromField.querySelector('input').setAttribute('list', 'comp-names-dl');
    card.appendChild(fromField);

    const ifField = this._createInlineField('Via Interface', 'text', data ? data.interface : '');
    card.appendChild(ifField);

    const toField = this._createInlineField('Para', 'text', data ? data.to : '');
    toField.querySelector('input').setAttribute('list', 'comp-names-dl');
    card.appendChild(toField);

    // Título dinâmico
    const updateTitle = () => {
      const f = fromField.querySelector('input').value.trim();
      const t = toField.querySelector('input').value.trim();
      titleSpan.textContent = f && t ? `${f} → ${t}` : 'Nova Conexão';
    };
    fromField.querySelector('input').addEventListener('input', updateTitle);
    toField.querySelector('input').addEventListener('input', updateTitle);

    card._getData = () => {
      const from = fromField.querySelector('input').value.trim();
      const iface = ifField.querySelector('input').value.trim();
      const to = toField.querySelector('input').value.trim();
      if (!from || !to) return null;
      return { from, interface: iface, to };
    };

    this.connsContainer.appendChild(card);
    this._updateCount(this._connCountEl, this.connsContainer, '.form-card');
    this._updateEmptyState(this.connsContainer, 'Nenhuma conexão ainda.');
  }

  _createInlineField(label, type, value) {
    const div = document.createElement('div');
    div.className = 'form-field';
    const lbl = document.createElement('label');
    lbl.textContent = label;
    const input = document.createElement('input');
    input.type = type || 'text';
    input.value = value || '';
    input.placeholder = label;
    input.addEventListener('input', () => this._fireChange());
    div.appendChild(lbl);
    div.appendChild(input);
    return div;
  }

  // ── Helpers ─────────────────────────────────────────────

  _updateCompDatalist() {
    if (!this._compDatalist) return;
    this._compDatalist.innerHTML = '';
    this.compsContainer.querySelectorAll('.form-card').forEach(card => {
      const nameInput = card.querySelector('.form-field input');
      if (nameInput && nameInput.value.trim()) {
        const opt = document.createElement('option');
        opt.value = nameInput.value.trim();
        this._compDatalist.appendChild(opt);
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
      type: 'component',
      title: title ? title.value : '',
      components: [],
      connections: []
    };

    this.compsContainer.querySelectorAll('.form-card').forEach(card => {
      if (card._getData) {
        const comp = card._getData();
        if (comp) data.components.push(comp);
      }
    });

    this.connsContainer.querySelectorAll('.form-card').forEach(card => {
      if (card._getData) {
        const conn = card._getData();
        if (conn) data.connections.push(conn);
      }
    });

    return JSON.stringify(data, null, 2);
  }

  fromJson(data) {
    const title = this.container.querySelector('#form-title');
    if (title) title.value = data.title || '';

    this.compsContainer.innerHTML = '';
    if (data.components) data.components.forEach(c => this._addComponentCard(c));

    this.connsContainer.innerHTML = '';
    if (data.connections) data.connections.forEach(c => this._addConnectionCard(c));

    this._updateCompDatalist();
    this._updateCount(this._compCountEl, this.compsContainer, '.form-card');
    this._updateCount(this._connCountEl, this.connsContainer, '.form-card');
    this._updateEmptyState(this.compsContainer, 'Nenhum componente. Clique em + para adicionar.');
    this._updateEmptyState(this.connsContainer, 'Nenhuma conexão ainda.');
  }
}

module.exports = { ComponentForm };
