import type { Model } from '../lib/types'

export type PledgeModel = Model | 'any'

export const MODEL_LABEL: Record<PledgeModel, string> = {
  claude: 'Claude',
  gpt: 'GPT',
  gemini: 'Gemini',
  any: 'Any',
}

/** CSS fill colour for a model's bar segment, dot or swatch, from the --model-*-fill tokens. */
export const modelColor = (m: PledgeModel) => `var(--model-${m}-fill)`
