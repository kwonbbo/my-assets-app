import { useTransaction } from '../queries'
import { QueryState } from '../ui/QueryState'
import { Sheet, useCloseOnce } from '../ui/Sheet'
import { ExpenseSheet } from './ExpenseSheet'

/** 내역 수정. 입력창을 그대로 쓰고 값만 채워 둡니다. */
export function EditSheet({ id, onClose }: { id: string; onClose: () => void }) {
  const transaction = useTransaction(id)
  if (transaction.data) return <ExpenseSheet editing={transaction.data} onClose={onClose} />
  return <Loading query={transaction} onClose={onClose} />
}

function Loading({ query, onClose }: { query: ReturnType<typeof useTransaction>; onClose: () => void }) {
  const { close } = useCloseOnce(onClose)
  return (
    <Sheet title="내역 수정" onClose={close} history={false}>
      <div className="px-card pb-6">
        <QueryState query={query} />
      </div>
    </Sheet>
  )
}
