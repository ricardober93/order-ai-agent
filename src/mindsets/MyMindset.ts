import { IMindsetLlm, mindset, type IMindset, type IMindsetIdentity } from '@wabot-dev/framework'
import { SalesAssistantModule } from '@/modules/sales-assistant'
import { DefaultBusinessConfig } from './DefaultBusinessConfig.ts'
import { TortaBusinessConfig } from './TortaBusinessConfig.ts'
import { type BusinessConfig } from './BusinessConfig.ts'

const businessConfigs: Record<string, BusinessConfig> = {
  default: DefaultBusinessConfig,
  torta: TortaBusinessConfig,
}

function resolveBusinessConfig(): BusinessConfig {
  const configName = process.env.BUSINESS_CONFIG?.trim().toLowerCase() || 'default'
  return businessConfigs[configName] || DefaultBusinessConfig
}

@mindset({ modules: [SalesAssistantModule] })
export class MyMindset implements IMindset {
  private readonly config: BusinessConfig

  constructor() {
    this.config = resolveBusinessConfig()
  }

  async context(): Promise<string> {
    return this.config.description
  }

  async workflow(): Promise<string> {
    // Si está usando TortaBusinessConfig, usar workflow explícito
    if (this.config.explicitWorkflow) {
      return this.config.explicitWorkflow
    }
    return this.config.workflowPhases
      .map((phase, index) => `${index + 1}. ${phase.name}: ${phase.description}`)
      .join(' ')
  }

  async llms(): Promise<IMindsetLlm[]> {
    return [
      {
        model: 'gpt-4o',
        provider: 'openai',
      },
    ]
  }

  async identity(): Promise<IMindsetIdentity> {
    return {
      name: 'BuenMozo',
      language: 'Español',
      personality: this.config.personality,
      emotions: this.config.emotions,
    }
  }

  async skills(): Promise<string> {
    return this.config.skills
  }

  async limits(): Promise<string> {
    return this.config.limits
  }
}
