import { IJournal } from '@/types/journal';
import { getJournalApiUrl } from '@/utils/env-loader';

export async function getJournalByCode(rvcode: string): Promise<IJournal> {
  const apiUrl = getJournalApiUrl(rvcode);
  const response = await fetch(`${apiUrl}/journals/${rvcode}`, {
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch journal with code ${rvcode}`);
  }

  const data = await response.json();
  return {
    ...data,
    id: data.rvid,
  };
}
