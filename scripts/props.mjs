import ts from 'typescript'
import { writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'

const config = ts.readConfigFile('tsconfig.json', ts.sys.readFile)
const { options, fileNames } = ts.parseJsonConfigFileContent(config.config, ts.sys, '.')
const program = ts.createProgram(fileNames, options)
const checker = program.getTypeChecker()
const source = program.getSourceFile('packages/ui/src/controls/registry.ts')
const registry = checker
  .getExportsOfModule(checker.getSymbolAtLocation(source))
  .find((x) => x.name === 'components')
const entries = checker.getTypeArguments(checker.getTypeOfSymbol(registry))
const settings = program
  .getSourceFile('packages/ui/src/types.ts')
  .statements.find((s) => s.name?.text === 'Settings')
const shared = new Set(['options', ...settings.members.map((m) => m.name.text)])
const propMap = {}
for (const entry of entries) {
  const component = checker.getTypeOfSymbol(entry.getProperty('Component'))
  const signature = component.getCallSignatures()[0]
  const param = signature.getParameters()[0]
  const fields = param ? checker.getNonNullableType(checker.getTypeOfSymbol(param)).getProperties() : []
  const id = checker.getTypeOfSymbol(entry.getProperty('id')).value
  propMap[id] = Object.fromEntries(
    fields
      .filter((p) => !shared.has(p.name))
      .map((p) => [
        p.name,
        checker
          .typeToString(checker.getTypeOfSymbol(p), undefined, ts.TypeFormatFlags.NoTruncation)
          .replace(/ \| undefined$/, ''),
      ]),
  )
}
assert(entries.length > 0 && propMap['toggle-switch'].onCheckedChange && propMap['file-upload'].onFiles)
writeFileSync('apps/web/app/docs/component-props.json', JSON.stringify(propMap, null, 2) + '\n')
console.log('Generated prop reference for ' + entries.length + ' components')
