const { ipcRenderer } = require('electron')

window.addEventListener('DOMContentLoaded', () => {
  const form = document.querySelector('form')
  const input = document.getElementById('password')
  const status = document.getElementById('status')
  form.addEventListener('submit', async event => {
    event.preventDefault()
    if (form.querySelector('button').disabled) return
    form.querySelector('button').disabled = true
    try {
      status.textContent = await ipcRenderer.invoke('activate-computer', input.value)
    } catch { status.textContent = 'Ошибка активации. Попробуйте ещё раз.' }
    input.value = ''
    form.querySelector('button').disabled = false
    input.focus()
  })
})
