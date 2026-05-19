'use strict';

class SequenceForm {
  constructor() {
    this.container = null;
    this.onChange = null;
    this._llDatalist = null;
    this._msgRefList = null;
    this._llCountEl = null;
    this._msgCountEl = null;
    this._fragCountEl = null;
  }

  build(container) {
    this.container = container;
    container.innerHTML = '';

    container.appendChild(this._createField('Título', 'form-title', 'text', 'Nome do diagrama'));

    // Datalist de IDs de lifelines (autocomplete em mensagens)
    this._llDatalist = document.createElement('datalist');
    this._llDatalist.id = 'seq-ll-dl';
    container.appendChild(this._llDatalist);

    // ── Lifelines ──────────────────────────────────────────
    const llHeader = document.createElement('div');
    llHeader.className = 'form-section';
    llHeader.innerHTML = `
      <div class="form-section-title">
        <span>Lifelines</span>
        <span class="form-section-count"></span>
      </div>`;
    container.appendChild(llHeader);
    this._llCountEl = llHeader.querySelector('.form-section-count');

    this.lifelinesContainer = document.createElement('div');
    container.appendChild(this.lifelinesContainer);

    const addLlBtn = document.createElement('button');
    addLlBtn.type = 'button';
    addLlBtn.className = 'btn-add';
    addLlBtn.textContent = '+ Adicionar Lifeline';
    addLlBtn.addEventListener('click', () => { this._addLifelineRow(); this._fireChange(); });
    container.appendChild(addLlBtn);

    // ── Mensagens ──────────────────────────────────────────
    const msgHeader = document.createElement('div');
    msgHeader.className = 'form-section';
    msgHeader.style.marginTop = '12px';
    msgHeader.innerHTML = `
      <div class="form-section-title">
        <span>Mensagens</span>
        <span class="form-section-count"></span>
      </div>`;
    container.appendChild(msgHeader);
    this._msgCountEl = msgHeader.querySelector('.form-section-count');

    this.msgsContainer = document.createElement('div');
    container.appendChild(this.msgsContainer);

    const addMsgBtn = document.createElement('button');
    addMsgBtn.type = 'button';
    addMsgBtn.className = 'btn-add';
    addMsgBtn.textContent = '+ Adicionar Mensagem';
    addMsgBtn.addEventListener('click', () => { this._addMessageCard(); this._fireChange(); });
    container.appendChild(addMsgBtn);

    // ── Referência de índices (para fragmentos) ────────────
    const msgRef = document.createElement('details');
    msgRef.className = 'form-msg-ref';
    const msgRefSummary = document.createElement('summary');
    msgRefSummary.textContent = 'Índices de mensagens (use nos fragmentos)';
    msgRef.appendChild(msgRefSummary);
    this._msgRefList = document.createElement('div');
    this._msgRefList.className = 'form-msg-ref-list';
    msgRef.appendChild(this._msgRefList);
    container.appendChild(msgRef);

    // ── Fragmentos ─────────────────────────────────────────
    const fragHeader = document.createElement('div');
    fragHeader.className = 'form-section';
    fragHeader.innerHTML = `
      <div class="form-section-title">
        <span>Fragmentos <small style="font-weight:normal;text-transform:none;letter-spacing:0">(opcional)</small></span>
        <span class="form-section-count"></span>
      </div>`;
    container.appendChild(fragHeader);
    this._fragCountEl = fragHeader.querySelector('.form-section-count');

    this.fragsContainer = document.createElement('div');
    container.appendChild(this.fragsContainer);

    const addFragBtn = document.createElement('button');
    addFragBtn.type = 'button';
    addFragBtn.className = 'btn-add';
    addFragBtn.textContent = '+ Adicionar Fragmento';
    addFragBtn.addEventListener('click', () => { this._addFragmentCard(); this._fireChange(); });
    container.appendChild(addFragBtn);

    this._updateEmptyState(this.lifelinesContainer, 'Nenhuma lifeline. Adicione objetos e atores.');
    this._updateEmptyState(this.msgsContainer, 'Nenhuma mensagem ainda.');
    this._updateMsgReference();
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

  _addLifelineRow(data) {
    const row = document.createElement('div');
    row.className = 'form-sub-item';

    const id = document.createElement('input');
    id.type = 'text';
    id.placeholder = 'ID';
    id.style.flex = '0 0 50px';
    id.value = data ? data.id : '';
    id.addEventListener('input', () => {
      this._updateLlDatalist();
      this._updateMsgReference();
      this._fireChange();
    });

    const name = document.createElement('input');
    name.type = 'text';
    name.placeholder = 'Nome';
    name.value = data ? data.name : '';
    name.addEventListener('input', () => { this._updateMsgReference(); this._fireChange(); });

    const kind = document.createElement('select');
    kind.title = 'Tipo';
    kind.style.width = '65px';
    ['object', 'actor'].forEach(v => {
      const opt = document.createElement('option');
      opt.value = v;
      opt.textContent = v;
      kind.appendChild(opt);
    });
    kind.value = data && data.kind ? data.kind : 'object';
    kind.addEventListener('change', () => this._fireChange());

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'btn-remove';
    removeBtn.textContent = '×';
    removeBtn.addEventListener('click', () => {
      row.remove();
      this._updateLlDatalist();
      this._updateMsgReference();
      this._updateCount(this._llCountEl, this.lifelinesContainer, '.form-sub-item');
      this._updateEmptyState(this.lifelinesContainer, 'Nenhuma lifeline. Adicione objetos e atores.');
      this._fireChange();
    });

    row.appendChild(id);
    row.appendChild(name);
    row.appendChild(kind);
    row.appendChild(removeBtn);
    this.lifelinesContainer.appendChild(row);

    this._updateLlDatalist();
    this._updateCount(this._llCountEl, this.lifelinesContainer, '.form-sub-item');
    this._updateEmptyState(this.lifelinesContainer, 'Nenhuma lifeline. Adicione objetos e atores.');
  }

  _addMessageCard(data) {
    const card = document.createElement('div');
    card.className = 'form-card';

    const header = document.createElement('div');
    header.className = 'form-card-header';
    const idx = this.msgsContainer.querySelectorAll('.form-card').length;
    const titleSpan = document.createElement('span');
    titleSpan.className = 'form-card-title';
    titleSpan.textContent = (data && data.from && data.to)
      ? `[${idx}] ${data.from} → ${data.to}`
      : `Mensagem ${idx}`;

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'btn-remove';
    removeBtn.textContent = '×';
    removeBtn.addEventListener('click', () => {
      card.remove();
      this._updateMsgReference();
      this._renumberMessageTitles();
      this._updateCount(this._msgCountEl, this.msgsContainer, '.form-card');
      this._updateEmptyState(this.msgsContainer, 'Nenhuma mensagem ainda.');
      this._fireChange();
    });
    header.appendChild(titleSpan);
    header.appendChild(removeBtn);
    card.appendChild(header);

    const row1 = document.createElement('div');
    row1.className = 'form-row';
    const fromField = this._createInlineField('De', 'text', data ? data.from : '');
    const toField = this._createInlineField('Para', 'text', data ? data.to : '');
    fromField.querySelector('input').setAttribute('list', 'seq-ll-dl');
    toField.querySelector('input').setAttribute('list', 'seq-ll-dl');
    row1.appendChild(fromField);
    row1.appendChild(toField);
    card.appendChild(row1);

    const updateTitle = () => {
      const cards = Array.from(this.msgsContainer.querySelectorAll('.form-card'));
      const i = cards.indexOf(card);
      const f = fromField.querySelector('input').value.trim();
      const t = toField.querySelector('input').value.trim();
      titleSpan.textContent = f && t ? `[${i}] ${f} → ${t}` : `Mensagem ${i}`;
      this._updateMsgReference();
    };
    fromField.querySelector('input').addEventListener('input', updateTitle);
    toField.querySelector('input').addEventListener('input', updateTitle);

    const row2 = document.createElement('div');
    row2.className = 'form-row';
    const labelField = this._createInlineField('Label', 'text', data ? data.label : '');
    const typeField = this._createInlineSelect('Tipo', ['sync', 'async', 'return', 'create'], data ? data.type : 'sync');
    labelField.querySelector('input').addEventListener('input', () => this._updateMsgReference());
    row2.appendChild(labelField);
    row2.appendChild(typeField);
    card.appendChild(row2);

    card._getData = () => {
      const from = fromField.querySelector('input').value.trim();
      const to = toField.querySelector('input').value.trim();
      if (!from || !to) return null;
      return {
        from,
        to,
        label: labelField.querySelector('input').value.trim(),
        type: typeField.querySelector('select').value
      };
    };

    this.msgsContainer.appendChild(card);
    this._updateMsgReference();
    this._updateCount(this._msgCountEl, this.msgsContainer, '.form-card');
    this._updateEmptyState(this.msgsContainer, 'Nenhuma mensagem ainda.');
  }

  _addFragmentCard(data) {
    const card = document.createElement('div');
    card.className = 'form-card';

    const header = document.createElement('div');
    header.className = 'form-card-header';
    const titleSpan = document.createElement('span');
    titleSpan.className = 'form-card-title';
    titleSpan.textContent = 'Fragmento';
    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'btn-remove';
    removeBtn.textContent = '×';
    removeBtn.addEventListener('click', () => {
      card.remove();
      this._updateCount(this._fragCountEl, this.fragsContainer, '.form-card');
      this._fireChange();
    });
    header.appendChild(titleSpan);
    header.appendChild(removeBtn);
    card.appendChild(header);

    // Tipo + Label
    const topRow = document.createElement('div');
    topRow.className = 'form-row';
    // Padrão 'opt' — não requer campos extras, evita erro ao criar
    const typeField = this._createInlineSelect('Tipo', ['opt', 'alt', 'loop', 'break', 'par'], data ? data.type : 'opt');
    const labelField = this._createInlineField('Label', 'text', data ? data.label : '');
    topRow.appendChild(typeField);
    topRow.appendChild(labelField);
    card.appendChild(topRow);

    // Índices start / end
    const rangeRow = document.createElement('div');
    rangeRow.className = 'form-row';
    const startField = this._createInlineField('Msg início', 'number', data ? String(data.start || 0) : '0');
    const endField = this._createInlineField('Msg fim', 'number', data ? String(data.end || 0) : '0');
    rangeRow.appendChild(startField);
    rangeRow.appendChild(endField);
    card.appendChild(rangeRow);

    // Campos exclusivos do tipo 'alt'
    const altFields = document.createElement('div');
    altFields.className = 'form-alt-fields';
    const elseLabelField = this._createInlineField('Else label', 'text', data ? (data.elseLabel || '') : '');
    const elseStartField = this._createInlineField('Else início', 'number',
      data && data.elseStart != null ? String(data.elseStart) : '');
    altFields.appendChild(elseLabelField);
    altFields.appendChild(elseStartField);
    card.appendChild(altFields);

    // Título dinâmico
    const updateFragTitle = () => {
      const type = typeField.querySelector('select').value;
      const lbl = labelField.querySelector('input').value.trim();
      const s = startField.querySelector('input').value;
      const e = endField.querySelector('input').value;
      titleSpan.textContent = lbl ? `${type.toUpperCase()}: ${lbl}` : `${type.toUpperCase()} [${s}..${e}]`;
    };
    typeField.querySelector('select').addEventListener('change', updateFragTitle);
    labelField.querySelector('input').addEventListener('input', updateFragTitle);
    startField.querySelector('input').addEventListener('input', updateFragTitle);
    endField.querySelector('input').addEventListener('input', updateFragTitle);
    if (data) updateFragTitle();

    // Mostrar/ocultar campos alt conforme tipo selecionado
    const updateAltVisibility = () => {
      altFields.style.display = typeField.querySelector('select').value === 'alt' ? '' : 'none';
    };
    typeField.querySelector('select').addEventListener('change', () => {
      updateAltVisibility();
      this._fireChange();
    });
    updateAltVisibility();

    card._getData = () => {
      const type = typeField.querySelector('select').value;
      const label = labelField.querySelector('input').value.trim();
      const start = parseInt(startField.querySelector('input').value) || 0;
      const end = parseInt(endField.querySelector('input').value) || 0;

      // Sem label = fragmento incompleto: não incluir
      if (!label) return null;

      const frag = { type, label, start, end };

      if (type === 'alt') {
        const elseLabel = elseLabelField.querySelector('input').value.trim();
        const elseStartRaw = elseStartField.querySelector('input').value.trim();
        // Alt sem elseLabel = incompleto: não incluir (evita erro ao digitar)
        if (!elseLabel) return null;
        frag.elseLabel = elseLabel;
        const es = parseInt(elseStartRaw);
        if (isNaN(es)) return null;
        frag.elseStart = es;
      }

      return frag;
    };

    this.fragsContainer.appendChild(card);
    this._updateCount(this._fragCountEl, this.fragsContainer, '.form-card');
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

  _updateLlDatalist() {
    if (!this._llDatalist) return;
    this._llDatalist.innerHTML = '';
    this.lifelinesContainer.querySelectorAll('.form-sub-item').forEach(row => {
      const inputs = row.querySelectorAll('input');
      const idVal = inputs[0] ? inputs[0].value.trim() : '';
      if (idVal) {
        const opt = document.createElement('option');
        opt.value = idVal;
        const nameVal = inputs[1] ? inputs[1].value.trim() : '';
        if (nameVal) opt.label = nameVal;
        this._llDatalist.appendChild(opt);
      }
    });
  }

  _updateMsgReference() {
    if (!this._msgRefList) return;
    this._msgRefList.innerHTML = '';
    const cards = this.msgsContainer.querySelectorAll('.form-card');
    if (cards.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'form-msg-ref-empty';
      empty.textContent = 'Adicione mensagens para ver os índices aqui.';
      this._msgRefList.appendChild(empty);
      return;
    }
    cards.forEach((card, i) => {
      if (!card._getData) return;
      const msg = card._getData();
      const item = document.createElement('div');
      item.className = 'form-msg-ref-item';
      const idxSpan = document.createElement('span');
      idxSpan.className = 'msg-idx';
      idxSpan.textContent = `[${i}]`;
      item.appendChild(idxSpan);
      item.appendChild(document.createTextNode(
        msg ? ` ${msg.from} → ${msg.to}${msg.label ? ': ' + msg.label : ''}` : ' (incompleta)'
      ));
      this._msgRefList.appendChild(item);
    });
  }

  _renumberMessageTitles() {
    this.msgsContainer.querySelectorAll('.form-card').forEach((card, i) => {
      const titleEl = card.querySelector('.form-card-title');
      if (titleEl) titleEl.textContent = titleEl.textContent.replace(/^\[\d+\]/, `[${i}]`);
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
      type: 'sequence',
      title: title ? title.value : '',
      lifelines: [],
      messages: [],
      fragments: []
    };

    this.lifelinesContainer.querySelectorAll('.form-sub-item').forEach(row => {
      const inputs = row.querySelectorAll('input');
      const sel = row.querySelector('select');
      const id = inputs[0] ? inputs[0].value.trim() : '';
      if (id) {
        const ll = { id, name: inputs[1] ? inputs[1].value.trim() : id };
        if (sel && sel.value === 'actor') ll.kind = 'actor';
        data.lifelines.push(ll);
      }
    });

    this.msgsContainer.querySelectorAll('.form-card').forEach(card => {
      if (card._getData) {
        const msg = card._getData();
        if (msg && msg.from && msg.to) data.messages.push(msg);
      }
    });

    this.fragsContainer.querySelectorAll('.form-card').forEach(card => {
      if (card._getData) {
        const frag = card._getData();
        if (frag) data.fragments.push(frag);
      }
    });

    if (data.fragments.length === 0) delete data.fragments;

    return JSON.stringify(data, null, 2);
  }

  fromJson(data) {
    const title = this.container.querySelector('#form-title');
    if (title) title.value = data.title || '';

    this.lifelinesContainer.innerHTML = '';
    if (data.lifelines) data.lifelines.forEach(ll => this._addLifelineRow(ll));

    this.msgsContainer.innerHTML = '';
    if (data.messages) data.messages.forEach(m => this._addMessageCard(m));

    this.fragsContainer.innerHTML = '';
    if (data.fragments) data.fragments.forEach(f => this._addFragmentCard(f));

    this._updateLlDatalist();
    this._updateMsgReference();
    this._updateCount(this._llCountEl, this.lifelinesContainer, '.form-sub-item');
    this._updateCount(this._msgCountEl, this.msgsContainer, '.form-card');
    this._updateCount(this._fragCountEl, this.fragsContainer, '.form-card');
    this._updateEmptyState(this.lifelinesContainer, 'Nenhuma lifeline. Adicione objetos e atores.');
    this._updateEmptyState(this.msgsContainer, 'Nenhuma mensagem ainda.');
  }
}

module.exports = { SequenceForm };
