export const errorLabels: Record<string, string> = {
  ContextUnavailable: '有已选文章无法读取，请重新选择。',
  ConfigurationError: '请先分配聊天模型。',
  ChatModelUnavailable: '所选模型已不可用，请重新选择。',
  ContextWindowExceeded: '本轮内容超过模型上下文限制，请缩短消息或减少附加内容。',
  ChatReasoningUnavailable: '所选思考档位已不可用，请重新选择。',
  ChatReasoningToolsUnavailable: '当前思考档位无法与本轮工具同时使用。请将思考档位设为「使用服务默认」。',
  ProviderHTTPError: '模型服务拒绝了请求，请检查模型设置及思考档位，或稍后重试。',
  CredentialError: '请检查服务的 API 密钥。',
  AuthenticationError: '服务拒绝了当前密钥。',
  RateLimitError: '服务限流，请稍后重试。',
  Conflict: '当前对话还有一条回复正在进行。',
  ChatGroupUnavailable: '分组已不可用，可取消分组后发送。',
  StorageError: '无法保存对话。',
  Timeout: '模型回复超时。',
  ArticleReadIncomplete: '正文尚未读完。可在工具记录中查看已读范围，或要求继续读取。',
  InvalidSkill: '所选技能已不可用，请重新选择。',
  AgentLimitExceeded: '已达到本轮处理上限，已保留部分回复。',
  ToolNotAllowed: '模型请求了未授权的工具。',
  ChatApprovalRunChanged: '当前回复已切换，请重新选择审批方式。',
  ToolPermissionsUnavailable: '无法读取自定义工具权限，请检查「设置 → 权限与终端」。',
  ToolCallConflict: '模型重复使用了工具调用编号。',
  ResponseLimit: '回复超过长度限制，已保留部分内容。',
  IncompleteResponse: '服务提前结束，已保留部分内容。',
  ProviderProtocolError: '服务返回的流式响应不完整或格式有误。',
  ModelImageUnsupported: '当前模型不是多模态模型，不支持图片。',
  AttachmentUnavailable: '有附加文件或文件夹无法读取，请重新选择。',
  NoActiveRun: '当前回复已结束，请直接发送。',
  ValidationError: '请检查消息及附加内容的长度。',
}

export function errorText(error: unknown) {
  const message = error instanceof Error ? error.message : ''
  return Object.entries(errorLabels).find(([code]) => message.includes(code))?.[1] ?? '操作失败，请重试。'
}
