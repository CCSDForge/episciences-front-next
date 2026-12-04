'use client';

import { TFunction } from 'i18next';
import { Swiper as SwiperReactLib, SwiperSlide } from 'swiper/react';
import { A11y, Pagination, Navigation } from 'swiper/modules';
import { useEffect, useMemo, useState } from 'react';
import { AvailableLanguage } from '@/utils/i18n';
import { useIsHydrated } from '@/hooks/useIsHydrated';
import Card, { SwiperCardType, SwiperCardContent } from '@/components/SwiperCards/SwiperCard';
import { CaretLeftBlackIcon, CaretRightBlackIcon } from '@/components/icons';
import 'swiper/css';
import 'swiper/css/pagination';
import 'swiper/css/navigation';
import './Swiper.scss';

interface ISwiperProps {
  readonly id: string;
  readonly type: SwiperCardType;
  readonly language: AvailableLanguage;
  readonly t: TFunction<'translation', undefined>;
  readonly slidesPerView: number;
  readonly slidesPerGroup: number;
  readonly cards: SwiperCardContent[];
}

export default function Swiper({
  id,
  type,
  language,
  t,
  slidesPerView,
  slidesPerGroup,
  cards,
}: ISwiperProps): React.JSX.Element {
  // État pour stocker l'information si l'écran est mobile ou tablet
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const isMounted = useIsHydrated();

  useEffect(() => {
    // Fonction pour déterminer si l'écran est mobile ou tablette
    const checkDevice = () => {
      const width = window.innerWidth;
      setIsMobile(width < 768);
      setIsTablet(width >= 768 && width < 1024);
    };

    // Initialiser
    checkDevice();

    // Écouter les redimensionnements
    window.addEventListener('resize', checkDevice);

    // Nettoyage
    return () => window.removeEventListener('resize', checkDevice);
  }, []);

  // Mémoïser les cartes filtrées pour éviter les recalculs à chaque rendu
  const renderedCards = useMemo((): SwiperCardContent[] => {
    if (!cards) return [];
    const filteredCards = cards.filter(Boolean);

    // Pendant le rendu initial (SSR + première passe client), on retourne toutes les cartes
    // pour éviter les erreurs d'hydratation
    if (!isMounted) {
      return filteredCards;
    }

    if (isMobile) {
      return filteredCards.slice(0, 4);
    }

    if (isTablet) {
      return filteredCards.slice(0, 8);
    }

    return filteredCards;
  }, [cards, isMounted, isMobile, isTablet]);

  // Si aucune carte à afficher, ne rien rendre
  if (!cards || cards.length === 0) {
    return <></>;
  }

  return (
    <>
      <div className="swiper-page-wrapper">
        <div className={`${id}-button-prev swiper-button-prev`}>
          <CaretLeftBlackIcon size={16} className="swiper-button-prev-icon" />
        </div>
        <SwiperReactLib
          slidesPerView={slidesPerView}
          slidesPerGroup={slidesPerGroup}
          spaceBetween={15}
          modules={[A11y, Pagination, Navigation]}
          a11y={{
            prevSlideMessage: t('common.previousSlide'),
            nextSlideMessage: t('common.nextSlide'),
            firstSlideMessage: t('common.firstSlide'),
            lastSlideMessage: t('common.lastSlide'),
            // Swiper fills {{index}} itself: pass the placeholder through i18next untouched
            paginationBulletMessage: t('common.goToSlide', { index: '{{index}}' }),
          }}
          pagination={{
            el: `.${id}-pagination`,
            clickable: true,
          }}
          navigation={{
            prevEl: `.${id}-button-prev`,
            nextEl: `.${id}-button-next`,
          }}
          breakpoints={{
            0: {
              slidesPerView: 1,
              slidesPerGroup: 1,
            },
            480: {
              slidesPerView: 2,
              slidesPerGroup: 2,
            },
            1368: {
              slidesPerView: slidesPerView,
              slidesPerGroup: slidesPerGroup,
            },
          }}
        >
          {renderedCards.map((content: SwiperCardContent) => (
            <SwiperSlide key={content?.id}>
              <Card language={language} t={t} type={type} content={content} />
            </SwiperSlide>
          ))}
        </SwiperReactLib>
        <div className={`${id}-button-next swiper-button-next`}>
          <CaretRightBlackIcon size={16} className="swiper-button-next-icon" />
        </div>
      </div>
      <div className={`${id}-pagination swiper-pagination`}></div>
    </>
  );
}
