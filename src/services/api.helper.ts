/**
 * Helper pour standardiser les appels API et faciliter l'intégration
 * avec l'API réelle
 */
import { logger } from '@/lib/logger';

const log = logger.child({ service: 'api' });

// Options pour les requêtes API
export interface ApiOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  headers?: Record<string, string>;
  body?: any;
  cache?: RequestCache;
  next?: NextFetchRequestConfig;
  revalidate?: number | false;
  tags?: string[];
  apiRoot?: string;
}

// Fonction principale pour effectuer des appels API
export async function apiCall<T>(endpoint: string, options: ApiOptions = {}): Promise<T> {
  const apiRootEndpoint = options.apiRoot || process.env.NEXT_PUBLIC_API_ROOT_ENDPOINT;

  if (!apiRootEndpoint) {
    throw new Error('API root endpoint not defined');
  }

  const url = `${apiRootEndpoint}${endpoint.startsWith('/') ? endpoint : '/' + endpoint}`;

  const fetchOptions: RequestInit = {
    method: options.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/ld+json',
      ...options.headers,
    },
    ...(options.body && { body: JSON.stringify(options.body) }),
    ...(options.next && { next: options.next }),
    ...(options.cache && { cache: options.cache }),
  };

  try {
    // Exécution normale du fetch
    const response = await fetch(url, fetchOptions);

    if (!response.ok) {
      throw new Error(`API error: ${response.status} ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    log.error(`Error calling API endpoint ${endpoint}:`, error);
    throw error;
  }
}
