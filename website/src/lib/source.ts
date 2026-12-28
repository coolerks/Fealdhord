import { docs } from '@/.source';
import { loader } from 'fumadocs-core/source';
import { i18n } from '@/lib/i18n';

const mdxSource = docs.toFumadocsSource();
const resolvedSource = {
  files:
    typeof mdxSource.files === 'function'
      ? (mdxSource.files as () => unknown[])()
      : mdxSource.files,
} as unknown as ReturnType<typeof docs.toFumadocsSource>;

export const source = loader({
  baseUrl: '/docs',
  source: resolvedSource,
  i18n,
});
