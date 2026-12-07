import { toAppError } from '../lib/errors'

interface Props {
  query: { error: unknown; isFetching: boolean; refetch: () => unknown }
}

/** 아직 데이터가 없을 때: 불러오는 중이거나 오류 */
export function QueryState({ query }: Props) {
  if (!query.error || query.isFetching) return <p className="py-4 text-sub text-t2">불러오는 중…</p>
  return (
    <div role="alert" className="py-4">
      <p>{toAppError(query.error).message}</p>
      <button
        type="button"
        onClick={() => void query.refetch()}
        className="mt-3 min-h-touch rounded-button bg-primary-weak px-5 font-semibold text-primary-text"
      >
        다시 시도
      </button>
    </div>
  )
}
