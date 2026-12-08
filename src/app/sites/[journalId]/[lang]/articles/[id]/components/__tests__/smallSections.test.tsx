import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import ClassificationsSection from '../ClassificationsSection';
import ReferencesSection from '../ReferencesSection';
import PreviewSection from '../PreviewSection';
import CollapsibleSectionWrapper from '../CollapsibleSectionWrapper';
import SidebarCollapsibleWrapper from '../SidebarCollapsibleWrapper';

// Components under test render <Link>, which calls useTranslation(); provide a
// stub so react-i18next doesn't warn about a missing i18next instance.
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));

describe('ClassificationsSection', () => {
  it('renders a link per classification with code and label', () => {
    render(
      <ClassificationsSection
        classifications={[
          {
            code: '03B10',
            label: 'Classical first-order logic',
            description: '',
            sourceName: 'MSC',
            classificationName: 'MSC2020',
          },
          {
            code: '03B15',
            label: '',
            description: '',
            sourceName: 'MSC',
            classificationName: 'MSC2020',
          },
        ]}
      />
    );

    const link = screen.getByRole('link', { name: /03B10/ });
    expect(link).toHaveAttribute('href', 'https://zbmath.org/classification/?q=03B10');
    expect(screen.getByText(/Classical first-order logic/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '03B15' })).toBeInTheDocument();
  });

  it('renders nothing when classifications is empty', () => {
    const { container } = render(<ClassificationsSection classifications={[]} />);
    expect(container.querySelector('ul')?.children.length).toBe(0);
  });
});

describe('ReferencesSection', () => {
  it('returns null when there are no references', () => {
    const { container } = render(<ReferencesSection references={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('returns null when references is undefined', () => {
    const { container } = render(<ReferencesSection references={undefined as never} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders citation text and a DOI link when present', () => {
    render(
      <ReferencesSection
        references={[
          { citation: 'Author, Title, 2020', doi: '10.1234/abc' },
          { citation: 'No DOI reference' },
        ]}
      />
    );

    expect(screen.getByText('Author, Title, 2020')).toBeInTheDocument();
    expect(screen.getByText('No DOI reference')).toBeInTheDocument();
    const doiLink = screen.getByRole('link', { name: /10.1234\/abc/ });
    expect(doiLink).toHaveAttribute('href', 'https://doi.org/10.1234/abc');
  });

  it('renders duplicate references without React key warnings', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const duplicate = { citation: 'Same ref', doi: '10.12795/RICL.2026.i29.02' };

    render(<ReferencesSection references={[duplicate, { ...duplicate }]} />);

    expect(screen.getAllByText('Same ref')).toHaveLength(2);
    const keyWarnings = errorSpy.mock.calls.filter(args => args.join(' ').includes('same key'));
    expect(keyWarnings).toHaveLength(0);
    errorSpy.mockRestore();
  });
});

describe('PreviewSection', () => {
  it('returns null when previewHref is empty', () => {
    const { container } = render(<PreviewSection previewHref="" title="Aperçu du document" />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders a PDFProxyIframe when previewHref is provided', () => {
    const { container } = render(
      <PreviewSection previewHref="https://example.com/doc.pdf" title="Aperçu du document" />
    );
    expect(
      container.querySelector('.articleDetails-content-article-section-content-preview')
    ).toBeInTheDocument();
  });
});

describe('CollapsibleSectionWrapper', () => {
  it('renders children and starts open by default', () => {
    render(
      <CollapsibleSectionWrapper title="My section" sectionKey="sec1">
        <p>Section content</p>
      </CollapsibleSectionWrapper>
    );

    expect(screen.getByText('Section content')).toBeInTheDocument();
    expect(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'true');
  });

  it('starts closed when initialOpen is false and toggles on click', async () => {
    const user = userEvent.setup();
    render(
      <CollapsibleSectionWrapper title="My section" sectionKey="sec1" initialOpen={false}>
        <p>Section content</p>
      </CollapsibleSectionWrapper>
    );

    const trigger = screen.getByRole('button');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
  });

  it('exposes the title as an h2 whose button controls the content panel', () => {
    render(
      <CollapsibleSectionWrapper title="Abstract" sectionKey="abstract">
        <p>Section content</p>
      </CollapsibleSectionWrapper>
    );

    const heading = screen.getByRole('heading', { level: 2, name: 'Abstract' });
    const button = screen.getByRole('button', { name: 'Abstract' });
    expect(heading).toContainElement(button);

    const panelId = button.getAttribute('aria-controls');
    expect(panelId).toBeTruthy();
    expect(document.getElementById(panelId!)).toContainElement(screen.getByText('Section content'));
  });

  it('hides a collapsed panel with hidden="until-found" and removes it when reopened', async () => {
    const user = userEvent.setup();
    render(
      <CollapsibleSectionWrapper title="References" sectionKey="references">
        <p>Section content</p>
      </CollapsibleSectionWrapper>
    );

    const button = screen.getByRole('button', { name: 'References' });
    const panel = document.getElementById(button.getAttribute('aria-controls')!)!;
    expect(panel).not.toHaveAttribute('hidden');

    await user.click(button);
    expect(panel).toHaveAttribute('hidden', 'until-found');

    await user.click(button);
    expect(panel).not.toHaveAttribute('hidden');
  });

  it('reopens a collapsed panel when Find-in-Page matches its content (beforematch)', async () => {
    const user = userEvent.setup();
    render(
      <CollapsibleSectionWrapper title="Keywords" sectionKey="keywords">
        <p>Section content</p>
      </CollapsibleSectionWrapper>
    );

    const button = screen.getByRole('button', { name: 'Keywords' });
    const panel = document.getElementById(button.getAttribute('aria-controls')!)!;
    await user.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'false');

    act(() => {
      panel.dispatchEvent(new Event('beforematch'));
    });

    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(panel).not.toHaveAttribute('hidden');
  });
});

describe('SidebarCollapsibleWrapper', () => {
  it('renders children and starts open by default', () => {
    render(
      <SidebarCollapsibleWrapper title="Publication details">
        <p>Detail content</p>
      </SidebarCollapsibleWrapper>
    );

    expect(screen.getByText('Detail content')).toBeInTheDocument();
    expect(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'true');
  });

  it('toggles closed on click, keeping the caret decorative', async () => {
    const user = userEvent.setup();
    render(
      <SidebarCollapsibleWrapper title="Publication details" className="custom-wrapper">
        <p>Detail content</p>
      </SidebarCollapsibleWrapper>
    );

    // Accessible name is the title only: the state comes from aria-expanded, not an
    // (untranslated) icon label.
    const trigger = screen.getByRole('button', { name: 'Publication details' });
    const contentId = trigger.getAttribute('aria-controls');
    expect(document.getElementById(contentId as string)).toHaveTextContent('Detail content');

    await user.click(trigger);

    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
});
