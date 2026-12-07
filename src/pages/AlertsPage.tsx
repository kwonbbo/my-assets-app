import { useState } from 'react'
import { useSheet } from '../layout/navigation'
import { Page } from '../layout/Page'
import { toAppError } from '../lib/errors'
import { useAlertKeyInfo, useAlerts, useDismissAlert, useRotateAlertKey } from '../queries'
import { ALERT_URL, type AlertKeyInfo, type CardAlert } from '../services'
import { Card, Row } from '../ui/Card'
import { dayLabel, isOlderThan, timeLabel, won } from '../ui/format'
import { QueryState } from '../ui/QueryState'
import { Sheet } from '../ui/Sheet'
import { showToast } from '../ui/toast-store'

/** MacroDroid 에 그대로 붙여 넣는 값 */
const HEADER_NAME = 'x-alert-key'
const BODY = '앱={not_app_name}\n제목={not_title}\n{notification}\n{not_big_text}'
const CONTENT_TYPE = 'text/plain; charset=utf-8'
/** 이 모양의 알림만 폰 밖으로 나갑니다. 다른 문자와 카톡은 보내지 않습니다. */
const FILTER = '(?s).*(신한카드\\(\\d{4}\\)|삼성\\d{4})(승인|취소|거절).*'

/** 카드 알림 자동 기록: 연결 상태, 읽지 못한 알림, 최근 알림 */
export function AlertsPage() {
  const key = useAlertKeyInfo()
  const alerts = useAlerts()
  return (
    <Page title="카드 알림" back="/more">
      <div className="mx-auto grid max-w-page grid-cols-1 gap-stack">
        {key.data === undefined ? <QueryState query={key} /> : <ConnectionCard info={key.data} />}
        {alerts.data ? (
          <>
            {alerts.data.unread.length > 0 && (
              <Card title="읽지 못한 알림">
                {alerts.data.unread.map((alert) => (
                  <UnreadAlert key={alert.id} alert={alert} />
                ))}
              </Card>
            )}
            {alerts.data.recent.length > 0 && (
              <Card title="최근 알림">
                {alerts.data.recent.map((alert) => (
                  <RecentAlert key={alert.id} alert={alert} />
                ))}
              </Card>
            )}
          </>
        ) : (
          <QueryState query={alerts} />
        )}
      </div>
    </Page>
  )
}

function statusText(info: AlertKeyInfo | null): { title: string; detail: string; warn?: boolean } {
  if (!info) return { title: '아직 연결하지 않았어요', detail: '키를 만들어 MacroDroid에 넣으면 카드 결제가 자동으로 기록돼요.' }
  if (!info.lastUsedAt) return { title: '첫 알림을 기다리고 있어요', detail: `${timeLabel(info.createdAt)}에 키를 만들었어요.` }
  if (isOlderThan(info.lastUsedAt, 3)) {
    return { title: '3일 넘게 알림이 없어요', detail: `마지막 알림 ${timeLabel(info.lastUsedAt)}. MacroDroid가 켜져 있는지 확인해 주세요.`, warn: true }
  }
  return { title: '연결됐어요', detail: `마지막 알림 ${timeLabel(info.lastUsedAt)}` }
}

function ConnectionCard({ info }: { info: AlertKeyInfo | null }) {
  const [sheet, setSheet] = useState(false)
  const status = statusText(info)
  return (
    <Card>
      <h2 className={`text-heading ${status.warn ? 'text-warn' : ''}`}>{status.title}</h2>
      <p className="pt-1 text-sub text-t2">{status.detail}</p>
      <button
        type="button"
        onClick={() => setSheet(true)}
        className={`mt-4 h-button w-full rounded-button font-semibold ${info ? 'bg-field text-t2' : 'bg-primary text-on-primary active:bg-primary-press'}`}
      >
        {info ? '키 새로 만들기' : '연결 키 만들기'}
      </button>
      <details className="mt-2">
        <summary className="min-h-touch py-3 text-sub font-semibold text-t2">MacroDroid에 넣을 값</summary>
        <CopyRow label="알림 필터 (정규식)" value={FILTER} />
        <CopyRow label="주소 (POST)" value={ALERT_URL} />
        <CopyRow label="헤더 이름" value={HEADER_NAME} />
        <CopyRow label="본문 형식" value={CONTENT_TYPE} />
        <CopyRow label="본문" value={BODY} />
      </details>
      {sheet && <KeySheet replacing={info !== null} onClose={() => setSheet(false)} />}
    </Card>
  )
}

async function copy(value: string) {
  try {
    await navigator.clipboard.writeText(value)
    showToast('복사했어요')
  } catch {
    showToast('복사하지 못했어요. 글자를 길게 눌러 복사해 주세요')
  }
}

function CopyRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 border-t border-line py-2">
      <div className="min-w-0 flex-1">
        <p className="text-caption text-t3">{label}</p>
        <p className="text-sub break-all whitespace-pre-line select-all">{value}</p>
      </div>
      <button
        type="button"
        onClick={() => void copy(value)}
        aria-label={`${label} 복사`}
        className="-mr-2 min-h-touch shrink-0 px-2 text-sub font-semibold text-primary-text"
      >
        복사
      </button>
    </div>
  )
}

function KeySheet({ replacing, onClose }: { replacing: boolean; onClose: () => void }) {
  const rotate = useRotateAlertKey()
  const key = rotate.data
  // 처음 만들 때 물었던 문구가 만든 뒤에 바뀌지 않게
  const [wasReplacing] = useState(replacing)

  return (
    <Sheet title={key ? '연결 키' : wasReplacing ? '키를 새로 만들까요?' : '연결 키를 만들까요?'} onClose={onClose} keepOpen={Boolean(key)}>
      <div className="overflow-y-auto px-card pb-4">
        {key ? (
          <>
            <p className="py-3 text-t2">
              지금 한 번만 보여요. 복사해서 MacroDroid의 헤더 값에 바로 붙여 넣어 주세요. 다른 사람이나 채팅에는 보내지 마세요.
            </p>
            <p className="rounded-field bg-field p-4 text-sub break-all select-all">{key}</p>
            <button
              type="button"
              onClick={() => void copy(key)}
              className="mt-4 h-button w-full rounded-button bg-primary font-semibold text-on-primary active:bg-primary-press"
            >
              키 복사
            </button>
          </>
        ) : (
          <>
            <p className="py-4 text-t2">
              {wasReplacing
                ? '지금 쓰는 키는 바로 멈춰요. MacroDroid에 새 키를 넣을 때까지 카드 알림이 기록되지 않아요.'
                : '이 키로는 카드 알림을 보내기만 할 수 있어요. 자산을 볼 수는 없어요.'}
            </p>
            {rotate.error && (
              <p role="alert" className="pb-2 text-sub text-rise">
                {toAppError(rotate.error).message}
              </p>
            )}
            <div className="flex gap-2">
              <button type="button" onClick={onClose} className="h-button flex-1 rounded-button bg-field font-semibold text-t2">
                취소
              </button>
              <button
                type="button"
                disabled={rotate.isPending}
                onClick={() => rotate.mutate()}
                className="h-button flex-1 rounded-button bg-primary font-semibold text-on-primary active:bg-primary-press"
              >
                {rotate.isPending ? '만드는 중…' : '만들기'}
              </button>
            </div>
          </>
        )}
      </div>
    </Sheet>
  )
}

function UnreadAlert({ alert }: { alert: CardAlert }) {
  const sheet = useSheet()
  const dismiss = useDismissAlert()

  async function submit() {
    try {
      await dismiss.mutateAsync(alert.id)
    } catch (error) {
      showToast(toAppError(error).message)
    }
  }

  return (
    <div className="border-t border-line py-3">
      <p className="text-caption text-t3">
        {[alert.kind === 'cancel' ? '취소된 결제를 찾지 못함' : alert.app, timeLabel(alert.received_at)].filter(Boolean).join(' · ')}
      </p>
      <p className="pt-1 text-sub break-words whitespace-pre-line">{[alert.title, alert.body].filter(Boolean).join('\n')}</p>
      <div className="flex gap-2 pt-2">
        <button
          type="button"
          disabled={dismiss.isPending}
          onClick={() => void submit()}
          className="min-h-touch flex-1 rounded-field bg-field text-sub font-semibold text-t2"
        >
          넘기기
        </button>
        {alert.kind !== 'cancel' && (
          <button
            type="button"
            onClick={() => sheet.open({ add: 'expense' })}
            className="min-h-touch flex-1 rounded-field bg-primary-weak text-sub font-semibold text-primary-text"
          >
            직접 입력
          </button>
        )}
      </div>
    </div>
  )
}

function resultText(alert: CardAlert): string {
  if (alert.kind === 'decline') return '승인 거절'
  if (alert.status === 'dismissed') return '넘김'
  if (!alert.transaction_id) return '지운 내역'
  if (alert.status === 'canceled') return '취소 · 확인 필요'
  return alert.status === 'matched' ? '이미 있던 내역' : '자동 기록'
}

function RecentAlert({ alert }: { alert: CardAlert }) {
  const when = alert.occurred_on
    ? [dayLabel(alert.occurred_on), alert.occurred_time?.slice(0, 5)].filter(Boolean).join(' ')
    : timeLabel(alert.received_at)
  return (
    <Row
      to={alert.transaction_id ? `/ledger/${alert.transaction_id}` : undefined}
      label={alert.merchant || alert.title || '카드 알림'}
      caption={`${when} · ${resultText(alert)}`}
      value={alert.amount === null ? '' : won(alert.amount)}
    />
  )
}
