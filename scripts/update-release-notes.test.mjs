import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { appendUnsignedBuildInstructions } from './update-release-notes.mjs'

const templatePath = resolve(
  import.meta.dirname,
  '../.github/release/unsigned-build-instructions.md',
)
const template = readFileSync(templatePath, 'utf8')

describe('release notes boilerplate', () => {
  it('keeps first-launch guidance for macOS, Windows, and Linux', () => {
    expect(template).toContain('xattr -cr /Applications/Archadia.app')
    expect(template).toContain('SmartScreen')
    expect(template).toContain('chmod +x Archadia-*.AppImage')
    expect(template).toContain('sudo apt install ./Archadia-*.deb')
  })

  it('appends the unsigned build instructions to existing release notes', () => {
    const notes = "## What's Changed\n\n- Add feature\n"

    expect(appendUnsignedBuildInstructions(notes, template)).toBe(
      `## What's Changed\n\n- Add feature\n\n${template.trim()}\n`,
    )
  })

  it('uses only the instructions when release notes are empty', () => {
    expect(appendUnsignedBuildInstructions('  \n', template)).toBe(`${template.trim()}\n`)
  })

  it('does not duplicate the instructions when they are already present', () => {
    const once = appendUnsignedBuildInstructions("## What's Changed\n", template)

    expect(appendUnsignedBuildInstructions(once, template)).toBe(once)
  })
})
