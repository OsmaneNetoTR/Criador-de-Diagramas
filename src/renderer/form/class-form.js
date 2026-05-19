'use strict';

class ClassForm {
  constructor() {
    this.container = null;
    this.onChange = null;
    this._classDatalist = null;
    this._classCountEl = null;
    this._relCountEl = null;
  }

  build(container) {
    this.container = container;
    container.innerHTML = '';

    container.appendChild(this._createField('Título', 'form-title', 'text', 'Nome do diagrama'));

    // Datalist compartilhado para autocomplete de nomes de classe
    this._classDatalist = document.createElement('datalist');
    this._classDatalist.id = 'cls-names-dl';
    container.appendChild(this._classDatalist);

    // ── Classes ──────────────────────────────────────────
    const classesHeader = document.createElement('div');
    classesHeader.className = 'form-section';
    classesHeader.innerHTML = `
      <div class="form-section-title">
        <span>Classes</span>
        <span class="form-section-count"></span>
      </div>`;
    container.appendChild(classesHeader);
    this._classCountEl = classesHeader.querySelector('.form-section-count');

    this.classesContainer = document.createElement('div');
    this.classesContainer.id = 'classes-list';
    container.appendChild(this.classesContainer);

    const addClassBtn = document.createElement('button');
    addClassBtn.type = 'button';
    addClassBtn.className = 'btn-add';
    addClassBtn.textContent = '+ Adicionar Classe';
    addClassBtn.addEventListener('click', () => {
      this._addClassCard();
      this._fireChange();
    });
    container.appendChild(addClassBtn);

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
    this.relsContainer.id = 'rels-list';
    container.appendChild(this.relsContainer);

    const addRelBtn = document.createElement('button');
    addRelBtn.type = 'button';
    addRelBtn.className = 'btn-add';
    addRelBtn.textContent = '+ Adicionar Relação';
    addRelBtn.addEventListener('click', () => {
      this._addRelCard();
      this._fireChange();
    });
    container.appendChild(addRelBtn);

    this._updateEmptyState(this.classesContainer, 'Nenhuma classe. Clique em + para adicionar.');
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

  _addClassCard(data) {
    const card = document.createElement('div');
    card.className = 'form-card';

    const header = document.createElement('div');
    header.className = 'form-card-header';

    const titleSpan = document.createElement('span');
    titleSpan.className = 'form-card-title';
    titleSpan.textContent = (data && data.name) ? data.name : 'Nova Classe';

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'btn-remove';
    removeBtn.textContent = '×';
    removeBtn.title = 'Remover classe';
    removeBtn.addEventListener('click', () => {
      card.remove();
      this._updateClassDatalist();
      this._updateCount(this._classCountEl, this.classesContainer);
      this._updateEmptyState(this.classesContainer, 'Nenhuma classe. Clique em + para adicionar.');
      this._fireChange();
    });

    header.appendChild(titleSpan);
    header.appendChild(removeBtn);
    card.appendChild(header);

    // Nome
    const nameRow = document.createElement('div');
    nameRow.className = 'form-row';
    const nameField = this._createInlineField('Nome', 'text', data ? data.name : '');
    const nameInput = nameField.querySelector('input');
    let previousName = data ? (data.name || '') : '';

    nameInput.addEventListener('input', () => {
      const newName = nameInput.value.trim();
      titleSpan.textContent = newName || 'Nova Classe';
      if (previousName && newName && previousName !== newName) {
        this._renameInRelationships(previousName, newName);
      }
      previousName = newName;
      this._updateClassDatalist();
    });

    nameRow.appendChild(nameField);
    card.appendChild(nameRow);

    // Abstrata
    const checkRow = document.createElement('div');
    checkRow.className = 'form-checkbox';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.id = 'cb-abstract-' + Date.now();
    cb.checked = data ? !!data.isAbstract : false;
    cb.addEventListener('change', () => this._fireChange());
    const cbLabel = document.createElement('label');
    cbLabel.textContent = 'Abstrata';
    cbLabel.setAttribute('for', cb.id);
    checkRow.appendChild(cb);
    checkRow.appendChild(cbLabel);
    card.appendChild(checkRow);

    // Atributos
    const attrSection = this._createSubSection('Atributos', () => {
      this._addAttributeRow(attrList);
      this._fireChange();
    });
    card.appendChild(attrSection);
    const attrList = attrSection.querySelector('.sub-list');

    if (data && data.attributes) {
      data.attributes.forEach(a => this._addAttributeRow(attrList, a));
    }

    // Métodos
    const methSection = this._createSubSection('Métodos', () => {
      this._addMethodRow(methList);
      this._fireChange();
    });
    card.appendChild(methSection);
    const methList = methSection.querySelector('.sub-list');

    if (data && data.methods) {
      data.methods.forEach(m => this._addMethodRow(methList, m));
    }

    card._getData = () => {
      const className = nameField.querySelector('input').value.trim();
      if (!className) return null;

      const cls = { name: className };
      if (cb.checked) cls.isAbstract = true;

      cls.attributes = [];
      attrList.querySelectorAll('.form-sub-item').forEach(row => {
        const inputs = row.querySelectorAll('input');
        const sel = row.querySelector('select');
        const attrName = inputs[0] ? inputs[0].value.trim() : '';
        if (attrName) {
          cls.attributes.push({
            visibility: sel ? sel.value : '-',
            name: attrName,
            type: (inputs[1] && inputs[1].value.trim()) || 'String'
          });
        }
      });

      cls.methods = [];
      methList.querySelectorAll('.form-sub-item').forEach(row => {
        const inputs = row.querySelectorAll('input');
        const sels = row.querySelectorAll('select');
        const methodName = inputs[0] ? inputs[0].value.trim() : '';
        if (methodName) {
          const meth = {
            visibility: sels[0] ? sels[0].value : '+',
            name: methodName,
            params: [],
            return: (inputs[2] && inputs[2].value.trim()) || 'void'
          };
          if (sels[1] && sels[1].value === 'true') meth.isAbstract = true;
          const paramsStr = inputs[1] ? inputs[1].value.trim() : '';
          if (paramsStr) {
            meth.params = paramsStr.split(',').map(p => {
              const parts = p.trim().split(':').map(s => s.trim());
              return { name: parts[0] || '', type: parts[1] || 'String' };
            });
          }
          cls.methods.push(meth);
        }
      });

      return cls;
    };

    this.classesContainer.appendChild(card);
    this._updateClassDatalist();
    this._updateCount(this._classCountEl, this.classesContainer);
    this._updateEmptyState(this.classesContainer, 'Nenhuma classe. Clique em + para adicionar.');
    return card;
  }

  _renameInRelationships(oldName, newName) {
    this.relsContainer.querySelectorAll('.form-card input').forEach(input => {
      if (input.value === oldName) {
        input.value = newName;
        input.dispatchEvent(new Event('input', { bubbles: false }));
      }
    });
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
    removeBtn.title = 'Remover relação';
    removeBtn.addEventListener('click', () => {
      card.remove();
      this._updateCount(this._relCountEl, this.relsContainer);
      this._updateEmptyState(this.relsContainer, 'Nenhuma relação ainda.');
      this._fireChange();
    });
    header.appendChild(titleSpan);
    header.appendChild(removeBtn);
    card.appendChild(header);

    // Tipo
    const typeRow = document.createElement('div');
    typeRow.className = 'form-row';
    const typeField = this._createInlineSelect('Tipo', [
      'inheritance', 'association', 'aggregation', 'composition', 'dependency', 'realization'
    ], data ? data.type : 'inheritance');
    typeRow.appendChild(typeField);
    card.appendChild(typeRow);

    // De / Para com autocomplete
    const fromToRow = document.createElement('div');
    fromToRow.className = 'form-row';
    const fromField = this._createInlineField('De', 'text', data ? data.from : '');
    const toField = this._createInlineField('Para', 'text', data ? data.to : '');
    fromField.querySelector('input').setAttribute('list', 'cls-names-dl');
    toField.querySelector('input').setAttribute('list', 'cls-names-dl');
    fromToRow.appendChild(fromField);
    fromToRow.appendChild(toField);
    card.appendChild(fromToRow);

    // Título dinâmico
    const updateTitle = () => {
      const f = fromField.querySelector('input').value.trim();
      const t = toField.querySelector('input').value.trim();
      const typeName = typeField.querySelector('select').value;
      const typeIcon = { inheritance: '◁—', association: '——', aggregation: '◇——', composition: '◆——', dependency: '- ->', realization: '◁- -' };
      if (f && t) {
        titleSpan.textContent = `${f} ${typeIcon[typeName] || '→'} ${t}`;
      } else {
        titleSpan.textContent = 'Nova Relação';
      }
    };
    fromField.querySelector('input').addEventListener('input', updateTitle);
    toField.querySelector('input').addEventListener('input', updateTitle);
    typeField.querySelector('select').addEventListener('change', updateTitle);
    if (data && data.from && data.to) updateTitle();

    // Label
    const labelRow = document.createElement('div');
    labelRow.className = 'form-row';
    const labelField = this._createInlineField('Label', 'text', data ? (data.label || '') : '');
    labelRow.appendChild(labelField);
    card.appendChild(labelRow);

    // Multiplicidades
    const multRow = document.createElement('div');
    multRow.className = 'form-row';
    const fromMult = this._createInlineField('Mult. Origem', 'text', data ? (data.fromMultiplicity || '') : '');
    const toMult = this._createInlineField('Mult. Destino', 'text', data ? (data.toMultiplicity || '') : '');
    fromMult.classList.add('small');
    toMult.classList.add('small');
    multRow.appendChild(fromMult);
    multRow.appendChild(toMult);
    card.appendChild(multRow);

    card._getData = () => {
      const from = fromField.querySelector('input').value.trim();
      const to = toField.querySelector('input').value.trim();
      if (!from || !to) return null;
      const rel = { type: typeField.querySelector('select').value, from, to };
      const lbl = labelField.querySelector('input').value.trim();
      if (lbl) rel.label = lbl;
      const fm = fromMult.querySelector('input').value.trim();
      const tm = toMult.querySelector('input').value.trim();
      if (fm) rel.fromMultiplicity = fm;
      if (tm) rel.toMultiplicity = tm;
      return rel;
    };

    this.relsContainer.appendChild(card);
    this._updateCount(this._relCountEl, this.relsContainer);
    this._updateEmptyState(this.relsContainer, 'Nenhuma relação ainda.');
    return card;
  }

  _createSubSection(title, onAdd) {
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
    addBtn.title = `Adicionar ${title.toLowerCase()}`;
    addBtn.addEventListener('click', onAdd);
    header.appendChild(addBtn);
    section.appendChild(header);

    const list = document.createElement('div');
    list.className = 'sub-list';
    section.appendChild(list);

    return section;
  }

  _addAttributeRow(container, data) {
    const row = document.createElement('div');
    row.className = 'form-sub-item';

    const vis = document.createElement('select');
    vis.title = 'Visibilidade';
    ['+', '-', '#', '~'].forEach(v => {
      const opt = document.createElement('option');
      opt.value = v;
      opt.textContent = v;
      vis.appendChild(opt);
    });
    vis.value = data ? data.visibility : '-';
    vis.addEventListener('change', () => this._fireChange());

    const name = document.createElement('input');
    name.type = 'text';
    name.placeholder = 'nome';
    name.value = data ? data.name : '';
    name.addEventListener('input', () => this._fireChange());

    const sep = document.createElement('span');
    sep.textContent = ':';
    sep.style.color = 'var(--text-muted)';
    sep.style.fontSize = '11px';
    sep.style.flexShrink = '0';

    const type = document.createElement('input');
    type.type = 'text';
    type.placeholder = 'tipo';
    type.value = data ? data.type : 'String';
    type.addEventListener('input', () => this._fireChange());

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'btn-remove';
    removeBtn.textContent = '×';
    removeBtn.addEventListener('click', () => { row.remove(); this._fireChange(); });

    row.appendChild(vis);
    row.appendChild(name);
    row.appendChild(sep);
    row.appendChild(type);
    row.appendChild(removeBtn);
    container.appendChild(row);
  }

  _addMethodRow(container, data) {
    const row = document.createElement('div');
    row.className = 'form-sub-item';

    const vis = document.createElement('select');
    vis.title = 'Visibilidade';
    ['+', '-', '#', '~'].forEach(v => {
      const opt = document.createElement('option');
      opt.value = v;
      opt.textContent = v;
      vis.appendChild(opt);
    });
    vis.value = data ? data.visibility : '+';
    vis.addEventListener('change', () => this._fireChange());

    const name = document.createElement('input');
    name.type = 'text';
    name.placeholder = 'método';
    name.value = data ? data.name : '';
    name.addEventListener('input', () => this._fireChange());

    const params = document.createElement('input');
    params.type = 'text';
    params.placeholder = 'p:Tipo,...';
    params.title = 'Parâmetros: nome:Tipo, nome:Tipo';
    params.style.flex = '0 0 70px';
    if (data && data.params && data.params.length > 0) {
      params.value = data.params.map(p => `${p.name}:${p.type}`).join(', ');
    }
    params.addEventListener('input', () => this._fireChange());

    const sep = document.createElement('span');
    sep.textContent = ':';
    sep.style.color = 'var(--text-muted)';
    sep.style.fontSize = '11px';
    sep.style.flexShrink = '0';

    const ret = document.createElement('input');
    ret.type = 'text';
    ret.placeholder = 'ret.';
    ret.title = 'Tipo de retorno';
    ret.style.flex = '0 0 45px';
    ret.value = data ? (data.return || 'void') : 'void';
    ret.addEventListener('input', () => this._fireChange());

    const abs = document.createElement('select');
    abs.title = 'C = Concreto, A = Abstrato';
    abs.style.width = '32px';
    abs.style.flexShrink = '0';
    abs.style.fontSize = '10px';
    abs.style.padding = '1px';
    [['false', 'C'], ['true', 'A']].forEach(([val, txt]) => {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = txt;
      abs.appendChild(opt);
    });
    abs.value = (data && data.isAbstract) ? 'true' : 'false';
    abs.addEventListener('change', () => this._fireChange());

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'btn-remove';
    removeBtn.textContent = '×';
    removeBtn.addEventListener('click', () => { row.remove(); this._fireChange(); });

    row.appendChild(vis);
    row.appendChild(name);
    row.appendChild(params);
    row.appendChild(sep);
    row.appendChild(ret);
    row.appendChild(abs);
    row.appendChild(removeBtn);
    container.appendChild(row);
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

  _updateClassDatalist() {
    if (!this._classDatalist) return;
    this._classDatalist.innerHTML = '';
    this.classesContainer.querySelectorAll('.form-card').forEach(card => {
      const nameInput = card.querySelector('.form-row .form-field input');
      if (nameInput && nameInput.value.trim()) {
        const opt = document.createElement('option');
        opt.value = nameInput.value.trim();
        this._classDatalist.appendChild(opt);
      }
    });
  }

  _updateCount(el, container) {
    if (!el) return;
    const n = container.querySelectorAll(':scope > .form-card').length;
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
      type: 'class',
      title: title ? title.value : 'Diagrama de Classes',
      classes: [],
      relationships: []
    };

    this.classesContainer.querySelectorAll('.form-card').forEach(card => {
      if (card._getData) {
        const cls = card._getData();
        if (cls) data.classes.push(cls);
      }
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
    if (title) title.value = data.title || '';

    this.classesContainer.innerHTML = '';
    if (data.classes) data.classes.forEach(cls => this._addClassCard(cls));

    this.relsContainer.innerHTML = '';
    if (data.relationships) data.relationships.forEach(rel => this._addRelCard(rel));

    this._updateClassDatalist();
    this._updateCount(this._classCountEl, this.classesContainer);
    this._updateCount(this._relCountEl, this.relsContainer);
    this._updateEmptyState(this.classesContainer, 'Nenhuma classe. Clique em + para adicionar.');
    this._updateEmptyState(this.relsContainer, 'Nenhuma relação ainda.');
  }
}

module.exports = { ClassForm };
