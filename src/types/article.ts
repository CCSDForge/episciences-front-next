import { AvailableLanguage } from '@/utils/i18n';

export interface IPartialArticle {
  '@id': string;
  '@type': string;
  paperid: number;
}

export type PartialSectionArticle = IPartialArticle;
export type PartialVolumeArticle = IPartialArticle;

export interface IArticle {
  id: number;
  journalCode?: string;
  title: string;
  abstract?: string | IArticleAbstracts;
  graphicalAbstract?: string;
  authors: IArticleAuthor[];
  publicationDate: string;
  acceptanceDate?: string;
  submissionDate?: string;
  modificationDate?: string;
  isImported?: boolean;
  tag?: string;
  repositoryName: string;
  pdfLink?: string;
  docLink?: string;
  repositoryIdentifier: string;
  keywords?: string[] | IArticleKeywords;
  doi: string;
  volumeId?: number;
  section?: {
    id: number;
    title: Record<AvailableLanguage, string>;
  };
  references?: IArticleReference[];
  citedBy?: IArticleCitedBy[];
  relatedItems?: IArticleRelatedItem[];
  fundings?: IArticleFunding[];
  license?: string;
  /** Human-readable license name provided by the API (e.g. "Creative Commons Attribution 4.0 International"). */
  licenseName?: string;
  classifications?: IClassificationItem[];
  metrics?: {
    views: number;
    downloads: number;
  };
}

export interface IInstitution {
  name: string;
  rorId?: string;
}

export interface IArticleAuthor {
  fullname: string;
  orcid?: string;
  institutions?: IInstitution[];
}

export type IArticleRecordKeywords = {
  [language in AvailableLanguage]: string[];
};

export interface IArticleKeywords extends IArticleRecordKeywords {}

export type IArticleRecordAbstracts = {
  [language in AvailableLanguage]: string;
};

export interface IArticleAbstracts extends IArticleRecordAbstracts {}

export interface IArticleReference {
  doi?: string;
  citation: string;
}

export interface IArticleCitedBy {
  source: string;
  citations: IArticleCitedByCitation[];
}

export interface IArticleCitedByCitation {
  title: string;
  sourceTitle: string;
  authors: {
    fullname: string;
    orcid?: string;
  }[];
  reference: {
    volume: string;
    year: string;
    page: string;
  };
  doi: string;
}

export interface IArticleRelatedItem {
  value: string;
  identifierType: string;
  relationshipType: string;
  citation?: string;
}

/** Funding of an article, normalized from `database.current.fundings` (absent fields are unknown). */
export interface IArticleFunding {
  funder?: {
    name?: string;
    /** Crossref Funder Registry DOI URL, e.g. https://doi.org/10.13039/501100000780 */
    crossrefFunderId?: string;
    /** ROR URL, e.g. https://ror.org/00k4n6c32 */
    ror?: string;
  };
  /** EU framework programme (e.g. "Horizon 2020 Framework Programme"). */
  fundingStream?: string;
  award?: {
    number?: string;
    title?: string;
    acronym?: string;
    /** Grant DOI when known, otherwise the CORDIS project page. */
    uri?: string;
    grantDoi?: string;
    /** Call identifier, e.g. ERC-2014-STG. */
    callId?: string;
  };
  /** Free-text funding statement typed by the depositor, with no structured funder or award. */
  statement?: string;
}

/** Raw funding entry of `PAPERS.DOCUMENT` → `database.current.fundings` (every field may be null). */
export interface IRawFunding {
  funder?: {
    name?: string | null;
    crossref_funder_id?: string | null;
    ror?: string | null;
  } | null;
  funding_stream?: string | null;
  award?: {
    number?: string | null;
    title?: string | null;
    acronym?: string | null;
    uri?: string | null;
    grant_doi?: string | null;
    call_id?: string | null;
    openaire_id?: string | null;
  } | null;
  statement?: string | null;
}

export interface IClassificationItem {
  code: string;
  label: string;
  description: string;
  sourceName: string;
  classificationName: string;
}

export type RawArticle = IPartialArticle &
  IArticle & {
    document: {
      journal?: {
        journal_article: IRawArticleContent;
      };
      database: {
        current: {
          mainPdfUrl: string;
          cited_by?: {
            [key: number]: {
              source_id_name: string;
              citation: {
                [key: number]: {
                  title: string;
                  source_title: string;
                  author: string;
                  volume: string;
                  year: string;
                  page: string;
                  doi: string;
                };
              };
            };
          };
          type?: {
            title: string;
          };
          flag?: string;
          dates: {
            publication_date: string;
            first_submission_date: string;
            modification_date: string;
          };
          graphical_abstract_file?: string;
          files:
            | {
                link: string;
              }
            | {
                link: string;
              }[];
          repository: {
            name: string;
            doc_url: string;
            paper_url: string;
          };
          identifiers: {
            repository_identifier: string;
          };
          volume?: {
            id: number;
          };
          section?: {
            id: number;
            titles: Record<AvailableLanguage, string>;
          };
          journal?: {
            id: number;
            url: string;
            code: string;
            name: string;
          };
          classifications?: {
            msc2020?: {
              [code: string]: {
                code: string;
                label: string;
                description: string;
                source_name: string;
                classification_name: string;
              };
            };
          };
          fundings?: IRawFunding[] | null;
          metrics?: {
            file_count: number;
            page_count: number;
          };
        };
      };
      conference: {
        conference_paper: IRawArticleContent;
      };
    };
  };

interface IRawArticleContent {
  titles: {
    title: string;
  };
  abstract?: {
    value:
      | string
      | {
          value: string;
        }
      | {
          '@xml:lang'?: string;
          '@language'?: string;
          value: string;
        }[];
  };
  contributors: {
    person_name:
      | {
          surname: string;
          '@sequence': string;
          given_name?: string;
          ORCID?: string;
          affiliations?: {
            institution?:
              | {
                  institution_name: string;
                  institution_id?: {
                    '@type': string;
                    value: string;
                  };
                }
              | {
                  institution_name: string;
                  institution_id?: {
                    '@type': string;
                    value: string;
                  };
                }[];
          };
        }
      | {
          surname: string;
          '@sequence': string;
          given_name?: string;
          ORCID?: string;
          affiliations?: {
            institution?:
              | {
                  institution_name: string;
                  institution_id?: {
                    '@type': string;
                    value: string;
                  };
                }
              | {
                  institution_name: string;
                  institution_id?: {
                    '@type': string;
                    value: string;
                  };
                }[];
          };
        }[];
  };
  program?:
    | {
        '@name'?: string;
        assertion?:
          | {
              assertion?: {
                value: string;
              };
            }
          | {
              assertion?: {
                value: string;
              }[];
            };
        license_ref?:
          | {
              value: string;
              name?: string;
              '@applies_to'?: string;
            }
          | {
              value: string;
              name?: string;
              '@applies_to'?: string;
            }[];
        related_item?:
          | {
              inter_work_relation?: {
                '@identifier-type': string;
                '@relationship-type': string;
                value: string;
                unstructured_citation?: string;
              };
              intra_work_relation?: {
                '@identifier-type': string;
                '@relationship-type': string;
                value: string;
                unstructured_citation?: string;
              };
            }
          | {
              inter_work_relation?: {
                '@identifier-type': string;
                '@relationship-type': string;
                value: string;
                unstructured_citation?: string;
              };
              intra_work_relation?: {
                '@identifier-type': string;
                '@relationship-type': string;
                value: string;
                unstructured_citation?: string;
              };
            }[];
      }
    | {
        '@name'?: string;
        assertion?:
          | {
              assertion?: {
                value: string;
              };
            }
          | {
              assertion?: {
                value: string;
              }[];
            };
        license_ref?:
          | {
              value: string;
              name?: string;
              '@applies_to'?: string;
            }
          | {
              value: string;
              name?: string;
              '@applies_to'?: string;
            }[];
        related_item?:
          | {
              inter_work_relation?: {
                '@identifier-type': string;
                '@relationship-type': string;
                value: string;
                unstructured_citation?: string;
              };
              intra_work_relation?: {
                '@identifier-type': string;
                '@relationship-type': string;
                value: string;
                unstructured_citation?: string;
              };
            }
          | {
              inter_work_relation?: {
                '@identifier-type': string;
                '@relationship-type': string;
                value: string;
                unstructured_citation?: string;
              };
              intra_work_relation?: {
                '@identifier-type': string;
                '@relationship-type': string;
                value: string;
                unstructured_citation?: string;
              };
            }[];
      }[];
  citation_list?: {
    citation?: {
      doi: string;
      unstructured_citation: string;
    }[];
  };
  doi_data: {
    doi: string;
    resource: string;
  };
  keywords?: string[] | IArticleKeywords;
  '@language'?: string;
  acceptance_date?: {
    day: string;
    month: string;
    year: string;
  };
}
