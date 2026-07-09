// 将 dist/ 打包成可上传的 Chrome 扩展 zip（manifest.json 位于 zip 根目录）
import { createRequire } from 'module'
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'fs'
import { join, relative, sep } from 'path'
import { fileURLToPath } from 'url'

const require = createRequire(import.meta.url)
const JSZip = require('jszip')

const root = fileURLToPath(new URL('../', import.meta.url))
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const distDir = join(root, 'dist')
const outDir = join(root, 'dist-zip')
const outName = `travel-invoice-v${pkg.version}.zip`
const outPath = join(outDir, outName)

if (!existsSync(distDir)) {
  console.error('[pack] dist/ 不存在，请先执行 npm run build')
  process.exit(1)
}

function walk(dir, base, acc = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    const rel = relative(base, full).split(sep).join('/')
    if (statSync(full).isDirectory()) walk(full, base, acc)
    else acc.push({ full, rel })
  }
  return acc
}

async function main() {
  const files = walk(distDir, distDir)
  if (files.length === 0) {
    console.error('[pack] dist/ 为空，请先执行 npm run build')
    process.exit(1)
  }
  const zip = new JSZip()
  for (const { full, rel } of files) zip.file(rel, readFileSync(full))
  if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true })
  const buf = await zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 9 },
  })
  writeFileSync(outPath, buf)
  console.log(`[pack] 已打包 ${files.length} 个文件 -> dist-zip/${outName} (${(buf.length / 1024).toFixed(1)} KB)`)
}

main().catch((e) => {
  console.error('[pack] 失败:', e)
  process.exit(1)
})