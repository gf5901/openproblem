import type { SelectHTMLAttributes } from 'react'
import { TOPICS, type Topic } from '../../lib/types'
import { NativeSelect } from '../../components'

type Props = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'value' | 'onChange'> & {
  /** '' while nothing is chosen yet: the form then asks for a choice. */
  value: Topic | ''
  onChange: (topic: Topic) => void
}

/** The fixed list of topics, for the post and edit forms. Sits inside a <Field>, which labels it. */
export function TopicSelect({ value, onChange, ...rest }: Props) {
  return (
    <NativeSelect value={value} onChange={(e) => onChange(e.target.value as Topic)} required {...rest}>
      {value === '' && (
        <option value="" disabled>
          Choose a topic
        </option>
      )}
      {TOPICS.map((t) => (
        <option key={t.value} value={t.value}>
          {t.label}
        </option>
      ))}
    </NativeSelect>
  )
}
