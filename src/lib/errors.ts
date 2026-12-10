export type AppErrorCode =
  | 'auth' // 로그인 실패 · 로그인 만료
  | 'network' // 연결 실패
  | 'permission' // 권한 없음
  | 'not_found' // 대상 없음
  | 'duplicate' // 이미 있음
  | 'in_use' // 다른 곳에서 쓰는 중이라 지울 수 없음
  | 'invalid' // 입력값 문제
  | 'unknown'

/** 화면에 그대로 보여 줄 수 있는 한국어 메시지를 가진 오류. 서비스 함수는 이 오류만 던집니다. */
export class AppError extends Error {
  readonly code: AppErrorCode

  constructor(code: AppErrorCode, message: string, cause?: unknown) {
    super(message, { cause })
    this.name = 'AppError'
    this.code = code
  }
}

const KNOWN: Record<string, [AppErrorCode, string]> = {
  // 로그인
  invalid_credentials: ['auth', '이메일 또는 비밀번호가 맞지 않아요.'],
  email_not_confirmed: ['auth', '이메일 인증이 끝나지 않은 계정이에요.'],
  session_not_found: ['auth', '로그인이 만료됐어요. 다시 로그인해 주세요.'],
  refresh_token_not_found: ['auth', '로그인이 만료됐어요. 다시 로그인해 주세요.'],
  over_request_rate_limit: ['auth', '시도가 너무 많아요. 잠시 후 다시 해 주세요.'],
  over_email_send_rate_limit: ['auth', '메일을 너무 자주 보냈어요. 잠시 후 다시 해 주세요.'],
  weak_password: ['invalid', '비밀번호가 너무 약해요.'],
  same_password: ['invalid', '지금 쓰는 비밀번호와 달라야 해요.'],
  PGRST301: ['auth', '로그인이 만료됐어요. 다시 로그인해 주세요.'],
  PGRST303: ['auth', '로그인이 만료됐어요. 다시 로그인해 주세요.'],
  // DB
  PGRST116: ['not_found', '찾는 내역이 없어요.'],
  '42501': ['permission', '권한이 없어요. 다시 로그인해 주세요.'],
  '23505': ['duplicate', '이미 같은 이름이나 내역이 있어요.'],
  '23503': ['in_use', '쓰고 있는 곳이 있어 처리할 수 없어요.'],
  '23514': ['invalid', '입력값이 올바르지 않아요.'],
  '23502': ['invalid', '필수 항목이 비어 있어요.'],
  '22P02': ['invalid', '입력 형식이 올바르지 않아요.'],
  '22003': ['invalid', '숫자가 너무 커요.'],
}

function field(error: unknown, name: 'code' | 'message' | 'name'): string {
  if (typeof error !== 'object' || error === null) return ''
  const value = (error as Record<string, unknown>)[name]
  return typeof value === 'string' ? value : ''
}

/** 어떤 오류든 AppError 로 */
export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error
  // 연결 대상이 잘못된 입력 (예: 지출에 수입 분류를 고름)
  // DB 가 직접 보내는 안내 (예: '반복 기록에서 쓰는 분류는 숨길 수 없어요.')
  if (field(error, 'code') === 'P0001' && field(error, 'message')) {
    return new AppError('invalid', field(error, 'message'), error)
  }
  if (field(error, 'code') === '23503' && field(error, 'message').startsWith('insert or update')) {
    return new AppError('invalid', '선택한 항목을 다시 확인해 주세요.', error)
  }
  const known = KNOWN[field(error, 'code')]
  if (known) return new AppError(known[0], known[1], error)
  const text = `${field(error, 'name')} ${field(error, 'message')}`
  if (/fetch|network|load failed|timeout/i.test(text)) {
    return new AppError('network', '인터넷 연결을 확인해 주세요.', error)
  }
  return new AppError('unknown', '문제가 생겼어요. 잠시 후 다시 해 주세요.', error)
}

/** Supabase 응답에서 data 만 꺼냅니다. 오류면 AppError 를 던집니다. */
export function unwrap<T>(result: { data: T; error: unknown }): NonNullable<T> {
  if (result.error) throw toAppError(result.error)
  const { data } = result
  if (data === null || data === undefined) throw new AppError('not_found', '찾는 내역이 없어요.')
  return data
}

/** data 를 쓰지 않는 응답용 */
export function assertOk(result: { error: unknown }): void {
  if (result.error) throw toAppError(result.error)
}
