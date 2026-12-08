'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import { TFunction } from 'i18next';
import { Link } from '@/components/Link/Link';
import {
  UserIcon,
  OrcidIcon,
  TwitterIcon,
  MastodonIcon,
  BlueskyIcon,
  ExternalLinkBlackIcon,
  RorIcon,
  CloseIcon,
} from '@/components/icons';
import { USER_PHOTO_BLUR } from '@/utils/image-placeholders';
import './BoardCard.scss';

import { IBoardMember, IBoardMemberAffiliation } from '@/types/board';
import { AvailableLanguage } from '@/utils/i18n';
import { defaultBoardRole, getBoardRoles, sortBoardRoles } from '@/services/board';
import { handleKeyboardClick } from '@/utils/keyboard';
import { ORCID_URL } from '@/config/external-urls';
import NewWindowNotice from '@/components/NewWindowNotice/NewWindowNotice';

/**
 * Renders an affiliation with optional ROR link
 * If rorId is present, displays the ROR icon as a link followed by a non-breaking space and the label as plain text
 */
function AffiliationWithRor({
  affiliation,
}: {
  readonly affiliation: IBoardMemberAffiliation;
}): React.JSX.Element {
  if (affiliation.rorId) {
    return (
      <span className="boardCard-affiliation-with-ror">
        <Link
          href={affiliation.rorId}
          target="_blank"
          rel="noopener noreferrer"
          title={`ROR: ${affiliation.label}`}
          className="boardCard-affiliation-link"
          onClick={(e: React.MouseEvent<HTMLAnchorElement>) => e.stopPropagation()}
        >
          <RorIcon
            size={16}
            className="boardCard-affiliation-ror-icon"
            ariaLabel="ROR (Research Organization Registry)"
          />
        </Link>
        {'\u00A0'}
        {affiliation.label}
      </span>
    );
  }
  return <span>{affiliation.label}</span>;
}

interface IBoardCardPersonProps {
  readonly member: IBoardMember;
  /** CSS class prefix, e.g. "boardCard-person" or "boardCard-full-initial-person" */
  readonly base: string;
  readonly displayRoles: (roles: string[]) => string;
  readonly defaultRoleLabel: string | null;
}

/** Shared person header (photo/name/role) used by both full and collapsed layouts */
function BoardCardPerson({
  member,
  base,
  displayRoles,
  defaultRoleLabel,
}: IBoardCardPersonProps): React.JSX.Element {
  return (
    <>
      <div className={`${base}-picture`}>
        {member.picture ? (
          <Image
            src={member.picture}
            alt={`${member.firstname} ${member.lastname}`}
            width={80}
            height={80}
            placeholder="blur"
            blurDataURL={USER_PHOTO_BLUR}
          />
        ) : (
          <UserIcon size={80} className="boardCard-person-picture-placeholder" />
        )}
      </div>
      <div className={`${base}-title`}>
        <div className={`${base}-title-name`}>
          <div className={`${base}-title-name-text`}>
            {member.firstname} {member.lastname}
          </div>
          {(member.orcid?.length ?? 0) > 0 && (
            <Link
              href={`${ORCID_URL}/${member.orcid}`}
              title={member.orcid}
              target="_blank"
              onClick={(e: React.MouseEvent<HTMLAnchorElement>) => e.stopPropagation()}
            >
              <OrcidIcon size={16} className={`${base}-title-name-orcid`} ariaLabel="ORCID iD" />
            </Link>
          )}
        </div>
        {member.roles && member.roles.length > 0 ? (
          <div className={`${base}-title-role`}>{displayRoles(member.roles)}</div>
        ) : (
          <div className={`${base}-title-role`}>{defaultRoleLabel}</div>
        )}
      </div>
    </>
  );
}

export type BoardCardState = 'expanded' | 'default';

interface IBoardCardProps {
  readonly language: AvailableLanguage;
  readonly t: TFunction<'translation', undefined>;
  readonly member: IBoardMember;
  readonly state: BoardCardState;
  readonly onToggle: () => void;
  readonly rolesLabels?: Record<string, string>;
}

export default function BoardCard({
  language,
  t,
  member,
  state,
  onToggle,
  rolesLabels,
}: IBoardCardProps): React.JSX.Element {
  const displayRoles = (roles: string[]) => {
    if (rolesLabels) {
      return sortBoardRoles(roles)
        .map(role => (Object.hasOwn(rolesLabels, role) && rolesLabels[role]) || role)
        .filter(Boolean)
        .join(', ');
    }
    return getBoardRoles(t, roles);
  };

  const defaultRoleLabel = rolesLabels ? rolesLabels['member'] : defaultBoardRole(t).label;

  // Expanding/collapsing swaps the rendered element, which would drop keyboard focus.
  // Move focus to the close button on expand, and back to the card on collapse
  // (only if focus was lost, so expanding another card keeps focus on that card).
  const cardRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousStateRef = useRef<BoardCardState>(state);

  useEffect(() => {
    const previousState = previousStateRef.current;
    if (previousState === state) return;
    previousStateRef.current = state;

    if (state === 'expanded') {
      closeButtonRef.current?.focus();
    } else if (
      previousState === 'expanded' &&
      (document.activeElement === null || document.activeElement === document.body)
    ) {
      cardRef.current?.focus();
    }
  }, [state]);

  if (state === 'expanded') {
    return (
      <div className="boardCard boardCard-full">
        <button
          ref={closeButtonRef}
          type="button"
          className="boardCard-full-close"
          onClick={onToggle}
          aria-label={t('pages.boards.closeMemberDetails')}
          title={t('pages.boards.closeMemberDetails')}
        >
          <CloseIcon size={16} />
        </button>
        <div className="boardCard-full-initial">
          <div className="boardCard-full-initial-person">
            <BoardCardPerson
              member={member}
              base="boardCard-full-initial-person"
              displayRoles={displayRoles}
              defaultRoleLabel={defaultRoleLabel}
            />
          </div>
          {(member.affiliations?.length ?? 0) > 0 && (
            <div className="boardCard-full-initial-affiliations">
              {member.affiliations.map(affiliation => (
                <div
                  key={affiliation.rorId || affiliation.label}
                  className="boardCard-affiliation-item"
                >
                  <AffiliationWithRor affiliation={affiliation} />
                </div>
              ))}
            </div>
          )}
          {(member.assignedSections?.length ?? 0) > 0 && (
            <div className="boardCard-full-initial-assignedSections">
              {member.assignedSections
                .map(assignedSection => assignedSection.titles[language])
                .join(', ')}
            </div>
          )}
        </div>
        <div className="boardCard-full-expanded">
          <div className="boardCard-full-expanded-biography">{member.biography}</div>
          <div className="boardCard-full-expanded-social">
            {(member.twitter || member.mastodon || member.bluesky) && (
              <div className="boardCard-full-expanded-social-networks">
                {member.twitter && (
                  <Link
                    href={member.twitter}
                    title={member.twitter}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <TwitterIcon
                      size={20}
                      className="boardCard-full-expanded-social-networks-icon"
                      ariaLabel="X (Twitter)"
                    />
                    <NewWindowNotice label={t('components.header.newWindow')} />
                  </Link>
                )}
                {member.mastodon && (
                  <Link
                    href={member.mastodon}
                    title={member.mastodon}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MastodonIcon
                      size={20}
                      className="boardCard-full-expanded-social-networks-icon"
                      ariaLabel="Mastodon"
                    />
                    <NewWindowNotice label={t('components.header.newWindow')} />
                  </Link>
                )}
                {member.bluesky && (
                  <Link
                    href={member.bluesky}
                    title={member.bluesky}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <BlueskyIcon
                      size={20}
                      className="boardCard-full-expanded-social-networks-icon"
                      ariaLabel="Bluesky"
                    />
                    <NewWindowNotice label={t('components.header.newWindow')} />
                  </Link>
                )}
              </div>
            )}
            {member.website && (
              <Link
                href={member.website}
                title={member.website}
                target="_blank"
                rel="noopener noreferrer"
              >
                <div className="boardCard-full-expanded-social-website">
                  <div>{t('pages.boards.website')}</div>
                  <NewWindowNotice label={t('components.header.newWindow')} />
                  <ExternalLinkBlackIcon
                    size={16}
                    className="boardCard-full-expanded-social-website-img"
                  />
                </div>
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={cardRef}
      className="boardCard"
      role="button"
      tabIndex={0}
      onClick={onToggle}
      onKeyDown={e => handleKeyboardClick(e, onToggle)}
    >
      <div className="boardCard-person">
        <BoardCardPerson
          member={member}
          base="boardCard-person"
          displayRoles={displayRoles}
          defaultRoleLabel={defaultRoleLabel}
        />
      </div>
      {(member.affiliations?.length ?? 0) > 0 && (
        <div className="boardCard-affiliations">
          {member.affiliations.map((affiliation, index) => (
            <div
              key={`${affiliation.rorId ?? ''}-${affiliation.label}-${index}`}
              className="boardCard-affiliation-item"
            >
              <AffiliationWithRor affiliation={affiliation} />
            </div>
          ))}
        </div>
      )}
      {(member.assignedSections?.length ?? 0) > 0 && (
        <div className="boardCard-assignedSections">
          {member.assignedSections
            .map(assignedSection => {
              const sectionTitle =
                assignedSection.titles?.[language] || assignedSection.title?.[language];
              return sectionTitle;
            })
            .filter(Boolean)
            .join(', ')}
        </div>
      )}
    </div>
  );
}
