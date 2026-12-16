import { source } from '@/lib/source';
import {
  DocsPage,
  DocsBody,
  DocsDescription,
  DocsTitle,
} from 'fumadocs-ui/page';
import { notFound } from 'next/navigation';
import defaultMdxComponents from 'fumadocs-ui/mdx';
import { RealAppEmbed } from '@/components/RealAppEmbed';
import { LLMCopyButton, ViewOptions } from '@/components/PageActions';
import { getGithubDocPath, getPageLastModified } from '@/lib/llm-text';

export default async function Page(props: {
  params: Promise<{ slug?: string[] }>;
}) {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) notFound();

  const MDX = page.data.body;
  const lastModified = getPageLastModified(page.slugs);
  const githubPath = getGithubDocPath(page.slugs);
  const githubUrl = `https://github.com/coolerks/Fealdhord/blob/main/${githubPath}`;
  const mdUrl = page.url === '/docs' ? '/docs.md' : `${page.url}.md`;

  return (
    <DocsPage
      toc={page.data.toc}
      full={page.data.full}
      lastUpdate={lastModified}
      editOnGithub={{
        owner: 'coolerks',
        repo: 'Fealdhord',
        sha: 'main',
        path: githubPath,
      }}
    >
      <DocsTitle>{page.data.title}</DocsTitle>
      <DocsDescription className="mb-0">{page.data.description}</DocsDescription>
      <div className="mb-6 flex flex-row items-center gap-2 border-b border-fd-border pb-6 pt-3">
        <LLMCopyButton markdownUrl={mdUrl} />
        <ViewOptions markdownUrl={mdUrl} githubUrl={githubUrl} />
      </div>
      <DocsBody>
        <MDX
          components={{
            ...defaultMdxComponents,
            RealAppEmbed,
          }}
        />
      </DocsBody>
    </DocsPage>
  );
}

export async function generateStaticParams() {
  return source.generateParams();
}

export async function generateMetadata(props: {
  params: Promise<{ slug?: string[] }>;
}) {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) notFound();

  const ogUrl = `/api/og?${new URLSearchParams({
    title: page.data.title,
    ...(page.data.description ? { desc: page.data.description } : {}),
  }).toString()}`;

  return {
    title: page.data.title,
    description: page.data.description,
    openGraph: {
      title: page.data.title,
      description: page.data.description,
      images: [{ url: ogUrl, width: 1200, height: 630, alt: page.data.title }],
    },
  };
}
