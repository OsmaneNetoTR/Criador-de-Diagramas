'use strict';

class UsecaseForm {
  constructor() {
    this.container = null;
    this.onChange = null;
    this._actorDatalist = null;
    this._ucDatalist = null;
    this._actorCountEl = null;
    this._ucCountEl = null;
    this._relCountEl = null;
  }

  build(container) {
    this.container = container;
    container.innerHTML = '';

    container.appendChild(this._createField('Título', 'form-title', 'text', 'Nome do diagrama'));
    container.appendChild(this._createField('Sistema', 'form-system', 'text', 'Nome do sistema'));

    // Datalists para autocomplete
    this._actorDatalist = document.createElement('datalist');
    this._actorDatalist.id = 'uc-actor-dl';
    container.appendChild(this._actorDatalist);

    this._ucDatalist = document.createElement('datalist');
    this._ucDatalist.id = 'uc-usecase-dl';
    container.appendChild(this._ucDatalist);

    // ── Atores ────────────────────────────────────────────
    const actorsHeader = document.createElement('div');
    actorsHeader.className = 'form-section';
    actorsHeader.innerHTML = `
      <div class="form-section-title">
        <span>Atores</span>
        <span class="form-section-count"></span>
      </div>`;
    container.appendChild(actorsHeader);
    this._actorCountEl = actorsHeader.querySelector('.form-section-count');

    this.actorsContainer = document.createElement('div');
    container.appendChild(this.actorsContainer);

    const addActorBtn = document.createElement('button');
    addActorBtn.type = 'button';
    addActorBtn.className = 'btn-add';
    addActorBtn.textContent = '+ Adicionar Ator';
    addActorBtn.addEventListener('click', () => { this._addActorRow(); this._fireChange(); });
    container.appendChild(addActorBtn);

    // ── Casos de Uso ──────────────────────────────────────
    const ucHeader = document.createElement('div');
    ucHeader.className = 'form-section';
    ucHeader.style.marginTop = '12px';
    ucHeader.innerHTML = `
      <div class="form-section-title">
        <span>Casos de Uso</span>
        <span class="form-section-count"></span>
      </div>`;
    container.appendChild(ucHeader);
    this._ucCountEl = ucHeader.querySelector('.form-section-count');

    this.ucContainer = document.createElement('div');
    container.appendChild(this.ucContainer);

    const addUcBtn = document.createElement('button');
    addUcBtn.type = 'button';
    addUcBtn.className = 'btn-add';
    addUcBtn.textContent = '+ Adicionar Caso de Uso';
    addUcBtn.addEventListener('click', () => { this._addUsecaseRow(); this._fireChange(); });
    container.appendChild(addUcBtn);

    // ── Relações ──────────────────────────────────────────
    const relHeader = document.createElement('div');
    relHeader.className = 'form-section';
    relHeader.style.marginTop = '12px';
    relHeader.innerHTML = `
      <div class="form-section-title">
        <span>Relações</span>
        <span class="form-section-count"></span>
      </div>`;
    container.appendChild(relHeader);
    this._relCountEl = relHeader.querySelector('.form-section-count');

    this.relsContainer = document.createElement('div');
    container.appendChild(this.relsContainer);

    const addRelBtn = document.createElement('button');
    addRelBtn.type = 'button';
    addRelBtn.className = 'btn-add';
    addRelBtn.textContent = '+ Adicionar Relação';
    addRelBtn.addEventListener('click', () => { this._addRelCard(); this._fireChange(); });
    container.appendChild(addRelBtn);

    this._updateEmptyState(this.actorsContainer, 'Nenhum ator. Adicione o ator principal.');
    this._updateEmptyState(this.ucContainer, 'Nenhum caso de uso ainda.');
    this._updateEmptyState(this.relsContainer, 'Nenhuma relação ainda.');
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

  _addActorRow(data) {
    const row = document.createElement('div');
    row.className = 'form-sub-item';

    const name = document.createElement('input');
    name.type = 'text';
    name.placeholder = 'Nome do ator';
    name.value = data ? data.name : '';
    name.addEventListener('input', () => {
      this._updateActorDatalist();
      this._fireChange();
    });

    const kind = document.createElement('select');
    kind.title = 'Tipo do ator';
    ['primary', 'secondary'].forEach(v => {
      const opt = document.createElement('option');
      opt.value = v;
      opt.textContent = v;
      kind.appendChild(opt);
    });
    kind.value = data ? data.kind : 'primary';
    kind.style.width = '80px';
    kind.addEventListener('change', () => this._fireChange());

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'btn-remove';
    removeBtn.textContent = '×';
    removeBtn.addEventListener('click', () => {
      row.remove();
      this._updateActorDatalist();
      this._updateCount(this._actorCountEl, this.actorsContainer, '.form-sub-item');
      this._updateEmptyState(this.actorsContainer, 'Nenhum ator. Adicione o ator principal.');
      this._fireChange();
    });

    row.appendChild(name);
    row.appendChild(kind);
    row.appendChild(removeBtn);
    this.actorsContainer.appendChild(row);

    this._updateActorDatalist();
    this._updateCount(this._actorCountEl, this.actorsContainer, '.form-sub-item');
    this._updateEmptyState(this.actorsContainer, 'Nenhum ator. Adicione o ator principal.');
  }

  _addUsecaseRow(data) {
    const row = document.createElement('div');
    row.className = 'form-sub-item';

    const id = document.createElement('input');
    id.type = 'text';
    id.placeholder = 'ID';
    id.style.flex = '0 0 50px';
    id.value = data ? data.id : '';
    id.addEventListener('input', () => {
      this._updateUcDatalist();
      this._fireChange();
    });

    const name = document.createElement('input');
    name.type = 'text';
    name.placeholder = 'Nome do caso de uso';
    name.value = data ? data.name : '';
    name.addEventListener('input', () => this._fireChange());

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'btn-remove';
    removeBtn.textContent = '×';
    removeBtn.addEventListener('click', () => {
      row.remove();
      this._updateUcDatalist();
      this._updateCount(this._ucCountEl, this.ucContainer, '.form-sub-item');
      this._updateEmptyState(this.ucContainer, 'Nenhum caso de uso ainda.');
      this._fireChange();
    });

    row.appendChild(id);
    row.appendChild(name);
    row.appendChild(removeBtn);
    this.ucContainer.appendChild(row);

    this._updateUcDatalist();
    this._updateCount(this._ucCountEl, this.ucContainer, '.form-sub-item');
    this._updateEmptyState(this.ucContainer, 'Nenhum caso de uso ainda.');
  }

  _addRelCard(data) {
    const card = document.createElement('div');
    card.className = 'form-card';

    const header = document.createElement('div');
    header.className = 'form-card-header';
    const titleSpan = document.createElement('span');
    titleSpan.className = 'form-card-title';
    titleSpan.textContent = 'Nova Relação';
    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'btn-remove';
    removeBtn.textContent = '×';
    removeBtn.addEventListener('click', () => {
      card.remove();
      this._updateCount(this._relCountEl, this.relsContainer, '.form-card');
      this._updateEmptyState(this.relsContainer, 'Nenhuma relação ainda.');
      this._fireChange();
    });
    header.appendChild(titleSpan);
    header.appendChild(removeBtn);
    card.appendChild(header);

    const typeField = this._createInlineSelect('Tipo', ['association', 'include', 'extend'],
      data ? data.type : 'association');
    card.appendChild(typeField);

    // "Ator / De" — usa datalist de atores para association, de usecases para include/extend
    const actorField = this._createInlineField('Ator / De', 'text',
      data ? (data.actor || data.from || '') : '');
    actorField.querySelector('input').setAttribute('list', 'uc-actor-dl');
    card.appendChild(actorField);

    const ucField = this._createInlineField('Caso de Uso / Para', 'text',
      data ? (data.usecase || data.to || '') : '');
    ucField.querySelector('input').setAttribute('list', 'uc-usecase-dl');
    card.appendChild(ucField);

    // Atualiza datalist do campo "De" conforme tipo muda
    const updateFieldHints = () => {
      const type = typeField.querySelector('select').value;
      if (type === 'association') {
        actorField.querySelector('input').setAttribute('list', 'uc-actor-dl');
        actorField.querySelector('label').textContent = 'Ator';
        ucField.querySelector('label').textContent = 'Caso de Uso';
        ucField.querySelector('input').setAttribute('list', 'uc-usecase-dl');
      } else {
        actorField.querySelector('input').setAttribute('list', 'uc-usecase-dl');
        actorField.querySelector('label').textContent = 'De (caso de uso)';
        ucField.querySelector('label').textContent = 'Para (caso de uso)';
        ucField.querySelector('input').setAttribute('list', 'uc-usecase-dl');
      }
    };
    typeField.querySelector('select').addEventListener('change', () => {
      updateFieldHints();
      updateTitle();
      this._fireChange();
    });
    if (data) updateFieldHints();

    // Título dinâmico
    const updateTitle = () => {
      const type = typeField.querySelector('select').value;
      const v1 = actorField.querySelector('input').value.trim();
      const v2 = ucField.querySelector('input').value.trim();
      const typeIcon = { association: '—', include: '«include»', extend: '«extend»' };
      if (v1 && v2) {
        titleSpan.textContent = `${v1} ${typeIcon[type] || '→'} ${v2}`;
      } else {
        titleSpan.textContent = 'Nova Relação';
      }
    };
    actorField.querySelector('input').addEventListener('input', updateTitle);
    ucField.querySelector('input').addEventListener('input', updateTitle);
    if (data && (data.actor || data.from) && (data.usecase || data.to)) updateTitle();

    card._getData = () => {
      const type = typeField.querySelector('select').value;
      const val1 = actorField.querySelector('input').value.trim();
      const val2 = ucField.querySelector('input').value.trim();
      if (!val1 || !val2) return null;
      if (type === 'association') return { type: 'association', actor: val1, usecase: val2 };
      return { type, from: val1, to: val2 };
    };

    this.relsContainer.appendChild(card);
    this._updateCount(this._relCountEl, this.relsContainer, '.form-card');
    this._updateEmptyState(this.relsContainer, 'Nenhuma relação ainda.');
    return card;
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

  _createInlineSelect(label, options, value) {
    const div = document.createElement('div');
    div.className = 'form-field';
    const lbl = document.createElement('label');
    lbl.textContent = label;
    const select = document.createElement('select');
    select.title = label;
    options.forEach(opt => {
      const o = document.createElement('option');
      o.value = opt;
      o.textContent = opt;
      select.appendChild(o);
    });
    select.value = value || options[0];
    select.addEventListener('change', () => this._fireChange());
    div.appendChild(lbl);
    div.appendChild(select);
    return div;
  }

  // ── Helpers ─────────────────────────────────────────────

  _updateActorDatalist() {
    if (!this._actorDatalist) return;
    this._actorDatalist.innerHTML = '';
    this.actorsContainer.querySelectorAll('.form-sub-item').forEach(row => {
      const nameInput = row.querySelectorAll('input')[0];
      if (nameInput && nameInput.value.trim()) {
        const opt = document.createElement('option');
        opt.value = nameInput.value.trim();
        this._actorDatalist.appendChild(opt);
      }
    });
  }

  _updateUcDatalist() {
    if (!this._ucDatalist) return;
    this._ucDatalist.innerHTML = '';
    this.ucContainer.querySelectorAll('.form-sub-item').forEach(row => {
      const inputs = row.querySelectorAll('input');
      const idVal = inputs[0] ? inputs[0].value.trim() : '';
      if (idVal) {
        const opt = document.createElement('option');
        opt.value = idVal;
        const nameVal = inputs[1] ? inputs[1].value.trim() : '';
        if (nameVal) opt.label = nameVal;
        this._ucDatalist.appendChild(opt);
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
    const system = this.container.querySelector('#form-system');
    const data = {
      type: 'usecase',
      title: title ? title.value : '',
      system: system ? system.value : '',
      actors: [],
      usecases: [],
      relationships: []
    };

    this.actorsContainer.querySelectorAll('.form-sub-item').forEach(row => {
      const inputs = row.querySelectorAll('input');
      const sel = row.querySelector('select');
      const name = inputs[0] ? inputs[0].value.trim() : '';
      if (name) data.actors.push({ name, kind: sel ? sel.value : 'primary' });
    });

    this.ucContainer.querySelectorAll('.form-sub-item').forEach(row => {
      const inputs = row.querySelectorAll('input');
      const id = inputs[0] ? inputs[0].value.trim() : '';
      const name = inputs[1] ? inputs[1].value.trim() : '';
      if (id && name) data.usecases.push({ id, name });
    });

    this.relsContainer.querySelectorAll('.form-card').forEach(card => {
      if (card._getData) {
        const rel = card._getData();
        if (rel) data.relationships.push(rel);
      }
    });

    return JSON.stringify(data, null, 2);
  }

  fromJson(data) {
    const title = this.container.querySelector('#form-title');
    const system = this.container.querySelector('#form-system');
    if (title) title.value = data.title || '';
    if (system) system.value = data.system || '';

    this.actorsContainer.innerHTML = '';
    if (data.actors) data.actors.forEach(a => this._addActorRow(a));

    this.ucContainer.innerHTML = '';
    if (data.usecases) data.usecases.forEach(uc => this._addUsecaseRow(uc));

    this.relsContainer.innerHTML = '';
    if (data.relationships) data.relationships.forEach(r => this._addRelCard(r));

    this._updateActorDatalist();
    this._updateUcDatalist();
    this._updateCount(this._actorCountEl, this.actorsContainer, '.form-sub-item');
    this._updateCount(this._ucCountEl, this.ucContainer, '.form-sub-item');
    this._updateCount(this._relCountEl, this.relsContainer, '.form-card');
    this._updateEmptyState(this.actorsContainer, 'Nenhum ator. Adicione o ator principal.');
    this._updateEmptyState(this.ucContainer, 'Nenhum caso de uso ainda.');
    this._updateEmptyState(this.relsContainer, 'Nenhuma relação ainda.');
  }
}

module.exports = { UsecaseForm };
