import React from 'react';
import PropTypes from 'prop-types';
import DOMPurify from 'dompurify';
import { CtaButton } from '../../Buttons/CtaButton/CtaButton';
import { CardLabel, CardTitle, resolveCardLink } from './cardParts';
const cls = (...classes) =>
  classes.filter(Boolean).length > 0 ? classes.filter(Boolean).join(' ') : null;

// Content contract: see schemas/card.schema.js for canonical field names and documented deviations.
/**
 * A horizontal publication card with an optional cover and a call to action.
 *
 * @param {Object} props
 * @param {import('./VerticalCard').VerticalCardItem[]} props.items Card data.
 * @param {'primary'|'secondary'|'tertiary'|'quaternary'} [props.variant='primary'] Visual variant.
 * @param {string} [props.className] Additional CSS classes.
 */
export function HorizontalBookCard({ items, variant = 'primary', className }) {
  const variantClass =
    variant && variant !== 'primary' ? `mg-card--${variant}` : null;
  return (
    <>
      {items.map((item, index) => {
        const link = resolveCardLink(item.link);
        const buttonLink = resolveCardLink(item.buttonLink) ?? link;
        return (
          <article
            key={index}
            className={cls(
              'mg-card',
              'mg-card__hc',
              'mg-card-book__hc',
              variantClass,
              !link && 'mg-card--no-link',
              className
            )}
          >
            {item.image?.src && (
              <div className="mg-card__visual">
                <img
                  src={item.image?.src}
                  alt={item.image?.alt}
                  className="mg-card__image"
                />
              </div>
            )}

            <div className="mg-card__content">
              {(item.labels?.[0] || item.labels?.[1]) && (
                <div className="mg-card__meta">
                  <CardLabel label={item.labels?.[0]} link={link} />
                  <CardLabel label={item.labels?.[1]} link={link} />
                </div>
              )}

              <CardTitle
                title={item.title}
                link={link}
                target={item.target}
                rel={item.rel}
              />
              {item.summary && (
                <p
                  className="mg-card__summary"
                  // eslint-disable-next-line react/no-danger -- sanitized HTML contract; DOMPurify sanitizes caller input
                  dangerouslySetInnerHTML={{
                    __html: DOMPurify.sanitize(item.summary),
                  }}
                />
              )}
              {item.button && buttonLink && (
                <CtaButton
                  Type="Primary"
                  Variant="CTA"
                  label={item.button}
                  href={buttonLink}
                  target={item.target}
                  rel={item.rel}
                />
              )}
            </div>
          </article>
        );
      })}
    </>
  );
}
HorizontalBookCard.propTypes = {
  items: PropTypes.array.isRequired,
  variant: PropTypes.oneOf(['primary', 'secondary', 'tertiary', 'quaternary']),
  className: PropTypes.string,
};
