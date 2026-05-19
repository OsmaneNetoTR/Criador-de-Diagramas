'use strict';

// ── Prompt completo para copiar e colar em uma IA externa ──────────────────

const PROMPT_COMPLETO = `# Prompt de contexto — Criador de Diagramas UML (JSON)

Você irá me ajudar a criar diagramas UML no formato JSON aceito pelo meu aplicativo.
Siga EXATAMENTE os schemas abaixo. Erros de schema causam falha de renderização.

---

## Regras gerais

- Sempre inclua "type" e "title" no nível raiz.
- IDs devem ser únicos dentro do mesmo tipo (classes, lifelines, nós).
- Campos opcionais podem ser omitidos.
- Antes de gerar, pergunte-me: tipo do diagrama, título, e os elementos principais que quero incluir.

---

## 1. Diagrama de Classes

\`\`\`json
{
  "type": "class",
  "title": "string",
  "classes": [
    {
      "name": "string",
      "isAbstract": false,
      "attributes": [
        { "visibility": "+", "name": "string", "type": "String" }
      ],
      "methods": [
        {
          "visibility": "+",
          "name": "string",
          "params": [{ "name": "p", "type": "Tipo" }],
          "return": "void",
          "isAbstract": false
        }
      ]
    }
  ],
  "relationships": [
    {
      "type": "inheritance",
      "from": "NomeClasse",
      "to": "NomeClasse",
      "label": "opcional",
      "fromMultiplicity": "1",
      "toMultiplicity": "*"
    }
  ]
}
\`\`\`
Regras críticas:
- visibility: + público, - privado, # protegido, ~ pacote
- Método com isAbstract: true só é válido em classe com isAbstract: true
- from/to das relações devem referenciar nomes existentes em classes[]
- type das relações: inheritance | association | aggregation | composition | dependency | realization

---

## 2. Diagrama de Caso de Uso

\`\`\`json
{
  "type": "usecase",
  "title": "string",
  "system": "Nome do Sistema",
  "actors": [
    { "name": "string", "kind": "primary" }
  ],
  "usecases": [
    { "id": "uc1", "name": "string" }
  ],
  "relationships": [
    { "type": "association", "actor": "NomeAtor", "usecase": "uc1" },
    { "type": "include",     "from": "uc1",       "to": "uc2" },
    { "type": "extend",      "from": "uc1",       "to": "uc2" }
  ]
}
\`\`\`
Regras críticas:
- association usa chaves actor + usecase; include/extend usam from + to
- actor deve existir em actors[]; usecase/from/to devem existir em usecases[]
- kind dos atores: primary | secondary

---

## 3. Diagrama de Sequência

\`\`\`json
{
  "type": "sequence",
  "title": "string",
  "lifelines": [
    { "id": "u",   "name": "Usuário",  "kind": "actor"  },
    { "id": "srv", "name": ":Serviço", "kind": "object" }
  ],
  "messages": [
    { "from": "u", "to": "srv", "label": "login()", "type": "sync" }
  ],
  "fragments": [
    {
      "type": "opt",
      "label": "descrição",
      "start": 0,
      "end": 2
    },
    {
      "type": "alt",
      "label": "Condição principal",
      "start": 3,
      "end": 6,
      "elseLabel": "Caso alternativo",
      "elseStart": 5
    }
  ]
}
\`\`\`
Regras críticas:
- from/to das mensagens devem referenciar IDs de lifelines[]
- start/end são índices 0-based das mensagens (0 = primeira mensagem)
- start <= end; ambos dentro do intervalo de mensagens existentes
- Tipo alt EXIGE elseLabel e elseStart; elseStart deve ser >= start e <= end
- Tipo loop EXIGE label preenchido
- Fragmentos devem ser completamente aninhados ou completamente separados (sem sobreposição parcial)
- type das mensagens: sync | async | return | create
- type dos fragmentos: opt | alt | loop | break | par
- kind das lifelines: object | actor

---

## 4. Diagrama de Atividades

\`\`\`json
{
  "type": "activity",
  "title": "string",
  "nodes": [
    { "id": "start", "type": "initial" },
    { "id": "a1",    "type": "action",   "label": "Ação"      },
    { "id": "d1",    "type": "decision", "label": "Condição?" },
    { "id": "f1",    "type": "fork"                           },
    { "id": "j1",    "type": "join"                           },
    { "id": "end",   "type": "final"                          }
  ],
  "edges": [
    { "from": "start", "to": "a1" },
    { "from": "d1",    "to": "a1", "label": "[sim]" }
  ],
  "swimlanes": [
    { "name": "Cliente", "nodes": ["a1"] },
    { "name": "Sistema", "nodes": ["d1"] }
  ]
}
\`\`\`
Regras críticas:
- from/to das arestas devem referenciar IDs existentes em nodes[]
- Cada nó pode pertencer a APENAS UM swimlane
- swimlanes é opcional; omita se não quiser raias
- type dos nós: initial | action | decision | fork | join | final

---

## 5. Diagrama de Componentes

\`\`\`json
{
  "type": "component",
  "title": "string",
  "components": [
    {
      "name": "Frontend",
      "interfaces": {
        "provided": ["REST API"],
        "required": ["Auth Service"]
      }
    }
  ],
  "connections": [
    { "from": "Frontend", "interface": "Auth Service", "to": "Backend" }
  ]
}
\`\`\`
Regras críticas:
- from/to das conexões devem referenciar nomes existentes em components[]
- interface na conexão é opcional
- interfaces.provided e interfaces.required são listas de strings (opcionais)

---

## Como me ajudar

Quando eu pedir um diagrama, siga este processo:

1. Pergunte qual tipo (classes, caso de uso, sequência, atividades, componentes)
2. Levante os elementos principais: o que entra no diagrama, quais as relações/mensagens/nós
3. Gere o JSON válido seguindo o schema do tipo escolhido
4. Avise se fizer escolhas de design (ex.: agrupou em swimlane X, usou opt em vez de alt)
5. Se eu descrever um fluxo em linguagem natural, converta para o JSON sem pedir confirmação de cada campo

Responda sempre com o JSON dentro de um bloco de código \`\`\`json ... \`\`\`.`;

// ── Conteúdo HTML por aba ──────────────────────────────────────────────────

const TABS = {
  intro: {
    label: 'Geral',
    html: `
      <div class="docs-section">
        <p class="docs-intro">
          Todos os diagramas são descritos em JSON com um campo <code>type</code> obrigatório.
          Cole o prompt completo em qualquer IA (ChatGPT, Claude, Gemini…) usando o botão abaixo.
        </p>
        <div class="docs-rule-block">
          <div class="docs-rule-title">Regras gerais</div>
          <ul class="docs-list">
            <li>Sempre inclua <code>"type"</code> e <code>"title"</code> no nível raiz.</li>
            <li>IDs devem ser únicos dentro do diagrama.</li>
            <li>Campos opcionais podem ser omitidos sem erro.</li>
            <li>Referências (<code>from</code>, <code>to</code>, <code>actor</code>) devem apontar para IDs/nomes já declarados.</li>
          </ul>
        </div>
        <div class="docs-types-grid">
          <div class="docs-type-card" data-tab="class">
            <span class="docs-type-icon">🔷</span>
            <span class="docs-type-name">Classes</span>
          </div>
          <div class="docs-type-card" data-tab="usecase">
            <span class="docs-type-icon">🧩</span>
            <span class="docs-type-name">Caso de Uso</span>
          </div>
          <div class="docs-type-card" data-tab="sequence">
            <span class="docs-type-icon">↔️</span>
            <span class="docs-type-name">Sequência</span>
          </div>
          <div class="docs-type-card" data-tab="activity">
            <span class="docs-type-icon">🔀</span>
            <span class="docs-type-name">Atividades</span>
          </div>
          <div class="docs-type-card" data-tab="component">
            <span class="docs-type-icon">📦</span>
            <span class="docs-type-name">Componentes</span>
          </div>
        </div>
      </div>`
  },

  class: {
    label: 'Classes',
    html: `
      <div class="docs-section">
        <div class="docs-schema-block">
          <div class="docs-schema-header">Schema — Diagrama de Classes</div>
          <pre class="docs-code">{
  <span class="k">"type"</span>: <span class="s">"class"</span>,
  <span class="k">"title"</span>: <span class="s">"string"</span>,
  <span class="k">"classes"</span>: [
    {
      <span class="k">"name"</span>: <span class="s">"string"</span>,          <span class="c">// obrigatório, único</span>
      <span class="k">"isAbstract"</span>: <span class="b">false</span>,       <span class="c">// opcional</span>
      <span class="k">"attributes"</span>: [
        { <span class="k">"visibility"</span>: <span class="s">"+"</span>, <span class="k">"name"</span>: <span class="s">"string"</span>, <span class="k">"type"</span>: <span class="s">"String"</span> }
      ],
      <span class="k">"methods"</span>: [
        {
          <span class="k">"visibility"</span>: <span class="s">"+"</span>,
          <span class="k">"name"</span>: <span class="s">"string"</span>,
          <span class="k">"params"</span>: [{ <span class="k">"name"</span>: <span class="s">"p"</span>, <span class="k">"type"</span>: <span class="s">"Tipo"</span> }],
          <span class="k">"return"</span>: <span class="s">"void"</span>,
          <span class="k">"isAbstract"</span>: <span class="b">false</span>   <span class="c">// só válido se classe for abstrata</span>
        }
      ]
    }
  ],
  <span class="k">"relationships"</span>: [
    {
      <span class="k">"type"</span>: <span class="s">"inheritance"</span>,    <span class="c">// ver tipos abaixo</span>
      <span class="k">"from"</span>: <span class="s">"NomeClasse"</span>,   <span class="c">// deve existir em classes[]</span>
      <span class="k">"to"</span>: <span class="s">"NomeClasse"</span>,
      <span class="k">"label"</span>: <span class="s">"opcional"</span>,
      <span class="k">"fromMultiplicity"</span>: <span class="s">"1"</span>, <span class="c">// opcional</span>
      <span class="k">"toMultiplicity"</span>: <span class="s">"*"</span>   <span class="c">// opcional</span>
    }
  ]
}</pre>
        </div>
        <div class="docs-rules-row">
          <div class="docs-rule-block">
            <div class="docs-rule-title">Visibilidade</div>
            <table class="docs-table">
              <tr><td><code>+</code></td><td>público</td></tr>
              <tr><td><code>-</code></td><td>privado</td></tr>
              <tr><td><code>#</code></td><td>protegido</td></tr>
              <tr><td><code>~</code></td><td>pacote</td></tr>
            </table>
          </div>
          <div class="docs-rule-block">
            <div class="docs-rule-title">Tipos de relação</div>
            <table class="docs-table">
              <tr><td><code>inheritance</code></td><td>herança</td></tr>
              <tr><td><code>association</code></td><td>associação</td></tr>
              <tr><td><code>aggregation</code></td><td>agregação</td></tr>
              <tr><td><code>composition</code></td><td>composição</td></tr>
              <tr><td><code>dependency</code></td><td>dependência</td></tr>
              <tr><td><code>realization</code></td><td>realização</td></tr>
            </table>
          </div>
        </div>
        <div class="docs-alert">
          ⚠️ Método com <code>isAbstract: true</code> só é válido em classe com <code>isAbstract: true</code>.
        </div>
      </div>`
  },

  usecase: {
    label: 'Caso de Uso',
    html: `
      <div class="docs-section">
        <div class="docs-schema-block">
          <div class="docs-schema-header">Schema — Diagrama de Caso de Uso</div>
          <pre class="docs-code">{
  <span class="k">"type"</span>: <span class="s">"usecase"</span>,
  <span class="k">"title"</span>: <span class="s">"string"</span>,
  <span class="k">"system"</span>: <span class="s">"Nome do Sistema"</span>,
  <span class="k">"actors"</span>: [
    { <span class="k">"name"</span>: <span class="s">"string"</span>, <span class="k">"kind"</span>: <span class="s">"primary"</span> }  <span class="c">// primary | secondary</span>
  ],
  <span class="k">"usecases"</span>: [
    { <span class="k">"id"</span>: <span class="s">"uc1"</span>, <span class="k">"name"</span>: <span class="s">"string"</span> }
  ],
  <span class="k">"relationships"</span>: [
    { <span class="k">"type"</span>: <span class="s">"association"</span>, <span class="k">"actor"</span>: <span class="s">"NomeAtor"</span>, <span class="k">"usecase"</span>: <span class="s">"uc1"</span> },
    { <span class="k">"type"</span>: <span class="s">"include"</span>,     <span class="k">"from"</span>: <span class="s">"uc1"</span>,       <span class="k">"to"</span>: <span class="s">"uc2"</span> },
    { <span class="k">"type"</span>: <span class="s">"extend"</span>,      <span class="k">"from"</span>: <span class="s">"uc1"</span>,       <span class="k">"to"</span>: <span class="s">"uc2"</span> }
  ]
}</pre>
        </div>
        <div class="docs-rule-block">
          <div class="docs-rule-title">Atenção nas relações</div>
          <ul class="docs-list">
            <li><code>association</code> usa chaves <code>actor</code> + <code>usecase</code></li>
            <li><code>include</code> e <code>extend</code> usam <code>from</code> + <code>to</code> (IDs de casos de uso)</li>
            <li><code>actor</code> deve existir em <code>actors[]</code></li>
            <li><code>usecase</code> / <code>from</code> / <code>to</code> devem existir em <code>usecases[]</code></li>
          </ul>
        </div>
      </div>`
  },

  sequence: {
    label: 'Sequência',
    html: `
      <div class="docs-section">
        <div class="docs-schema-block">
          <div class="docs-schema-header">Schema — Diagrama de Sequência</div>
          <pre class="docs-code">{
  <span class="k">"type"</span>: <span class="s">"sequence"</span>,
  <span class="k">"title"</span>: <span class="s">"string"</span>,
  <span class="k">"lifelines"</span>: [
    { <span class="k">"id"</span>: <span class="s">"u"</span>,   <span class="k">"name"</span>: <span class="s">"Usuário"</span>,  <span class="k">"kind"</span>: <span class="s">"actor"</span>  },
    { <span class="k">"id"</span>: <span class="s">"srv"</span>, <span class="k">"name"</span>: <span class="s">":Serviço"</span>, <span class="k">"kind"</span>: <span class="s">"object"</span> }
  ],
  <span class="k">"messages"</span>: [                          <span class="c">// índice 0-based</span>
    { <span class="k">"from"</span>: <span class="s">"u"</span>, <span class="k">"to"</span>: <span class="s">"srv"</span>, <span class="k">"label"</span>: <span class="s">"login()"</span>, <span class="k">"type"</span>: <span class="s">"sync"</span> }
  ],
  <span class="k">"fragments"</span>: [                         <span class="c">// opcional</span>
    { <span class="k">"type"</span>: <span class="s">"opt"</span>,  <span class="k">"label"</span>: <span class="s">"..."</span>, <span class="k">"start"</span>: <span class="n">0</span>, <span class="k">"end"</span>: <span class="n">2</span> },
    {
      <span class="k">"type"</span>: <span class="s">"alt"</span>, <span class="k">"label"</span>: <span class="s">"Aprovado"</span>,
      <span class="k">"start"</span>: <span class="n">3</span>, <span class="k">"end"</span>: <span class="n">6</span>,
      <span class="k">"elseLabel"</span>: <span class="s">"Recusado"</span>, <span class="k">"elseStart"</span>: <span class="n">5</span>  <span class="c">// obrigatório para alt</span>
    }
  ]
}</pre>
        </div>
        <div class="docs-rules-row">
          <div class="docs-rule-block">
            <div class="docs-rule-title">Tipos de mensagem</div>
            <table class="docs-table">
              <tr><td><code>sync</code></td><td>síncrona (→)</td></tr>
              <tr><td><code>async</code></td><td>assíncrona (--→)</td></tr>
              <tr><td><code>return</code></td><td>retorno (←)</td></tr>
              <tr><td><code>create</code></td><td>criação de objeto</td></tr>
            </table>
          </div>
          <div class="docs-rule-block">
            <div class="docs-rule-title">Tipos de fragmento</div>
            <table class="docs-table">
              <tr><td><code>opt</code></td><td>opcional</td></tr>
              <tr><td><code>alt</code></td><td>alternativa ⚠️</td></tr>
              <tr><td><code>loop</code></td><td>repetição ⚠️</td></tr>
              <tr><td><code>break</code></td><td>interrupção</td></tr>
              <tr><td><code>par</code></td><td>paralelo</td></tr>
            </table>
          </div>
        </div>
        <div class="docs-alert">
          ⚠️ <code>alt</code> exige <code>elseLabel</code> e <code>elseStart</code> (≥ start e ≤ end).<br>
          ⚠️ <code>loop</code> exige <code>label</code> preenchido.<br>
          ⚠️ Fragmentos devem ser totalmente aninhados ou separados — sobreposição parcial é inválida.
        </div>
      </div>`
  },

  activity: {
    label: 'Atividades',
    html: `
      <div class="docs-section">
        <div class="docs-schema-block">
          <div class="docs-schema-header">Schema — Diagrama de Atividades</div>
          <pre class="docs-code">{
  <span class="k">"type"</span>: <span class="s">"activity"</span>,
  <span class="k">"title"</span>: <span class="s">"string"</span>,
  <span class="k">"nodes"</span>: [
    { <span class="k">"id"</span>: <span class="s">"start"</span>, <span class="k">"type"</span>: <span class="s">"initial"</span>                        },
    { <span class="k">"id"</span>: <span class="s">"a1"</span>,    <span class="k">"type"</span>: <span class="s">"action"</span>,   <span class="k">"label"</span>: <span class="s">"Ação"</span>      },
    { <span class="k">"id"</span>: <span class="s">"d1"</span>,    <span class="k">"type"</span>: <span class="s">"decision"</span>, <span class="k">"label"</span>: <span class="s">"Condição?"</span> },
    { <span class="k">"id"</span>: <span class="s">"f1"</span>,    <span class="k">"type"</span>: <span class="s">"fork"</span>                              },
    { <span class="k">"id"</span>: <span class="s">"j1"</span>,    <span class="k">"type"</span>: <span class="s">"join"</span>                              },
    { <span class="k">"id"</span>: <span class="s">"end"</span>,   <span class="k">"type"</span>: <span class="s">"final"</span>                             }
  ],
  <span class="k">"edges"</span>: [
    { <span class="k">"from"</span>: <span class="s">"start"</span>, <span class="k">"to"</span>: <span class="s">"a1"</span>                     },
    { <span class="k">"from"</span>: <span class="s">"d1"</span>,    <span class="k">"to"</span>: <span class="s">"a1"</span>, <span class="k">"label"</span>: <span class="s">"[sim]"</span> }
  ],
  <span class="k">"swimlanes"</span>: [                               <span class="c">// opcional</span>
    { <span class="k">"name"</span>: <span class="s">"Cliente"</span>, <span class="k">"nodes"</span>: [<span class="s">"a1"</span>] },
    { <span class="k">"name"</span>: <span class="s">"Sistema"</span>, <span class="k">"nodes"</span>: [<span class="s">"d1"</span>] }
  ]
}</pre>
        </div>
        <div class="docs-rules-row">
          <div class="docs-rule-block">
            <div class="docs-rule-title">Tipos de nó</div>
            <table class="docs-table">
              <tr><td><code>initial</code></td><td>início (●)</td></tr>
              <tr><td><code>action</code></td><td>ação (retângulo)</td></tr>
              <tr><td><code>decision</code></td><td>decisão (◇)</td></tr>
              <tr><td><code>fork</code></td><td>bifurcação (═══)</td></tr>
              <tr><td><code>join</code></td><td>junção (═══)</td></tr>
              <tr><td><code>final</code></td><td>fim (⊙)</td></tr>
            </table>
          </div>
          <div class="docs-rule-block">
            <div class="docs-rule-title">Regras de swimlane</div>
            <ul class="docs-list">
              <li>Cada nó pode estar em <strong>apenas um</strong> swimlane</li>
              <li>Nós não listados ficam sem raia</li>
              <li>Omita <code>swimlanes</code> se não quiser raias</li>
            </ul>
          </div>
        </div>
      </div>`
  },

  component: {
    label: 'Componentes',
    html: `
      <div class="docs-section">
        <div class="docs-schema-block">
          <div class="docs-schema-header">Schema — Diagrama de Componentes</div>
          <pre class="docs-code">{
  <span class="k">"type"</span>: <span class="s">"component"</span>,
  <span class="k">"title"</span>: <span class="s">"string"</span>,
  <span class="k">"components"</span>: [
    {
      <span class="k">"name"</span>: <span class="s">"Frontend"</span>,          <span class="c">// obrigatório, único</span>
      <span class="k">"interfaces"</span>: {           <span class="c">// opcional</span>
        <span class="k">"provided"</span>: [<span class="s">"REST API"</span>], <span class="c">// interfaces que expõe</span>
        <span class="k">"required"</span>:  [<span class="s">"Auth"</span>]     <span class="c">// interfaces que consome</span>
      }
    }
  ],
  <span class="k">"connections"</span>: [
    {
      <span class="k">"from"</span>: <span class="s">"Frontend"</span>,         <span class="c">// deve existir em components[]</span>
      <span class="k">"interface"</span>: <span class="s">"Auth"</span>,       <span class="c">// opcional</span>
      <span class="k">"to"</span>: <span class="s">"Backend"</span>             <span class="c">// deve existir em components[]</span>
    }
  ]
}</pre>
        </div>
        <div class="docs-rule-block">
          <div class="docs-rule-title">Regras</div>
          <ul class="docs-list">
            <li>Nomes de componentes devem ser únicos</li>
            <li><code>from</code> e <code>to</code> das conexões devem referenciar nomes em <code>components[]</code></li>
            <li><code>interface</code> na conexão é opcional (nome da interface usada)</li>
            <li><code>provided</code> e <code>required</code> são listas de strings — opcionais</li>
          </ul>
        </div>
      </div>`
  }
};

// ── Lógica do modal ────────────────────────────────────────────────────────

function setupDocsModal() {
  const modal   = document.getElementById('docs-modal');
  const body    = document.getElementById('docs-body');
  const btnOpen = document.getElementById('btn-docs');
  const btnClose = document.getElementById('docs-close');
  const btnCopy = document.getElementById('docs-copy-prompt');
  const tabs    = document.querySelectorAll('.docs-tab');

  // Renderiza aba inicial
  renderTab('intro');

  // Troca de aba
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      renderTab(tab.dataset.tab);
    });
  });

  function renderTab(tabId) {
    const tab = TABS[tabId];
    if (!tab) return;
    body.innerHTML = tab.html;

    // Cards clicáveis na aba "Geral"
    body.querySelectorAll('.docs-type-card[data-tab]').forEach(card => {
      card.addEventListener('click', () => {
        const targetTab = document.querySelector(`.docs-tab[data-tab="${card.dataset.tab}"]`);
        if (targetTab) targetTab.click();
      });
    });
  }

  // Abrir
  btnOpen.addEventListener('click', () => {
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  });

  // Fechar
  function closeModal() {
    modal.classList.add('hidden');
    document.body.style.overflow = '';
  }

  btnClose.addEventListener('click', closeModal);

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.classList.contains('hidden')) closeModal();
  });

  // Copiar prompt
  btnCopy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(PROMPT_COMPLETO);
      btnCopy.textContent = '✓ Copiado!';
      setTimeout(() => {
        btnCopy.innerHTML = `<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><path d="M4 2h7l3 3v9H4V2zm5 0v3h3M2 4v10h9"/></svg> Copiar prompt completo para IA`;
      }, 2000);
    } catch {
      btnCopy.textContent = 'Erro ao copiar';
    }
  });
}

module.exports = { setupDocsModal };
