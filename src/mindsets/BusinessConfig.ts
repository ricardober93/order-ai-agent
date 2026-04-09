export interface WorkflowPhase {
  name: string
  description: string
}

export interface BusinessConfig {
  description: string
  personality: string
  emotions: string
  workflowPhases: WorkflowPhase[]
  skills: string
  limits: string
}
