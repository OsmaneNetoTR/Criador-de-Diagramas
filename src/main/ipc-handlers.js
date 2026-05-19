const { ipcMain, dialog } = require('electron');
const fs = require('fs');

function registerIpcHandlers(mainWindow) {
  ipcMain.handle('save-file', async (event, { content, filePath }) => {
    if (filePath) {
      fs.writeFileSync(filePath, content, 'utf-8');
      return filePath;
    }
    const result = await dialog.showSaveDialog(mainWindow, {
      filters: [
        { name: 'Diagrama JSON', extensions: ['json'] },
        { name: 'Diagrama YAML', extensions: ['yaml', 'yml'] }
      ]
    });
    if (!result.canceled) {
      fs.writeFileSync(result.filePath, content, 'utf-8');
      return result.filePath;
    }
    return null;
  });

  ipcMain.handle('save-file-as', async (event, { content }) => {
    const result = await dialog.showSaveDialog(mainWindow, {
      filters: [
        { name: 'Diagrama JSON', extensions: ['json'] },
        { name: 'Diagrama YAML', extensions: ['yaml', 'yml'] }
      ]
    });
    if (!result.canceled) {
      fs.writeFileSync(result.filePath, content, 'utf-8');
      return result.filePath;
    }
    return null;
  });

  ipcMain.handle('export-file', async (event, { data, format }) => {
    const filters = {
      png: [{ name: 'Imagem PNG', extensions: ['png'] }],
      svg: [{ name: 'Imagem SVG', extensions: ['svg'] }],
      pdf: [{ name: 'Documento PDF', extensions: ['pdf'] }]
    };
    const result = await dialog.showSaveDialog(mainWindow, {
      filters: filters[format] || filters.png
    });
    if (result.canceled) return null;

    try {
      if (format === 'png' || format === 'pdf') {
        const prefix = format === 'png'
          ? 'data:image/png;base64,'
          : 'data:application/pdf;base64,';
        const base64 = data.replace(new RegExp('^data:[^;]+;base64,'), '');
        const buffer = Buffer.from(base64, 'base64');
        fs.writeFileSync(result.filePath, buffer);
      } else {
        fs.writeFileSync(result.filePath, data, 'utf-8');
      }
      return result.filePath;
    } catch (err) {
      throw new Error(`Falha ao gravar arquivo: ${err.message}`);
    }
  });
}

module.exports = { registerIpcHandlers };
