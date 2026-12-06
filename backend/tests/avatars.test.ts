/**
 * Avatares pequeños para las listas (Ligas, 2026-12-05): la foto de perfil se reduce a una miniatura WEBP.
 * Ejecutar desde backend/:  bun run tests/avatars.test.ts
 */
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { avatarPath, makeAvatarThumb, AVATAR_SIZE } from '../src/utils/avatars.ts'

let passed = 0
const test = async (name: string, fn: () => void | Promise<void>) => { await fn(); passed++; console.log('ok', name) }

await test('la ruta del avatar lleva el usuario codificado y la versión para el caché', () => {
  assert.equal(avatarPath('simon', 1765000000), '/api/users/simon/avatar?v=1765000000')
  assert.equal(avatarPath('Brayan Molina', 7), '/api/users/Brayan%20Molina/avatar?v=7')
})

await test('una foto grande queda como miniatura WEBP cuadrada y liviana', async () => {
  const big = await sharp({ create: { width: 2400, height: 1600, channels: 3, background: { r: 30, g: 90, b: 200 } } }).jpeg({ quality: 95 }).toBuffer()
  const thumb = await makeAvatarThumb(big)
  const meta = await sharp(thumb).metadata()
  assert.equal(meta.format, 'webp')
  assert.equal(meta.width, AVATAR_SIZE)
  assert.equal(meta.height, AVATAR_SIZE)
  assert.ok(thumb.length < 20_000, `pesa ${thumb.length} bytes`)
})

console.log(`${passed} pruebas pasaron`)
