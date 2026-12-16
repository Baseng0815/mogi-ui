import { formatCommandLine, parseCommandLine } from './commandLine.ts'

export interface EnvironmentVariable {
  name: string
  value: string
}

export interface LaunchConfiguration {
  systemRoot: string
  executable: string
  architecture: string
  backend: string
  arguments: string[]
  workingDirectory: string
  environment: EnvironmentVariable[]
}

export type LaunchField = keyof LaunchConfiguration
export type LaunchFieldErrors = Partial<Record<LaunchField, string>>

/** `key` identifies the row while its name changes. */
export interface EnvironmentRow extends EnvironmentVariable {
  key: number
}

/** The configuration as the user edits it. The arguments are one command line. */
export interface LaunchDraft extends Omit<LaunchConfiguration, 'arguments' | 'environment'> {
  arguments: string
  environment: EnvironmentRow[]
}

export interface DraftErrors {
  fields: LaunchFieldErrors
  /** Problems with the name of one variable, by row key. */
  environmentRows: Readonly<Record<number, string>>
}

export type ParsedDraft = { configuration: LaunchConfiguration } | { errors: DraftErrors }

const OPTIONAL_FIELDS = ['arguments', 'workingDirectory', 'environment'] as const

export function draftOf(configuration: LaunchConfiguration): LaunchDraft {
  return {
    ...configuration,
    arguments: formatCommandLine(configuration.arguments),
    environment: configuration.environment.map((variable, key) => ({ ...variable, key })),
  }
}

export function parseDraft(draft: LaunchDraft): ParsedDraft {
  const fields: LaunchFieldErrors = {}
  if (isBlank(draft.systemRoot)) fields.systemRoot = 'Enter the system root.'
  if (isBlank(draft.executable)) fields.executable = 'Enter the executable.'
  if (draft.architecture === '') fields.architecture = 'Select an architecture.'
  if (draft.backend === '') fields.backend = 'Select a backend.'

  const commandLine = parseCommandLine(draft.arguments)
  if ('error' in commandLine) fields.arguments = commandLine.error

  const errors: DraftErrors = { fields, environmentRows: environmentRowErrors(draft.environment) }
  if ('error' in commandLine || hasErrors(errors)) return { errors }

  return {
    configuration: {
      ...draft,
      arguments: commandLine.words,
      environment: draft.environment.map(({ name, value }) => ({ name, value })),
    },
  }
}

/**
 * Returns the choice that the form shows and submits. An unavailable choice gives an empty string,
 * so that the user selects another one, unless only one choice exists.
 */
export function resolveChoice(choice: string, available: readonly string[]): string {
  if (available.length === 1) return available[0]
  return available.includes(choice) ? choice : ''
}

export function nextRowKey(rows: readonly EnvironmentRow[]): number {
  return Math.max(-1, ...rows.map((row) => row.key)) + 1
}

export function hasOptionalValue(draft: LaunchDraft): boolean {
  return OPTIONAL_FIELDS.some((field) => draft[field].length > 0)
}

export function hasOptionalError({ fields, environmentRows }: DraftErrors): boolean {
  return (
    OPTIONAL_FIELDS.some((field) => Boolean(fields[field])) || Object.keys(environmentRows).length > 0
  )
}

export function sameFieldErrors(left: LaunchFieldErrors, right: LaunchFieldErrors): boolean {
  const fields = Object.keys({ ...left, ...right }) as LaunchField[]
  return fields.every((field) => left[field] === right[field])
}

function hasErrors({ fields, environmentRows }: DraftErrors): boolean {
  return Object.keys(fields).length > 0 || Object.keys(environmentRows).length > 0
}

function environmentRowErrors(rows: readonly EnvironmentRow[]): Record<number, string> {
  const errors: Record<number, string> = {}
  const names = new Set<string>()
  for (const { key, name } of rows) {
    if (name === '') {
      errors[key] = 'Enter a name or remove the variable.'
    } else if (name.includes('=')) {
      errors[key] = 'A name cannot contain =.'
    } else if (names.has(name)) {
      errors[key] = `${name} is already set above.`
    }
    names.add(name)
  }
  return errors
}

function isBlank(text: string): boolean {
  return text.trim() === ''
}
