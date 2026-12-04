interface INewWindowNoticeProps {
  /** Translated notice, e.g. "(new window)" (`components.header.newWindow`). */
  readonly label: string;
}

/**
 * Screen-reader-only notice that a link opens in a new window (WCAG technique G201).
 *
 * The leading space is part of the hidden text: some browsers and screen readers concatenate
 * inline text without a separator, which would read "Sign in(new window)" as one word.
 * Works in both server and client components (no hooks).
 */
export default function NewWindowNotice({ label }: INewWindowNoticeProps): React.JSX.Element {
  return <span className="sr-only">{` ${label}`}</span>;
}
