// точка входа десктопной версии: открывает собранный vite-бандл из dist/
const { app, BrowserWindow, dialog, ipcMain, Menu, shell } = require('electron')
const { copyFile } = require('node:fs/promises')
const path = require('node:path')
const { activationStore } = require('./activation.cjs')

const promptFile = path.join(__dirname, 'activation.html')
const windowIcon = path.join(__dirname, '..', 'dist', 'chip.png')
let activationWindow
let activationPageUrl
let store
let activated = false
let checking = false

ipcMain.handle('activate-computer', async (event, password) => {
  if (!activationWindow || activationWindow.isDestroyed() || event.sender !== activationWindow.webContents ||
      !activationPageUrl || event.senderFrame?.parent !== null ||
      event.senderFrame.url !== activationPageUrl) return 'Активация недоступна.'
  if (checking) return 'Проверка пароля уже выполняется.'
  checking = true
  try {
    if (!await store.activate(password)) return 'Неверный пароль.'
    activated = true
    createWindow()
    if (!activationWindow.isDestroyed()) activationWindow.close()
    return ''
  } catch {
    return 'Не удалось сохранить активацию. Проверьте права записи на этом компьютере.'
  } finally { checking = false }
})

ipcMain.handle('save-document', async (event, filename) => {
  if (!activated) return
  if (typeof filename !== 'string' || filename !== 'shablon-otcheta.docx' && !/^(?:lab-[1-6]|lab-6-[23]|vse-laby|rukovodstvo-polzovatelya)\.pdf$/.test(filename)) return
  const win = BrowserWindow.fromWebContents(event.sender)
  try {
    const result = await dialog.showSaveDialog(win, {
      title: 'Сохранить документ',
      defaultPath: path.join(app.getPath('documents'), filename),
      filters: filename.endsWith('.docx')
        ? [{ name: 'Документ Word', extensions: ['docx'] }]
        : [{ name: 'Документ PDF', extensions: ['pdf'] }],
    })
    if (!result.canceled) await copyFile(path.join(__dirname, '..', 'dist', 'docs', filename), result.filePath)
  } catch (error) {
    dialog.showErrorBox('Не удалось сохранить документ', error.message)
  }
})

function createWindow() {
  if (!activated) {
    activationPageUrl = undefined
    activationWindow = new BrowserWindow({
      width: 580, height: 420, autoHideMenuBar: true, icon: windowIcon,
      webPreferences: { preload: path.join(__dirname, 'activation-preload.cjs'), devTools: false },
    })
    activationWindow.webContents.on('will-navigate', event => event.preventDefault())
    activationWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    // У portable EXE Chromium может открыть страницу по короткому пути Windows.
    // Запоминаем фактический URL первой загрузки из доверенного локального файла.
    activationWindow.webContents.once('did-finish-load', () => {
      activationPageUrl = activationWindow.webContents.getURL()
    })
    activationWindow.loadFile(promptFile)
    return
  }
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    title: 'Конструктор логических схем',
    icon: windowIcon,
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs') },
  })
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\/github\.com\/[a-z\d-]+$/i.test(url)) {
      shell.openExternal(url).catch(error => dialog.showErrorBox('Не удалось открыть профиль GitHub', error.message))
    }
    return { action: 'deny' }
  })
  win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
}

Menu.setApplicationMenu(null)

app.whenReady().then(async () => {
  store = await activationStore(app.getPath('userData'))
  activated = await store.isActive()
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
}).catch(() => {
  dialog.showErrorBox('Активация конструктора', 'Не удалось прочитать данные компьютера или файл активации.')
  app.quit()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
