const { createPrivateKey, createPublicKey, randomUUID, scrypt, sign, verify } = require('node:crypto')
const { execFile } = require('node:child_process')
const { mkdir, readFile, rename, rm, writeFile } = require('node:fs/promises')
const path = require('node:path')
const { promisify } = require('node:util')

const run = promisify(execFile)
const derive = promisify(scrypt)
const salt = Buffer.from('2437d39918bdb9e8ee5539c0669ecc5d', 'hex')
const publicKey = createPublicKey({
  key: Buffer.from('302a300506032b6570032100e1f9ed6ca005eb682217a9489e84b462b24a8b9d1a32404d147f9ce2a9a0fcea', 'hex'),
  format: 'der', type: 'spki',
})

async function machineId() {
  let id
  if (process.platform === 'win32') {
    const { stdout } = await run(path.join(process.env.SystemRoot, 'System32', 'reg.exe'),
      ['query', 'HKLM\\SOFTWARE\\Microsoft\\Cryptography', '/v', 'MachineGuid', '/reg:64'], { windowsHide: true })
    id = stdout.match(/MachineGuid\s+REG_SZ\s+([\da-f-]+)/i)?.[1]
  } else if (process.platform === 'darwin') {
    const { stdout } = await run('/usr/sbin/ioreg', ['-rd1', '-c', 'IOPlatformExpertDevice'])
    id = stdout.match(/"IOPlatformUUID"\s*=\s*"([\da-f-]+)"/i)?.[1]
  } else {
    id = (await readFile('/etc/machine-id', 'utf8')).trim()
  }
  if (!id || !/^(?:[\da-f]{32}|[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12})$/i.test(id)) throw new Error('Не удалось определить компьютер.')
  return id.toLowerCase()
}

async function activationStore(userData) {
  const root = process.platform === 'win32' ? process.env.ProgramData
    : process.platform === 'darwin' ? '/Users/Shared' : userData
  const dir = path.join(root, 'KNITU-LogicalConstructor')
  const file = path.join(dir, 'activation-v1.sig')
  const message = Buffer.from('KNITU-LogicalConstructor/v1/' + process.platform + '/' + await machineId())
  return {
    async isActive() {
      try { return verify(null, message, publicKey, await readFile(file)) }
      catch (error) { if (error.code === 'ENOENT') return false; throw error }
    },
    async activate(password) {
      if (typeof password !== 'string' || password.length > 256) return false
      // Ed25519 PKCS#8 prefix for a 32-byte seed. Only the public key ships with the app.
      const seed = await derive(password, salt, 32)
      const der = Buffer.concat([Buffer.from('302e020100300506032b657004220420', 'hex'), seed])
      const key = createPrivateKey({ key: der, format: 'der', type: 'pkcs8' })
      der.fill(0)
      seed.fill(0)
      const signature = sign(null, message, key)
      if (!verify(null, message, publicKey, signature)) return false
      await mkdir(dir, { recursive: true })
      const tmp = file + '.' + randomUUID()
      try {
        await writeFile(tmp, signature, { flag: 'wx', mode: 0o644 })
        await rename(tmp, file)
      } finally { await rm(tmp, { force: true }) }
      return true
    },
  }
}

module.exports = { activationStore }
