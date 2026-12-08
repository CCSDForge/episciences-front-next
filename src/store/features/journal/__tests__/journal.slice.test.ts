import { describe, it, expect } from 'vitest';
import reducer, {
  setCurrentJournal,
  setApiEndpoint,
  setJournalConfig,
  selectJournalConfig,
} from '../journal.slice';

describe('journal.slice', () => {
  const initialState = { journals: [] };

  it('returns the initial state', () => {
    expect(reducer(undefined, { type: '@@INIT' })).toEqual(initialState);
  });

  it('setCurrentJournal stores the journal', () => {
    const journal = { rvcode: 'epijinfo', name: 'Epi Journal' } as never;
    const state = reducer(initialState, setCurrentJournal(journal));
    expect(state.currentJournal).toEqual(journal);
  });

  it('setApiEndpoint stores the endpoint', () => {
    const state = reducer(initialState, setApiEndpoint('https://api.test'));
    expect(state.apiEndpoint).toBe('https://api.test');
  });

  it('setJournalConfig stores the config object', () => {
    const state = reducer(
      initialState,
      setJournalConfig({ NEXT_PUBLIC_JOURNAL_PRIMARY_COLOR: '#fff' })
    );
    expect(selectJournalConfig({ journalReducer: state })).toEqual({
      NEXT_PUBLIC_JOURNAL_PRIMARY_COLOR: '#fff',
    });
  });
});
