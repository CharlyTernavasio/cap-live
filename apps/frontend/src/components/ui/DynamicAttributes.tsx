'use client'

interface AttributeField {
  key:      string
  label:    string
  type:     'text' | 'select' | 'number'
  options?: string[]
}

interface Props {
  schema:   AttributeField[]
  values:   Record<string, string>
  onChange: (values: Record<string, string>) => void
}

const inputBase = "w-full rounded-lg px-3 py-2 text-sm border focus:outline-none focus:ring-2 focus:ring-violet-300 bg-[#F4F7FC] border-[#D8E2F0] text-[#2F2E2E]"

export function DynamicAttributes({ schema, values, onChange }: Props) {
  if (!schema || schema.length === 0) return null

  function set(key: string, value: string) {
    onChange({ ...values, [key]: value })
  }

  return (
    <div className="grid grid-cols-2 gap-3">
      {schema.map(field => (
        <div key={field.key}>
          <label className="block text-xs font-medium text-[#808085] mb-1.5">{field.label}</label>
          {field.type === 'select' ? (
            <select className={inputBase} value={values[field.key] ?? ''}
              onChange={e => set(field.key, e.target.value)}>
              <option value="">Seleccioná...</option>
              {field.options?.map(o => <option key={o} value={o}>{o}</option>)}
            </select>
          ) : (
            <input
              type={field.type === 'number' ? 'number' : 'text'}
              className={inputBase}
              value={values[field.key] ?? ''}
              onChange={e => set(field.key, e.target.value)}
              placeholder={field.label}
            />
          )}
        </div>
      ))}
    </div>
  )
}
