import { createI18nMiddleware } from 'fumadocs-core/i18n/middleware';
import { i18n } from '@/lib/i18n';

export default createI18nMiddleware(i18n);

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|app-demo|updates|llms\\.txt|llms-full\\.txt|llms\\.mdx|robots\\.txt|sitemap\\.xml|favicon\\.ico|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|json|md|xml|txt|css|js|woff2?)$).*)',
  ],
};
