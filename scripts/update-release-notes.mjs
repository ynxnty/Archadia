import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const scriptDirectory = dirname(fileURLToPath(import.meta.url))
const templatePath = resolve(scriptDirectory, '../.github/release/unsigned-build-instructions.md')
const marker = '<!-- archadia:unsigned-build-instructions -->'

export function appendUnsignedBuildInstructions(existingNotes, instructions) {
  if (existingNotes.includes(marker)) {
    return existingNotes
  }

  const trimmedNotes = existingNotes.trim()
  const trimmedInstructions = instructions.trim()
  return trimmedNotes.length > 0
    ? `${trimmedNotes}\n\n${trimmedInstructions}\n`
    : `${trimmedInstructions}\n`
}

const entryPath = process.argv[1] ? resolve(process.argv[1]) : ''

if (entryPath === fileURLToPath(import.meta.url)) {
  const [inputPath, outputPath] = process.argv.slice(2)
  if (!inputPath || !outputPath) {
    console.error('Usage: node scripts/update-release-notes.mjs <input-notes> <output-notes>')
    process.exit(1)
  }

  const existingNotes = readFileSync(inputPath, 'utf8')
  const instructions = readFileSync(templatePath, 'utf8')
  writeFileSync(outputPath, appendUnsignedBuildInstructions(existingNotes, instructions))
}
