
import { apiRequest } from './api'

export interface EmergencyMessage {
  id: number
  content: string
  priority: 'UNCLASSIFIED' | 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL'
  status: MessageStatus
  created_at: string
  updated_at: string
}
export interface MessageEvent {
  id: number
  message_id: number
  actor_id: number | null
  event_type: string
  old_value: string | null
  new_value: string | null
  details: string | null
  created_at: string
}

export interface ReviewResponse {
  message_id: number
  status: string
}

export type MessageStatus =
  | 'NEW'
  | 'IN_REVIEW'
  | 'IN_PROGRESS'
  | 'RESOLVED'
  | 'CLOSED'

export function getMessages(token: string): Promise<EmergencyMessage[]> {
  return apiRequest<EmergencyMessage[]>('/api/messages', {}, token)
}

export function getMessage(
  id: number,
  token: string,
): Promise<EmergencyMessage> {
  return apiRequest<EmergencyMessage>(`/api/messages/${id}`, {}, token)
}

export function getMessageEvents(
  id: number,
  token: string,
): Promise<MessageEvent[]> {
  return apiRequest<MessageEvent[]>(`/api/messages/${id}/events`, {}, token)
}

export function recordMessageReview(
  id: number,
  token: string,
): Promise<ReviewResponse> {
  return apiRequest<ReviewResponse>(
    `/api/messages/${id}/review`,
    { method: 'POST' },
    token,
  )
}

export function updateMessageStatus(
  id: number,
  status: MessageStatus,
  token: string,
  reason?: string,
): Promise<EmergencyMessage> {
  return apiRequest<EmergencyMessage>(
    `/api/messages/${id}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status, reason }),
    },
    token,
  )
}


export interface CreateMessagePayload {
  content: string
  location_text: string
}

export function submitPublicMessage(
  payload: CreateMessagePayload,
): Promise<EmergencyMessage> {
  return apiRequest<EmergencyMessage>(
    '/api/messages',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  )
}



export type MessagePriority =
  | 'LOW'
  | 'MODERATE'
  | 'HIGH'
  | 'CRITICAL'

export function updateMessagePriority(
  id: number,
  priority: MessagePriority,
  token: string,
  reason?: string,
): Promise<EmergencyMessage> {
  return apiRequest<EmergencyMessage>(
    `/api/messages/${id}/priority`,
    {
      method: 'PATCH',
      body: JSON.stringify({ priority, reason }),
    },
    token,
  )
}

export type SuggestedPriority =
  | 'UNCLASSIFIED'
  | 'LOW'
  | 'MODERATE'
  | 'HIGH'
  | 'CRITICAL'

export type SuggestedCategory =
  | 'MEDICAL'
  | 'FIRE'
  | 'CRIME'
  | 'ACCIDENT'
  | 'HAZARD'
  | 'OTHER'
  | 'UNKNOWN'

export interface MessageTriageResult {
  id: number
  message_id: number
  requested_by_operator_id: number | null
  suggested_priority: SuggestedPriority
  suggested_category: SuggestedCategory
  explanation: string
  confidence: number
  model_name: string
  created_at: string
}

export function getMessageTriageHistory(
  id: number,
  token: string,
): Promise<MessageTriageResult[]> {
  return apiRequest<MessageTriageResult[]>(
    `/api/messages/${id}/triage`,
    {},
    token,
  )
}

export function runMessageTriage(
  id: number,
  token: string,
): Promise<{
  suggested_priority: SuggestedPriority
  suggested_category: SuggestedCategory
  explanation: string
  confidence: number
}> {
  return apiRequest(
    `/api/messages/${id}/triage`,
    { method: 'POST' },
    token,
  )
}