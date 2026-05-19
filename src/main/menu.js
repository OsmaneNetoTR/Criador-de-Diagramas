const { Menu, dialog, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');

function createMenu(mainWindow) {
  const template = [
    {
      label: 'Arquivo',
      submenu: [
        {
          label: 'Novo Diagrama',
          accelerator: 'CmdOrCtrl+N',
          click: () => mainWindow.webContents.send('menu-new')
        },
        {
          label: 'Abrir...',
          accelerator: 'CmdOrCtrl+O',
          click: async () => {
            const result = await dialog.showOpenDialog(mainWindow, {
              filters: [
                { name: 'Diagramas JSON', extensions: ['json'] },
                { name: 'Diagramas YAML', extensions: ['yaml', 'yml'] },
                { name: 'Todos os arquivos', extensions: ['*'] }
              ],
              properties: ['openFile']
            });
            if (!result.canceled && result.filePaths.length > 0) {
              const content = fs.readFileSync(result.filePaths[0], 'utf-8');
              mainWindow.webContents.send('menu-open', {
                content,
                filePath: result.filePaths[0]
              });
            }
          }
        },
        {
          label: 'Salvar',
          accelerator: 'CmdOrCtrl+S',
          click: () => mainWindow.webContents.send('menu-save')
        },
        {
          label: 'Salvar Como...',
          accelerator: 'CmdOrCtrl+Shift+S',
          click: () => mainWindow.webContents.send('menu-save-as')
        },
        { type: 'separator' },
        {
          label: 'Exportar',
          submenu: [
            {
              label: 'Exportar como PNG...',
              accelerator: 'CmdOrCtrl+E',
              click: () => mainWindow.webContents.send('menu-export', 'png')
            },
            {
              label: 'Exportar como SVG...',
              click: () => mainWindow.webContents.send('menu-export', 'svg')
            },
            {
              label: 'Exportar como PDF...',
              click: () => mainWindow.webContents.send('menu-export', 'pdf')
            }
          ]
        },
        { type: 'separator' },
        { role: 'quit', label: 'Sair' }
      ]
    },
    {
      label: 'Editar',
      submenu: [
        { role: 'undo', label: 'Desfazer' },
        { role: 'redo', label: 'Refazer' },
        { type: 'separator' },
        { role: 'cut', label: 'Recortar' },
        { role: 'copy', label: 'Copiar' },
        { role: 'paste', label: 'Colar' },
        { role: 'selectAll', label: 'Selecionar Tudo' }
      ]
    },
    {
      label: 'Templates',
      submenu: [
        {
          label: 'Diagrama de Classes',
          click: () => mainWindow.webContents.send('menu-template', 'class')
        },
        {
          label: 'Diagrama de Caso de Uso',
          click: () => mainWindow.webContents.send('menu-template', 'usecase')
        },
        {
          label: 'Diagrama de Sequencia',
          click: () => mainWindow.webContents.send('menu-template', 'sequence')
        },
        {
          label: 'Diagrama de Atividades',
          click: () => mainWindow.webContents.send('menu-template', 'activity')
        },
        {
          label: 'Diagrama de Componentes',
          click: () => mainWindow.webContents.send('menu-template', 'component')
        }
      ]
    },
    {
      label: 'Visualizar',
      submenu: [
        { role: 'zoomIn', label: 'Aumentar Zoom' },
        { role: 'zoomOut', label: 'Diminuir Zoom' },
        { role: 'resetZoom', label: 'Zoom Original' },
        { type: 'separator' },
        { role: 'togglefullscreen', label: 'Tela Cheia' },
        { type: 'separator' },
        { role: 'toggleDevTools', label: 'Ferramentas do Desenvolvedor' }
      ]
    },
    {
      label: 'Ajuda',
      submenu: [
        {
          label: 'Sobre',
          click: () => {
            dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: 'Sobre',
              message: 'Criador de Diagramas UML v1.0.0',
              detail: 'Ferramenta para criacao de diagramas UML para engenharia de software.\n\nSuporta: Classe, Caso de Uso, Sequencia, Atividades e Componentes.'
            });
          }
        }
      ]
    }
  ];

  return Menu.buildFromTemplate(template);
}

module.exports = { createMenu };
