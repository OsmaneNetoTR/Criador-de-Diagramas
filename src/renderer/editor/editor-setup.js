const path = require('path');

const SCHEMAS = {
  class: require('./schemas/class.schema.json'),
  usecase: require('./schemas/usecase.schema.json'),
  sequence: require('./schemas/sequence.schema.json'),
  activity: require('./schemas/activity.schema.json'),
  component: require('./schemas/component.schema.json')
};

const MASTER_SCHEMA = {
  uri: 'inmemory://model/diagram.schema.json',
  fileMatch: ['*'],
  schema: {
    oneOf: Object.values(SCHEMAS)
  }
};

function setupEditor(container) {
  const monacoPath = path.join(__dirname, '..', '..', '..', 'node_modules', 'monaco-editor', 'min');

  require.config({
    paths: { vs: monacoPath + '/vs' }
  });

  return new Promise((resolve) => {
    require(['vs/editor/editor.main'], function (monaco) {
      monaco.languages.json.jsonDefaults.setDiagnosticsOptions({
        validate: true,
        schemas: [MASTER_SCHEMA],
        allowComments: false,
        trailingCommas: 'error'
      });

      const editor = monaco.editor.create(container, {
        value: getWelcomeContent(),
        language: 'json',
        theme: 'vs-dark',
        automaticLayout: true,
        minimap: { enabled: false },
        fontSize: 14,
        fontFamily: "'Cascadia Code', 'Fira Code', 'Consolas', monospace",
        lineNumbers: 'on',
        scrollBeyondLastLine: false,
        wordWrap: 'on',
        tabSize: 2,
        formatOnPaste: true,
        suggestOnTriggerCharacters: true,
        quickSuggestions: {
          other: true,
          comments: false,
          strings: true
        },
        padding: { top: 8, bottom: 8 },
        bracketPairColorization: { enabled: true },
        guides: {
          bracketPairs: true,
          indentation: true
        }
      });

      resolve({ editor, monaco });
    });
  });
}

function getWelcomeContent() {
  return JSON.stringify({
    type: "class",
    title: "Meu Primeiro Diagrama",
    classes: [
      {
        name: "MinhaClasse",
        attributes: [
          { visibility: "-", name: "atributo", type: "String" }
        ],
        methods: [
          { visibility: "+", name: "metodo", params: [], return: "void" }
        ]
      }
    ],
    relationships: []
  }, null, 2);
}

function setEditorLanguage(editor, monaco, language) {
  const model = editor.getModel();
  monaco.editor.setModelLanguage(model, language);
}

module.exports = { setupEditor, setEditorLanguage, SCHEMAS };
