'use strict';

const Ajv = require('ajv');
const yaml = require('js-yaml');

const classSchema = require('../renderer/editor/schemas/class.schema.json');
const usecaseSchema = require('../renderer/editor/schemas/usecase.schema.json');
const sequenceSchema = require('../renderer/editor/schemas/sequence.schema.json');
const activitySchema = require('../renderer/editor/schemas/activity.schema.json');
const componentSchema = require('../renderer/editor/schemas/component.schema.json');

const { parseClassDiagram } = require('./diagrams/class/model');
const { validateClassDiagram } = require('./diagrams/class/rules');
const { calculateLayout: classLayout } = require('./diagrams/class/layout');
const { renderClassDiagram } = require('./diagrams/class/renderer');

const { parse: parseUseCaseDiagram } = require('./diagrams/usecase/model');
const { validate: validateUseCaseDiagram } = require('./diagrams/usecase/rules');
const { computeLayout: usecaseLayout } = require('./diagrams/usecase/layout');
const { render: renderUseCaseDiagram } = require('./diagrams/usecase/renderer');

const { parseSequenceDiagram } = require('./diagrams/sequence/model');
const { validate: validateSequenceDiagram } = require('./diagrams/sequence/rules');
const { renderSvg: renderSequenceDiagram } = require('./diagrams/sequence/renderer');

const { parseActivityDiagram } = require('./diagrams/activity/model');
const { validate: validateActivityDiagram } = require('./diagrams/activity/rules');
const { renderSvg: renderActivityDiagram } = require('./diagrams/activity/renderer');

const { parseComponentDiagram } = require('./diagrams/component/model');
const { validateComponentDiagram } = require('./diagrams/component/rules');
const { calculateLayout: componentLayout } = require('./diagrams/component/layout');
const { renderComponentDiagram } = require('./diagrams/component/renderer');

const ajv = new Ajv({ allErrors: true, verbose: true });

const schemaMap = {
  class: ajv.compile(classSchema),
  usecase: ajv.compile(usecaseSchema),
  sequence: ajv.compile(sequenceSchema),
  activity: ajv.compile(activitySchema),
  component: ajv.compile(componentSchema)
};

const pipeline = {
  class: { parse: parseClassDiagram, validate: validateClassDiagram, layout: classLayout, render: renderClassDiagram },
  usecase: { parse: parseUseCaseDiagram, validate: validateUseCaseDiagram, layout: usecaseLayout, render: renderUseCaseDiagram },
  sequence: { parse: parseSequenceDiagram, validate: validateSequenceDiagram, layout: null, render: renderSequenceDiagram, selfLayout: true },
  activity: { parse: parseActivityDiagram, validate: validateActivityDiagram, layout: null, render: renderActivityDiagram, selfLayout: true },
  component: { parse: parseComponentDiagram, validate: validateComponentDiagram, layout: componentLayout, render: renderComponentDiagram }
};

const TYPE_NAMES = {
  class: 'Diagrama de Classes',
  usecase: 'Diagrama de Caso de Uso',
  sequence: 'Diagrama de Sequencia',
  activity: 'Diagrama de Atividades',
  component: 'Diagrama de Componentes'
};

function parseText(text) {
  text = text.trim();
  if (!text) {
    return { error: 'O editor esta vazio. Digite um JSON ou YAML para criar um diagrama.' };
  }

  let data;
  try {
    data = JSON.parse(text);
  } catch (jsonErr) {
    try {
      data = yaml.load(text);
    } catch (yamlErr) {
      return {
        error: `Erro de sintaxe no JSON/YAML:\n${jsonErr.message}`
      };
    }
  }

  if (!data || typeof data !== 'object') {
    return { error: 'O conteudo deve ser um objeto JSON/YAML valido.' };
  }

  if (!data.type) {
    return { error: 'Campo "type" e obrigatorio. Use: "class", "usecase", "sequence", "activity" ou "component".' };
  }

  const diagramType = data.type.toLowerCase();
  if (!pipeline[diagramType]) {
    return {
      error: `Tipo de diagrama "${data.type}" nao reconhecido.\nTipos validos: class, usecase, sequence, activity, component.`
    };
  }

  return { data, diagramType };
}

function validateSchema(data, diagramType) {
  const validate = schemaMap[diagramType];
  if (!validate) return [];

  const valid = validate(data);
  if (valid) return [];

  return validate.errors.map(err => {
    const path = err.instancePath || '';
    const msg = err.message || 'Valor invalido';
    return `${path}: ${msg}`;
  });
}

function processDiagram(text) {
  const parseResult = parseText(text);
  if (parseResult.error) {
    return { success: false, error: parseResult.error, stage: 'parse' };
  }

  const { data, diagramType } = parseResult;

  const schemaErrors = validateSchema(data, diagramType);
  if (schemaErrors.length > 0) {
    return {
      success: false,
      error: `Erros de validacao no ${TYPE_NAMES[diagramType]}:\n${schemaErrors.join('\n')}`,
      stage: 'schema'
    };
  }

  const pipe = pipeline[diagramType];

  let model;
  try {
    model = pipe.parse(data);
  } catch (e) {
    return { success: false, error: `Erro ao processar dados: ${e.message}`, stage: 'model' };
  }

  let ruleErrors;
  try {
    const result = pipe.validate(model);
    ruleErrors = Array.isArray(result) ? result : (result && result.errors ? result.errors : []);
  } catch (e) {
    ruleErrors = [];
  }

  const warnings = ruleErrors.filter(e => e.severity === 'warning').map(e => e.message || e);
  const errors = ruleErrors.filter(e => e.severity !== 'warning').map(e => e.message || e);

  if (errors.length > 0) {
    return {
      success: false,
      error: `Erros nas regras UML:\n${errors.join('\n')}`,
      warnings,
      stage: 'rules'
    };
  }

  let svg;
  if (pipe.selfLayout) {
    try {
      svg = pipe.render(model);
    } catch (e) {
      return { success: false, error: `Erro na renderizacao: ${e.message}`, stage: 'render' };
    }
  } else {
    let layout;
    try {
      layout = pipe.layout(model);
    } catch (e) {
      return { success: false, error: `Erro no layout: ${e.message}`, stage: 'layout' };
    }

    try {
      svg = pipe.render(model, layout);
    } catch (e) {
      return { success: false, error: `Erro na renderizacao: ${e.message}`, stage: 'render' };
    }
  }

  return {
    success: true,
    svg,
    diagramType,
    title: data.title || TYPE_NAMES[diagramType],
    warnings
  };
}

module.exports = { processDiagram, parseText, validateSchema, TYPE_NAMES };
