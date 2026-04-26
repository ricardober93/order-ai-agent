export interface NotificationTextRequest {
  from: string
  to: string
  text: string
}

export abstract class NotificationTransport {
  abstract sendText(request: NotificationTextRequest): Promise<void>
}
