'use client';

import { TailSpin } from 'react-loader-spinner';
import { useTranslation } from 'react-i18next';
import './Loader.scss';

export default function Loader(): React.JSX.Element {
  const { t } = useTranslation();
  // TailSpin forwards `color` to the SVG `stroke` attribute, so the CSS variable can be
  // handed over as-is — no need to read the computed style from the DOM.
  return (
    <div className="loader">
      <TailSpin color="var(--primary)" width={60} ariaLabel={t('common.loading')} />
    </div>
  );
}
