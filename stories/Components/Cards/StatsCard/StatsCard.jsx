import React from 'react';
import PropTypes from 'prop-types';
import { Heading } from '../../../Atom/Typography/Heading/Heading';
import { StatsCardItem } from './StatsCardItem';

const EMPTY_STATS = [];

/**
 * @typedef {object} StatsCardStat
 * @property {string} [icon] Icon class name.
 * @property {string} [label] Label above the value.
 * @property {string|number} value Statistic value.
 * @property {string} [bottomLabel] Label below the value.
 * @property {string} [summaryText] Summary, which can include inline links.
 * @property {string} [link] Link destination for the stat.
 */

/**
 * StatsCard Component
 *
 * A flexible card component for displaying statistics and key metrics in an engaging,
 * scannable format. Displays individual stat cards in a grid layout with optional
 * icons, dual labels, descriptions, and call-to-action links.
 *
 * @see schemas/statistic.schema.js — canonical field names and documented deviations.
 *
 * @param {Object} props
 * @param {string} [props.title] Section heading.
 * @param {StatsCardStat[]} [props.stats] Statistics to display.
 * @param {'default'|'compact'|'highlighted'|'negative'} [props.variant='default'] Visual variant.
 * @param {string} [props.className=''] Additional CSS classes.
 */
export function StatsCard({
  title,
  stats = EMPTY_STATS,
  variant = 'default',
  className = '',
  ...props
}) {
  const baseClass = 'mg-stats-card';
  const statsCount = stats.length;

  // Use mg-grid system for layout. The numbered column classes cover 1–12; past
  // that, fall back to the single-row auto-fit modifier so a large stat set
  // still fits one row instead of collapsing to a stacked single column.
  const MAX_GRID_COLUMNS = 12;
  let gridClasses = 'mg-grid';
  if (statsCount > 0 && statsCount <= MAX_GRID_COLUMNS) {
    gridClasses = `mg-grid mg-grid__col-${statsCount}`;
  } else if (statsCount > MAX_GRID_COLUMNS) {
    gridClasses = 'mg-grid mg-grid--auto-fit';
  }

  const classes = [baseClass, variant && `${baseClass}--${variant}`, className]
    .filter(Boolean)
    .join(' ');

  return (
    <section className={classes} aria-label={title || 'Statistics'} {...props}>
      {title && <Heading type="2">{title}</Heading>}

      <div className={gridClasses}>
        {stats.map((stat, index) => (
          <StatsCardItem
            key={index}
            icon={stat.icon}
            label={stat.label}
            value={stat.value}
            bottomLabel={stat.bottomLabel}
            summaryText={stat.summaryText}
            link={stat.link}
          />
        ))}
      </div>
    </section>
  );
}

StatsCard.propTypes = {
  /** Optional heading for the stats section */
  title: PropTypes.string,
  /** Array of stat objects to display (1-3 recommended) */
  stats: PropTypes.arrayOf(
    PropTypes.shape({
      /** Icon class name (e.g., "mg-icon mg-icon-globe") */
      icon: PropTypes.string,
      /** Label displayed above the value (e.g., "Target A") */
      label: PropTypes.string,
      /** The main statistic value (e.g., "1,500+", "45%", "$223B") */
      value: PropTypes.oneOfType([PropTypes.string, PropTypes.number])
        .isRequired,
      /** Label displayed below the value */
      bottomLabel: PropTypes.string,
      /** Optional descriptive text (supports inline HTML links) */
      summaryText: PropTypes.string,
      /** URL to make the entire stat item clickable */
      link: PropTypes.string,
    })
  ),
  /** Visual variant: default, compact, highlighted, or negative */
  variant: PropTypes.oneOf(['default', 'compact', 'highlighted', 'negative']),
  /** Additional CSS class names */
  className: PropTypes.string,
};

export default StatsCard;
