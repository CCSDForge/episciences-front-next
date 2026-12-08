import React from 'react';
import Image from 'next/image';
import { IArticle, IArticleAuthor, IInstitution } from '@/types/article';
import { IVolume } from '@/types/volume';
import { INTER_WORK_RELATIONSHIP, getArticleTypeLabel } from '@/utils/article';
import { BREADCRUMB_PATHS } from '@/config/paths';
import { MAX_BREADCRUMB_TITLE } from '@/config/constants';
import { truncate } from '@/utils/string';
import { Translations, t } from '@/utils/server-i18n';
import { AvailableLanguage, defaultLanguage } from '@/utils/i18n';
import Breadcrumb from '@/components/Breadcrumb/Breadcrumb';
import MathJax from '@/components/MathJax/MathJax';
import ArticleDetailsSidebarServer from './components/ArticleDetailsSidebarServer';
import CollapsibleInstitutions from './components/CollapsibleInstitutions';
import AbstractSection from './components/AbstractSection';
import KeywordsSection from './components/KeywordsSection';
import ClassificationsSection from './components/ClassificationsSection';
import LinkedPublicationsSectionServer from './components/LinkedPublicationsSectionServer';
import CitedBySection from './components/CitedBySection';
import ReferencesSection from './components/ReferencesSection';
import PreviewSection from './components/PreviewSection';
import CollapsibleSectionWrapper from './components/CollapsibleSectionWrapper';
import SignpostingLinks from '@/components/SignpostingLinks/SignpostingLinks';
import JsonLd from '@/components/Meta/JsonLd';
import { generateScholarlyArticleJsonLd } from '@/utils/schema';
import { RepositoryPreview } from '@/types/repository-preview';
import { IRecommendedArticle } from '@/services/recommendedArticles';
import './ArticleDetails.scss';

interface ArticleDetailsServerProps {
  readonly article: IArticle;
  readonly id: string;
  readonly journalId?: string;
  readonly relatedVolume?: IVolume | null;
  readonly metadataCSL?: string | null;
  readonly metadataBibTeX?: string | null;
  readonly translations: Translations;
  readonly language?: string;
  /** Server-resolved repository previews (e.g. Nakala), keyed by `${identifierType}-${value}`. */
  readonly repositoryPreviews?: Record<string, RepositoryPreview>;
  /** Up to 5 random articles from the same volume; the sidebar block is hidden when empty. */
  readonly recommendedArticles?: IRecommendedArticle[];
}

interface EnhancedArticleAuthor extends IArticleAuthor {
  institutionsKeys: number[];
}

const isNonBlankString = (value: unknown): boolean =>
  typeof value === 'string' && value.trim().length > 0;

/**
 * True when KeywordsSection has at least one keyword to render.
 * Object values may be arrays or plain strings: the API returns untagged
 * keywords (e.g. HAL domains) as strings under numeric keys ("0", "1").
 */
export function hasDisplayableKeywords(keywords: unknown): boolean {
  if (Array.isArray(keywords)) return keywords.some(isNonBlankString);
  if (!keywords || typeof keywords !== 'object') return false;
  return Object.values(keywords).some(value =>
    Array.isArray(value) ? value.some(isNonBlankString) : isNonBlankString(value)
  );
}

enum ARTICLE_SECTION {
  GRAPHICAL_ABSTRACT = 'graphicalAbstract',
  ABSTRACT = 'abstract',
  KEYWORDS = 'keywords',
  MSC_CLASSIFICATIONS = 'mscClassifications',
  REFERENCES = 'references',
  LINKED_PUBLICATIONS = 'linkedPublications',
  CITED_BY = 'citedBy',
  PREVIEW = 'preview',
}

export default function ArticleDetailsServer({
  article,
  id,
  journalId,
  relatedVolume,
  metadataCSL,
  metadataBibTeX,
  translations,
  language,
  repositoryPreviews,
  recommendedArticles,
}: ArticleDetailsServerProps): React.JSX.Element {
  // Process authors and institutions
  const allAuthors: EnhancedArticleAuthor[] = [];
  const allInstitutionsMap = new Map<string, IInstitution>();

  article.authors.forEach(author => {
    const enhancedAuthor: EnhancedArticleAuthor = { ...author, institutionsKeys: [] };

    author.institutions?.forEach(institution => {
      if (!allInstitutionsMap.has(institution.name)) {
        allInstitutionsMap.set(institution.name, institution);
      }

      const institutionIndex = Array.from(allInstitutionsMap.keys()).indexOf(institution.name);
      enhancedAuthor.institutionsKeys.push(institutionIndex);
    });

    allAuthors.push(enhancedAuthor);
  });

  const institutions = Array.from(allInstitutionsMap.values());

  // Pass metadata to client-side component for dynamic citation generation
  // Don't generate citations server-side, let the client handle it

  const rvcode =
    journalId || process.env.NEXT_PUBLIC_JOURNAL_RVCODE || process.env.NEXT_PUBLIC_RVCODE || '';

  // Single title + authors block (one <h1>): the CSS grid places it above the sidebar on mobile
  // and at the top of the main column on desktop (ArticleDetails.scss).
  const renderArticleTitleAndAuthors = (): React.JSX.Element => {
    return (
      <div className="articleDetails-content-header">
        <h1 className="articleDetails-content-article-title">
          <MathJax>{article?.title}</MathJax>
        </h1>
        {allAuthors.length > 0 && (
          <CollapsibleInstitutions
            authors={allAuthors}
            institutions={institutions}
            toggleLabel={t('pages.articleDetails.authorAffiliations', translations)}
          />
        )}
      </div>
    );
  };

  const getGraphicalAbstractSection = (): React.JSX.Element | null => {
    const graphicalAbstractURL =
      rvcode && article?.graphicalAbstract
        ? `https://${rvcode}.episciences.org/public/documents/${article.id}/${article?.graphicalAbstract}`
        : null;

    // Intrinsic dimensions are unknown (API file, no server-side probing): the image fills a
    // reserved box (ArticleDetails.scss) so it never pushes the abstract down once decoded. It is
    // above the fold and the Desktop LCP element, hence eager loading with a high fetch priority
    // (Next.js 16: `preload`/`priority` are not needed for that).
    return graphicalAbstractURL ? (
      <div className="articleDetails-content-article-section-content-graphicalAbstract">
        <Image
          src={graphicalAbstractURL}
          className="articleDetails-content-article-section-content-graphicalAbstract-image"
          alt="Graphical Abstract"
          fill
          sizes="(max-width: 768px) 100vw, 800px"
          loading="eager"
          fetchPriority="high"
        />
      </div>
    ) : null;
  };

  const getAbstractSection = (): React.JSX.Element | null => {
    if (!article?.abstract) {
      return null;
    }

    return (
      <AbstractSection
        abstractData={article.abstract}
        currentLanguage={(language || defaultLanguage) as string}
      />
    );
  };

  const getKeywordsSection = (): React.JSX.Element | null => {
    if (!article || !hasDisplayableKeywords(article.keywords)) {
      return null;
    }

    return (
      <KeywordsSection
        keywordsData={article.keywords}
        currentLanguage={(language || defaultLanguage) as AvailableLanguage}
      />
    );
  };

  const getClassificationsSection = (): React.JSX.Element | null => {
    if (!article?.classifications || article.classifications.length === 0) {
      return null;
    }

    return <ClassificationsSection classifications={article.classifications} />;
  };

  const getLinkedPublicationsSection = (): React.JSX.Element | null => {
    if (!article?.relatedItems || article.relatedItems.length === 0) {
      return null;
    }

    // Filter out specific relationship types to match LinkedPublicationsSectionServer logic
    const filteredItems = article.relatedItems.filter(
      relatedItem =>
        relatedItem.relationshipType !== INTER_WORK_RELATIONSHIP.IS_SAME_AS &&
        relatedItem.relationshipType !== INTER_WORK_RELATIONSHIP.HAS_PREPRINT
    );

    // If no items remain after filtering, return null
    if (filteredItems.length === 0) {
      return null;
    }

    return (
      <LinkedPublicationsSectionServer
        relatedItems={article.relatedItems}
        translations={translations}
        language={language}
        repositoryPreviews={repositoryPreviews}
      />
    );
  };

  const getReferencesSection = (): React.JSX.Element | null => {
    return article?.references && article.references.length > 0 ? (
      <ReferencesSection references={article.references} />
    ) : null;
  };

  const getCitedBySection = (): React.JSX.Element | null => {
    return article?.citedBy && article.citedBy.length > 0 ? (
      <CitedBySection citedBy={article.citedBy} />
    ) : null;
  };

  const getPreviewSection = (): React.JSX.Element | null => {
    if (!article?.pdfLink || !article?.id) {
      return null;
    }

    return (
      <PreviewSection
        previewHref={`/${language || defaultLanguage}/articles/${article.id}/preview`}
        title={t('pages.articleDetails.documentPreview', translations)}
      />
    );
  };

  // Helper to render sections with collapsible wrapper
  const renderSection = (
    sectionKey: ARTICLE_SECTION,
    sectionTitle: string,
    sectionContent: React.JSX.Element | null
  ): React.JSX.Element | null => {
    if (!sectionContent) {
      return null;
    }

    return (
      <CollapsibleSectionWrapper title={sectionTitle} sectionKey={sectionKey} initialOpen={true}>
        {sectionContent}
      </CollapsibleSectionWrapper>
    );
  };

  const articleJsonLd = generateScholarlyArticleJsonLd(
    article,
    rvcode,
    language || defaultLanguage,
    relatedVolume
  );

  return (
    <>
      <JsonLd data={articleJsonLd} />
      <SignpostingLinks
        article={article}
        rvcode={rvcode}
        id={id}
        lang={language || defaultLanguage}
      />
      <main className="articleDetails">
        <Breadcrumb
          parents={[
            {
              path: BREADCRUMB_PATHS.home,
              label: `${t('pages.home.title', translations)} > ${t('common.content', translations)} >`,
            },
            {
              path: BREADCRUMB_PATHS.articles,
              label: `${t('pages.articles.title', translations)} >`,
            },
          ]}
          crumbLabel={truncate(article?.title, MAX_BREADCRUMB_TITLE, ' ...')}
          lang={language}
        />

        {article?.tag && (
          <span className="articleDetails-tag">
            {t(getArticleTypeLabel(article.tag), translations)}
          </span>
        )}

        {/* DOM order = reading order: title/authors, sidebar, then sections (no row-reverse). */}
        <div className="articleDetails-content">
          {renderArticleTitleAndAuthors()}
          <ArticleDetailsSidebarServer
            article={article}
            relatedVolume={relatedVolume}
            metadataCSL={metadataCSL}
            metadataBibTeX={metadataBibTeX}
            recommendedArticles={recommendedArticles}
            translations={translations}
            language={language}
            rvcode={rvcode}
          />
          <div className="articleDetails-content-article">
            {renderSection(
              ARTICLE_SECTION.GRAPHICAL_ABSTRACT,
              t('pages.articleDetails.sections.graphicalAbstract', translations),
              getGraphicalAbstractSection()
            )}
            {renderSection(
              ARTICLE_SECTION.ABSTRACT,
              t('pages.articleDetails.sections.abstract', translations),
              getAbstractSection()
            )}
            {renderSection(
              ARTICLE_SECTION.KEYWORDS,
              t('pages.articleDetails.sections.keywords', translations),
              getKeywordsSection()
            )}
            {renderSection(
              ARTICLE_SECTION.MSC_CLASSIFICATIONS,
              t('pages.articleDetails.sections.mscClassifications', translations),
              getClassificationsSection()
            )}
            {renderSection(
              ARTICLE_SECTION.LINKED_PUBLICATIONS,
              t('pages.articleDetails.sections.linkedPublications', translations),
              getLinkedPublicationsSection()
            )}
            {renderSection(
              ARTICLE_SECTION.CITED_BY,
              t('pages.articleDetails.sections.citedBy', translations),
              getCitedBySection()
            )}
            {renderSection(
              ARTICLE_SECTION.PREVIEW,
              t('pages.articleDetails.sections.preview', translations),
              getPreviewSection()
            )}
            {renderSection(
              ARTICLE_SECTION.REFERENCES,
              t('pages.articleDetails.sections.references', translations),
              getReferencesSection()
            )}
          </div>
        </div>
      </main>
    </>
  );
}
