import { translateUI } from '@/i18n'

const errorKeys = {
  ContextUnavailable: 'chatError_ContextUnavailable',
  ConfigurationError: 'chatError_ConfigurationError',
  ChatModelUnavailable: 'chatError_ChatModelUnavailable',
  ContextWindowExceeded: 'chatError_ContextWindowExceeded',
  ChatReasoningUnavailable: 'chatError_ChatReasoningUnavailable',
  ChatReasoningToolsUnavailable: 'chatError_ChatReasoningToolsUnavailable',
  ProviderHTTPError: 'chatError_ProviderHTTPError',
  CredentialError: 'chatError_CredentialError',
  AuthenticationError: 'chatError_AuthenticationError',
  RateLimitError: 'chatError_RateLimitError',
  Conflict: 'chatError_Conflict',
  ChatGroupUnavailable: 'chatError_ChatGroupUnavailable',
  StorageError: 'chatError_StorageError',
  Timeout: 'chatError_Timeout',
  ArticleReadIncomplete: 'chatError_ArticleReadIncomplete',
  InvalidSkill: 'chatError_InvalidSkill',
  AgentLimitExceeded: 'chatError_AgentLimitExceeded',
  ToolNotAllowed: 'chatError_ToolNotAllowed',
  ChatApprovalRunChanged: 'chatError_ChatApprovalRunChanged',
  ToolPermissionsUnavailable: 'chatError_ToolPermissionsUnavailable',
  ToolCallConflict: 'chatError_ToolCallConflict',
  ResponseLimit: 'chatError_ResponseLimit',
  IncompleteResponse: 'chatError_IncompleteResponse',
  ProviderProtocolError: 'chatError_ProviderProtocolError',
  ModelImageUnsupported: 'chatError_ModelImageUnsupported',
  AttachmentUnavailable: 'chatError_AttachmentUnavailable',
  NoActiveRun: 'chatError_NoActiveRun',
  ValidationError: 'chatError_ValidationError',
} as const

export function chatErrorLabel(code: string) {
  return Object.hasOwn(errorKeys, code) ? translateUI(errorKeys[code as keyof typeof errorKeys]) : ''
}

export function errorText(error: unknown) {
  const message = error instanceof Error ? error.message : ''
  const code = Object.keys(errorKeys).find(key => message.includes(key))
  return code ? chatErrorLabel(code) : translateUI('chatError_Unknown')
}
