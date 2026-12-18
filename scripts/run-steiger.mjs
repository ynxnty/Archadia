import { linter, processConfiguration } from 'steiger'
import config from '../steiger.config.mjs'

const target = process.argv[2] ?? './src/renderer'

processConfiguration(config, process.cwd())
const diagnostics = await linter.run(target)

for (const diagnostic of diagnostics) {
  const location = diagnostic.location
  const position = location.start
    ? `:${location.start.line ?? 0}:${location.start.column ?? 0}`
    : ''
  console.error(
    `[${diagnostic.severity}] ${diagnostic.ruleName} ${location.path}${position}\n  ${diagnostic.message}\n  ${diagnostic.getRuleDescriptionUrl(diagnostic.ruleName)}`,
  )
}

if (diagnostics.length > 0) {
  console.error(`\nFound ${diagnostics.length} problem(s).`)
  process.exit(1)
}

console.log('✔ No problems found!')
