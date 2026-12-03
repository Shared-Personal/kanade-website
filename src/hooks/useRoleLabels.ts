import { useMemo } from 'react'
import { ROLE_LABELS, type MemberRole } from '../data/members'
import { useLang } from '../context/LanguageContext'

/** Each role's label in the current language. */
export function useRoleLabels(): Record<MemberRole, string> {
  const { lang } = useLang()
  return useMemo(() => {
    const labels = {} as Record<MemberRole, string>
    for (const role of Object.keys(ROLE_LABELS) as MemberRole[]) labels[role] = ROLE_LABELS[role][lang]
    return labels
  }, [lang])
}
