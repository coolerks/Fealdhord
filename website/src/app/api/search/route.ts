import { source } from '@/lib/source';
import { createFromSource } from 'fumadocs-core/search/server';
import { createTokenizer as createMandarinTokenizer } from '@orama/tokenizers/mandarin';
import { createTokenizer as createJapaneseTokenizer } from '@orama/tokenizers/japanese';

export const { GET } = createFromSource(source, {
  localeMap: {
    'zh-Hans': {
      components: {
        tokenizer: createMandarinTokenizer(),
      },
    },
    'zh-Hant': {
      components: {
        tokenizer: createMandarinTokenizer(),
      },
    },
    ja: {
      components: {
        tokenizer: createJapaneseTokenizer(),
      },
    },
    ko: 'english',
    en: 'english',
    es: 'spanish',
    fr: 'french',
    de: 'german',
    pt: 'portuguese',
    ru: 'russian',
  },
});
