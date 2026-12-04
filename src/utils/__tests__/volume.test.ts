import { describe, it, expect } from 'vitest';
import {
  formatVolumeMetadata,
  formatVolume,
  getVolumeLabel,
  getVolumeLongLabel,
  VOLUME_TYPE,
  volumeTypes,
} from '../volume';
import { RawVolumeMetadata, RawVolume } from '../../types/volume';

describe('volume utilities', () => {
  describe('formatVolumeMetadata', () => {
    it('should format complete volume metadata', () => {
      const metadata: RawVolumeMetadata = {
        file: 'cover.pdf',
        title: { en: 'Cover Page', fr: 'Page de couverture' },
        content: 'PDF content description' as any,
        date_creation: '2024-01-01',
        date_updated: '2024-01-15',
      };

      const result = formatVolumeMetadata(metadata);

      expect(result).toEqual({
        file: 'cover.pdf',
        title: { en: 'Cover Page', fr: 'Page de couverture' },
        content: 'PDF content description' as any,
        createdAt: '2024-01-01',
        updatedAt: '2024-01-15',
      });
    });

    it('should handle metadata with minimal fields', () => {
      const metadata: RawVolumeMetadata = {
        file: 'document.pdf',
        title: { en: 'Document' },
        content: '' as any,
        date_creation: '2024-01-01',
        date_updated: '2024-01-01',
      };

      const result = formatVolumeMetadata(metadata);

      expect(result.file).toBe('document.pdf');
      expect(result.title).toEqual({ en: 'Document' });
      expect(result.createdAt).toBe('2024-01-01');
      expect(result.updatedAt).toBe('2024-01-01');
    });

    it('should preserve all metadata fields correctly', () => {
      const metadata: RawVolumeMetadata = {
        file: 'abstract.pdf',
        title: { en: 'Abstract', fr: 'Résumé', es: 'Resumen' },
        content: 'Multi-language abstract' as any,
        date_creation: '2023-12-01',
        date_updated: '2024-02-01',
      };

      const result = formatVolumeMetadata(metadata);

      expect(result.title).toHaveProperty('en');
      expect(result.title).toHaveProperty('fr');
      expect(result.title).toHaveProperty('es');
    });
  });

  describe('formatVolume', () => {
    const baseVolume: RawVolume = {
      vid: 123,
      vol_num: '1',
      titles: { en: 'Volume 1', fr: 'Tome 1' },
      descriptions: { en: 'First volume', fr: 'Premier tome' },
      vol_year: 2024,
      vol_type: [VOLUME_TYPE.SPECIAL_ISSUE],
      papers: [],
      metadata: [],
      settings_proceeding: [],
    } as unknown as RawVolume;

    it('should format complete volume without metadata', () => {
      const result = formatVolume('testjournal', 'en', baseVolume);

      expect(result.id).toBe(123);
      expect(result.num).toBe('1');
      expect(result.title).toEqual({ en: 'Volume 1', fr: 'Tome 1' });
      expect(result.description).toEqual({ en: 'First volume', fr: 'Premier tome' });
      expect(result.year).toBe(2024);
      expect(result.types).toEqual([VOLUME_TYPE.SPECIAL_ISSUE]);
      expect(result.articles).toEqual([]);
      expect(result.metadatas).toEqual([]);
      expect(result.downloadLink).toBe(
        'https://testjournal.episciences.org/volumes-full/123/123.pdf'
      );
      expect(result.tileImageURL).toBeUndefined();
      expect(result.settingsProceeding).toEqual([]);
    });

    it('should generate correct download link URL', () => {
      const result = formatVolume('epiderminfo', 'en', baseVolume);

      expect(result.downloadLink).toBe(
        'https://epiderminfo.episciences.org/volumes-full/123/123.pdf'
      );
    });

    it('should format volume with metadata but no tile image', () => {
      const volumeWithMetadata: RawVolume = {
        ...baseVolume,
        metadata: [
          {
            file: 'cover.pdf',
            title: { en: 'Cover', fr: 'Couverture' },
            content: 'Cover page' as any,
            date_creation: '2024-01-01',
            date_updated: '2024-01-01',
          },
        ],
      };

      const result = formatVolume('journal', 'en', volumeWithMetadata);

      expect(result.metadatas).toHaveLength(1);
      expect(result.metadatas![0].file).toBe('cover.pdf');
      expect(result.tileImageURL).toBeUndefined();
    });

    it('should generate tile image URL when tile metadata exists', () => {
      const volumeWithTile: RawVolume = {
        ...baseVolume,
        metadata: [
          {
            file: 'tile.png',
            title: { en: 'tile', fr: 'tile' },
            content: 'Tile image' as any,
            date_creation: '2024-01-01',
            date_updated: '2024-01-01',
          },
        ],
      };

      const result = formatVolume('journal', 'en', volumeWithTile);

      expect(result.tileImageURL).toBe(
        'https://journal.episciences.org/public/volumes/123/tile.png'
      );
    });

    it('should use language-specific tile title', () => {
      const volumeWithTileFr: RawVolume = {
        ...baseVolume,
        metadata: [
          {
            file: 'tuile.png',
            title: { en: 'cover', fr: 'tile' },
            content: 'Tile in French' as any,
            date_creation: '2024-01-01',
            date_updated: '2024-01-01',
          },
        ],
      };

      const result = formatVolume('journal', 'fr', volumeWithTileFr);

      expect(result.tileImageURL).toBe(
        'https://journal.episciences.org/public/volumes/123/tuile.png'
      );
    });

    it('should not set tile URL if title does not match "tile"', () => {
      const volumeWithNonTile: RawVolume = {
        ...baseVolume,
        metadata: [
          {
            file: 'cover.png',
            title: { en: 'cover', fr: 'couverture' },
            content: 'Not a tile' as any,
            date_creation: '2024-01-01',
            date_updated: '2024-01-01',
          },
        ],
      };

      const result = formatVolume('journal', 'en', volumeWithNonTile);

      expect(result.tileImageURL).toBeUndefined();
    });

    it('should handle multiple metadata entries and find tile', () => {
      const volumeWithMultipleMeta: RawVolume = {
        ...baseVolume,
        metadata: [
          {
            file: 'cover.pdf',
            title: { en: 'Cover', fr: 'Couverture' },
            content: 'Cover' as any,
            date_creation: '2024-01-01',
            date_updated: '2024-01-01',
          },
          {
            file: 'abstract.pdf',
            title: { en: 'Abstract', fr: 'Résumé' },
            content: 'Abstract' as any,
            date_creation: '2024-01-01',
            date_updated: '2024-01-01',
          },
          {
            file: 'thumbnail.png',
            title: { en: 'tile', fr: 'tile' },
            content: 'Tile',
            date_creation: '2024-01-01',
            date_updated: '2024-01-01',
          },
        ],
      };

      const result = formatVolume('journal', 'en', volumeWithMultipleMeta);

      expect(result.metadatas).toHaveLength(3);
      expect(result.tileImageURL).toBe(
        'https://journal.episciences.org/public/volumes/123/thumbnail.png'
      );
    });

    it('should handle settings proceeding', () => {
      const volumeWithProceedings: RawVolume = {
        ...baseVolume,
        vol_type: [VOLUME_TYPE.PROCEEDINGS],
        settings_proceeding: [
          { key: 'conference', value: 'ICML 2024' },
          { key: 'location', value: 'Vienna' },
        ] as any,
      };

      const result = formatVolume('journal', 'en', volumeWithProceedings);

      expect(result.settingsProceeding).toHaveLength(2);
      expect(result.types).toEqual([VOLUME_TYPE.PROCEEDINGS]);
    });

    it('should handle empty settings proceeding', () => {
      const result = formatVolume('journal', 'en', baseVolume);

      expect(result.settingsProceeding).toEqual([]);
    });

    it('should handle volume with articles', () => {
      const volumeWithArticles: RawVolume = {
        ...baseVolume,
        papers: [1, 2, 3, 4, 5] as any,
      };

      const result = formatVolume('journal', 'en', volumeWithArticles);

      expect(result.articles).toHaveLength(5);
    });

    it('should preserve all original volume properties', () => {
      const result = formatVolume('journal', 'en', baseVolume);

      // Check that original raw properties are preserved
      expect(result).toHaveProperty('vid');
      expect(result).toHaveProperty('vol_num');
      expect(result).toHaveProperty('titles');
      expect(result).toHaveProperty('descriptions');
      expect(result).toHaveProperty('vol_year');
      expect(result).toHaveProperty('vol_type');
      expect(result).toHaveProperty('papers');
      expect(result).toHaveProperty('metadata');
      expect(result).toHaveProperty('settings_proceeding');
    });
  });

  describe('VOLUME_TYPE enum', () => {
    it('should have correct volume type values', () => {
      expect(VOLUME_TYPE.SPECIAL_ISSUE).toBe('special_issue');
      expect(VOLUME_TYPE.PROCEEDINGS).toBe('proceedings');
    });
  });

  describe('volumeTypes array', () => {
    it('should contain all volume types with labels', () => {
      expect(volumeTypes).toHaveLength(2);

      const specialIssue = volumeTypes.find(vt => vt.value === VOLUME_TYPE.SPECIAL_ISSUE);
      expect(specialIssue).toBeDefined();
      expect(specialIssue?.labelPath).toBe('pages.volumes.types.specialIssues');

      const proceedings = volumeTypes.find(vt => vt.value === VOLUME_TYPE.PROCEEDINGS);
      expect(proceedings).toBeDefined();
      expect(proceedings?.labelPath).toBe('pages.volumes.types.proceedings');
    });

    it('should have correct structure for each volume type', () => {
      volumeTypes.forEach(vt => {
        expect(vt).toHaveProperty('labelPath');
        expect(vt).toHaveProperty('value');
        expect(typeof vt.labelPath).toBe('string');
        expect(typeof vt.value).toBe('string');
      });
    });
  });
});

describe('getVolumeLabel / getVolumeLongLabel', () => {
  const t = (key: string): string =>
    ({
      'common.volumeCard.volume': 'Volume',
      'common.volumeCard.specialIssue': 'Special issue',
      'common.volumeCard.proceeding': 'Proceedings',
    })[key] ?? key;

  it('labels a regular volume, a special issue and proceedings', () => {
    expect(getVolumeLabel({ num: '5' }, t)).toBe('Volume 5');
    expect(getVolumeLabel({ num: 3, types: [VOLUME_TYPE.SPECIAL_ISSUE] }, t)).toBe(
      'Special issue 3'
    );
    expect(
      getVolumeLabel({ num: '2', types: [VOLUME_TYPE.SPECIAL_ISSUE, VOLUME_TYPE.PROCEEDINGS] }, t)
    ).toBe('Proceedings 2');
  });

  it('omits a missing number', () => {
    expect(getVolumeLabel({ num: null }, t)).toBe('Volume');
  });

  it('appends the title only when it adds information', () => {
    expect(getVolumeLongLabel({ num: '5' }, 'Category theory', t)).toBe(
      'Volume 5 - Category theory'
    );
    expect(getVolumeLongLabel({ num: '5' }, 'Volume 5', t)).toBe('Volume 5');
    expect(getVolumeLongLabel({ num: '5' }, 'Volume 5 (2023)', t)).toBe('Volume 5 (2023)');
    expect(getVolumeLongLabel({ num: '5' }, 'volume 5 (2023)', t)).toBe('volume 5 (2023)');
    expect(getVolumeLongLabel({ num: '5' }, '  ', t)).toBe('Volume 5');
    expect(getVolumeLongLabel({ num: '5' }, undefined, t)).toBe('Volume 5');
  });

  it('keeps the label when the title only starts with the same characters', () => {
    expect(
      getVolumeLongLabel(
        { num: '2', types: [VOLUME_TYPE.PROCEEDINGS] },
        'Proceedings 2023 Conference',
        t
      )
    ).toBe('Proceedings 2 - Proceedings 2023 Conference');
    expect(getVolumeLongLabel({ num: '1' }, 'Volume 10th anniversary', t)).toBe(
      'Volume 1 - Volume 10th anniversary'
    );
    expect(getVolumeLongLabel({ num: null }, 'Volumetric methods', t)).toBe(
      'Volume - Volumetric methods'
    );
    expect(getVolumeLongLabel({ num: '5' }, 'Volume 5: Category theory', t)).toBe(
      'Volume 5: Category theory'
    );
  });
});
