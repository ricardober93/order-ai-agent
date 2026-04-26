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
  explicitWorkflow?: string
  paymentInfo?: {
    bankName: string
    accountNumber: string
    accountType: string
    accountHolder: string
  }
}
