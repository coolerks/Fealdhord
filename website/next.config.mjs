import { createMDX } from 'fumadocs-mdx/next';

const withMDX = createMDX();

/** @type {import('next').NextConfig} */
const config = {
  reactStrictMode: true,
  images: {
    unoptimized: true,
  },
  async rewrites() {
    return [
      {
        source: '/docs.md',
        destination: '/llms.mdx',
      },
      {
        source: '/docs/:path*.md',
        destination: '/llms.mdx/:path*',
      },
      {
        source: '/:lang(en|zh-Hant|ja|ko|es|fr|de|pt|ru)/docs.md',
        destination: '/llms.mdx?lang=:lang',
      },
      {
        source: '/:lang(en|zh-Hant|ja|ko|es|fr|de|pt|ru)/docs/:path*.md',
        destination: '/llms.mdx/:path*?lang=:lang',
      },
    ];
  },
};

export default withMDX(config);
