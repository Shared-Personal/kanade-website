import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { useSEO } from '../hooks/useSEO'
import { useLang } from '../context/LanguageContext'
import { SITE_URL } from '../data/config'
import { notFoundSeo } from '../seo/pages'

const NOT_FOUND_SEO = notFoundSeo(SITE_URL)

export default function NotFound() {
  const { t } = useLang()
  useSEO(NOT_FOUND_SEO)
  return (
    <div className="pt-40 pb-24 px-6 text-center">
      <h1 className="section-title">{t('ページが見つかりません', 'Page not found')}</h1>
      <p className="text-kanade-sand/70 mb-8">
        {t('お探しのページは移動または削除された可能性があります。', 'The page you were looking for may have moved or no longer exists.')}
      </p>
      <Link to="/" className="btn-primary inline-flex items-center gap-2 text-xs py-2 px-5">
        <ArrowLeft size={14} />
        {t('ホームへ戻る', 'Back to Home')}
      </Link>
    </div>
  )
}
