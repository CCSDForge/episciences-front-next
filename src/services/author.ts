import { apiCall } from './api.helper';
import { logger } from '@/lib/logger';

const log = logger.child({ service: 'author' });
import { getJournalApiUrl } from '@/utils/env-loader';

export interface IFacetAuthor {
  '@id': string;
  values: IAuthor;
}

export interface IAuthor {
  id: string;
  name: string;
  count: number;
}

export interface PaginatedResponseWithAuthorsRange<T> {
  'hydra:member': T[];
  'hydra:totalItems': number;
  'hydra:range'?: Record<string, number>;
}

/**
 * Transformer pour convertir les données brutes d'auteurs en format standardisé
 */
const authorTransformer = (author: IFacetAuthor): IAuthor => ({
  id: author['@id'],
  name: author['values']['name'],
  count: author['values']['count'],
});

export async function fetchAuthors({
  rvcode,
  page = 1,
  itemsPerPage = 10,
  search = '',
  letter = '',
}: {
  rvcode: string;
  page?: number;
  itemsPerPage?: number;
  search?: string;
  letter?: string;
}): Promise<{
  data: IAuthor[];
  totalItems: number;
  range?: Record<string, number>;
  rvcode: string;
  journalName?: string;
}> {
  try {
    // Construction de l'URL comme dans la version originale
    const baseUrl = `browse/authors/?page=${page}&itemsPerPage=${itemsPerPage}&code=${rvcode}`;
    let queryParams = '';

    if (search) queryParams += `&search=${search}`;
    if (letter) queryParams += `&letter=${letter}`;

    const endpoint = `${baseUrl}${queryParams}`;

    const apiRoot = getJournalApiUrl(rvcode);

    // Utiliser le helper API pour faire l'appel
    const response = await apiCall<PaginatedResponseWithAuthorsRange<IFacetAuthor>>(endpoint, {
      apiRoot,
      headers: {
        Accept: 'application/ld+json',
      },
    });

    // Transformer les données
    const data = response['hydra:member'].map(authorTransformer);
    const totalItems = response['hydra:totalItems'];
    const range = response['hydra:range'];

    return {
      data,
      totalItems,
      range,
      rvcode,
      // Dans une version future, on pourrait récupérer le nom du journal ici
      journalName: undefined,
    };
  } catch (error) {
    log.error('Error fetching authors:', error);
    return {
      data: [],
      totalItems: 0,
      rvcode,
    };
  }
}
