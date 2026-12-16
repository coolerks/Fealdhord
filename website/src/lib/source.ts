import { docs } from '@/.source';
import { loader } from 'fumadocs-core/source';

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
});
