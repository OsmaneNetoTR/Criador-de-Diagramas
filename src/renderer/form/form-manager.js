'use strict';

const { ClassForm } = require('./class-form');
const { UsecaseForm } = require('./usecase-form');
const { SequenceForm } = require('./sequence-form');
const { ActivityForm } = require('./activity-form');
const { ComponentForm } = require('./component-form');

class FormManager {
  constructor(container, typeSelect, onFormChange) {
    this.container = container;
    this.typeSelect = typeSelect;
    this.onFormChange = onFormChange;
    this.currentForm = null;
    this.currentType = null;
    this.syncingFromJson = false;
    this.syncingFromForm = false;

    this.forms = {
      class: new ClassForm(),
      usecase: new UsecaseForm(),
      sequence: new SequenceForm(),
      activity: new ActivityForm(),
      component: new ComponentForm()
    };

    this.typeSelect.addEventListener('change', () => {
      this.switchType(this.typeSelect.value);
      const json = this.currentForm.toJson();
      this.onFormChange(json);
    });
  }

  init(type) {
    this.switchType(type || 'class');
  }

  switchType(type) {
    if (!this.forms[type]) return;
    this.currentType = type;
    this.typeSelect.value = type;
    this.container.innerHTML = '';
    this.currentForm = this.forms[type];
    this.currentForm.build(this.container);
    this.currentForm.onChange = () => {
      if (this.syncingFromJson) return;
      this.syncingFromForm = true;
      const json = this.currentForm.toJson();
      this.onFormChange(json);
      this.syncingFromForm = false;
    };
  }

  updateFromJson(jsonStr) {
    if (this.syncingFromForm) return;

    let data;
    try {
      data = JSON.parse(jsonStr);
    } catch {
      return;
    }

    if (!data || !data.type) return;

    if (data.type !== this.currentType) {
      this.switchType(data.type);
    }

    this.syncingFromJson = true;
    try {
      this.currentForm.fromJson(data);
    } catch {
      // ignore parse errors
    }
    this.syncingFromJson = false;
  }

  getCurrentType() {
    return this.currentType;
  }
}

module.exports = { FormManager };
