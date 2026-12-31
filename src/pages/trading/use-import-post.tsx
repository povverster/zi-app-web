import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ApiError } from '../../api/client'
import { useTradePost } from './use-trade-post'

// Import errors name the file, row or asset they are about.
export function useImportPost(errorKey: (error: unknown) => string) {
  const { t } = useTranslation()
  const write = useTradePost(errorKey)
  const [subject, setSubject] = useState('')
  return {
    ...write,
    failed: (error: unknown) =>
      setSubject((error instanceof ApiError && error.subject) || ''),
    message: write.error && <p role="alert">{t(write.error, { subject })}</p>,
  }
}
