import type { Model } from '../lib/types'

export type PledgeModel = Model | 'any'

export const MODEL_LABEL: Record<PledgeModel, string> = {
  claude: 'Claude',
  gpt: 'GPT',
  gemini: 'Gemini',
  any: 'Any',
}

/** CSS colour for a model, from the --model-* tokens. */
export const modelColor = (m: PledgeModel) => `var(--model-${m})`
