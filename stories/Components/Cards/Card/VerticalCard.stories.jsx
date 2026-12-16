import { checkPhotoCardEdges } from './cardGeometryChecks';
import { expect } from 'storybook/test';
import ScrollContainer from '../../ScrollContainer/ScrollContainer';
import { scrollCardExamples } from '../../ScrollContainer/ScrollContainerExamples';
import { VerticalCard } from './VerticalCard';
const getCaptionForLocale = locale => {
  switch (locale) {
    case 'english':
      const engText = {
        contentdata: [
          {
            contenttile: 'Content tag',
            title: 'Title in large size',
            summary: `Climate change is a <a href="#" class="mg-card__text-link">global health emergency</a>, with impacts felt most acutely
by vulnerable populations and communities.This paper explores health risks from climate change in a global context, setting out key risks actions`,
            labels: ['Label 1', 'Label 2'],
            button: 'Primary action',
            link: 'javascript:void(0)',
            image: {
              src: 'https://www.undrr.org/sites/default/files/2020-01/Home---about-us_0.jpg',
              alt: 'A person looks on',
            },
          },
        ],
      };
      return engText;
    case 'arabic':
      const arabicText = {
        contentdata: [
          {
            contenttile: 'علامة المحتوى',
            title: 'عنوان بحجم كبير',
            summary: `يُعد تغير المناخ <a href="#" class="mg-card__text-link">حالة طوارئ صحية عالمية</a>، حيث تشعر الفئات السكانية والمجتمعات الأكثر ضعفاً بتأثيراته بشكل أكبر. تستكشف هذه الورقة المخاطر الصحية الناجمة عن تغير المناخ في سياق عالمي.`,
            labels: ['التسمية 1', 'التسمية 2'],
            button: 'الإجراء الأساسي',
            link: 'javascript:void(0)',
            image: {
              src: 'https://www.undrr.org/sites/default/files/2020-01/Home---about-us_0.jpg',
              alt: 'شخص ينظر',
            },
          },
        ],
      };
      return arabicText;
    case 'japanese':
      const japaneseText = {
        contentdata: [
          {
            contenttile: 'コンテンツタグ',
            title: '投稿のタイトルはここにあり、2行です',
            button: '続きを読む',
            link: 'javascript:void(0)',
            image: {
              src: 'https://www.undrr.org/sites/default/files/2020-01/Home---about-us_0.jpg',
              alt: 'A person looks on',
            },
          },
        ],
      };
      return japaneseText;
    default:
      const dummy = {
        contentdata: [
          {
            contenttile: 'Vertical card',
            title: 'Title in large size with up to two lines of text',
            summary: `Climate change is a <a href="#" class="mg-card__text-link">global health emergency</a>, with impacts felt most acutely
by vulnerable populations and communities.
This paper explores health risks from climate change in a global context, setting out key risks actions`,
            labels: ['Label 1', 'Label 2'],
            button: 'Primary action',
            link: 'javascript:void(0)',
            image: {
              src: 'https://www.undrr.org/sites/default/files/2020-01/Home---about-us_0.jpg',
              alt: 'A person looks on',
            },
          },
        ],
      };
      return dummy;
  }
};
export default {
  title: 'Components/Cards/Vertical Card',
  component: VerticalCard,
  args: {
    variant: 'primary',
  },
  argTypes: {
    variant: {
      options: ['primary', 'secondary', 'tertiary', 'quaternary'],
      control: {
        type: 'inline-radio',
      },
    },
  },
};
export const DefaultVerticalCard = {
  play: checkPhotoCardEdges,
  render: (args, { globals: { locale } }) => {
    const caption = getCaptionForLocale(locale);
    return (
      <div
        style={{
          maxWidth: '300px',
        }}
      >
        <VerticalCard items={caption.contentdata} {...args}></VerticalCard>
      </div>
    );
  },
  name: 'Vertical Card',
};
export const PlainTitleVerticalCard = {
  render: (args, { globals: { locale } }) => {
    const caption = getCaptionForLocale(locale);
    return (
      <div
        style={{
          maxWidth: '300px',
        }}
      >
        <VerticalCard
          items={caption.contentdata}
          className="mg-card--plain-title"
          {...args}
        ></VerticalCard>
      </div>
    );
  },
  name: 'Plain title (opt-out)',
};
export const NoImageVerticalCard = {
  play: checkPhotoCardEdges,
  render: (args, { globals: { locale } }) => {
    const caption = getCaptionForLocale(locale);
    const noImageData = caption.contentdata.map(item => ({
      ...item,
      image: {
        src: null,
        alt: null,
      },
    }));
    return (
      <div
        style={{
          maxWidth: '300px',
        }}
      >
        <VerticalCard items={noImageData} {...args}></VerticalCard>
      </div>
    );
  },
  name: 'Vertical Card Without Image',
};

// Cards should normally be links. These stories cover the cases where they
// aren't, so the unlinked treatment is exercised alongside the linked one.

export const NoLinkVerticalCard = {
  render: (args, { globals: { locale } }) => {
    const caption = getCaptionForLocale(locale);
    const unlinked = caption.contentdata.map(item => ({
      ...item,
      link: null,
      button: null,
    }));
    return (
      <div
        style={{
          maxWidth: '300px',
        }}
      >
        <VerticalCard items={unlinked} {...args}></VerticalCard>
      </div>
    );
  },
  name: 'Without a link',
};
export const ButtonOnlyVerticalCard = {
  render: (args, { globals: { locale } }) => {
    const caption = getCaptionForLocale(locale);
    const buttonOnly = caption.contentdata.map(item => ({
      ...item,
      link: null,
      buttonLink: 'javascript:void(0)',
    }));
    return (
      <div
        style={{
          maxWidth: '300px',
        }}
      >
        <VerticalCard items={buttonOnly} {...args}></VerticalCard>
      </div>
    );
  },
  name: 'Button only, no card link',
};
export const MixedLinkVerticalCards = {
  render: (args, { globals: { locale } }) => {
    const [item] = getCaptionForLocale(locale).contentdata;
    const mixed = [
      {
        ...item,
      },
      {
        ...item,
        link: null,
        buttonLink: 'javascript:void(0)',
      },
      {
        ...item,
        link: null,
        button: null,
      },
    ];
    return (
      <div
        style={{
          display: 'grid',
          gap: '1rem',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
        }}
      >
        <VerticalCard items={mixed} {...args}></VerticalCard>
      </div>
    );
  },
  name: 'Mixed group (linked, button only, unlinked)',
};

// Reference for content already published through Drupal Gutenberg, which
// emits `<a href="">` and a sibling button rather than a plain-text title.
// Rendered as raw markup on purpose: it is what the CSS has to repair.
export const LegacyEmptyHrefMarkup = {
  render: () => (
    <div
      style={{
        maxWidth: '300px',
      }}
      dangerouslySetInnerHTML={{
        __html: `<article class="wp-block-undrr-undrr-card mg-card mg-card__vc">
  <div class="mg-card__visual">
    <img src="https://www.undrr.org/sites/default/files/2020-01/Home---about-us_0.jpg" alt="illustration" class="mg-card__image" loading="lazy">
  </div>
  <div class="mg-card__content">
    <header class="mg-card__title"><a href="">Jobs and Careers</a></header>
    <div class="mg-card__summary">Stay current on the latest vacancies and current job trends in disaster risk reduction.</div>
    <a href="javascript:void(0)" class="mg-button mg-button-primary mg-button-arrow" role="button" type="Primary">BUTTON</a>
  </div>
</article>`,
      }}
    />
  ),
  name: 'Legacy Gutenberg markup (empty href)',
};

// Mixed content deliberately exercises wrapping, missing media and missing CTAs.
const groupedCards = scrollCardExamples.map((card, index) => ({
  title: card.title,
  summary: card.summary,
  image: {
    src: index === 3 ? undefined : card.image,
    alt: card.alt,
  },
  button: index === 4 ? undefined : card.action,
  link: `#card-example-${index + 1}`,
}));

// Browser geometry assertions catch regressions that DOM-only tests cannot.
const checkCardRows = async ({ canvasElement }) => {
  await canvasElement.ownerDocument.fonts.ready;
  const rows = new Map();
  canvasElement.querySelectorAll('.mg-card__vc').forEach(card => {
    const bounds = card.getBoundingClientRect();
    const key = Math.round(bounds.top);
    const row = rows.get(key) || [];
    row.push(card);
    rows.set(key, row);
  });
  expect([...rows.values()].flat()).toHaveLength(groupedCards.length);
  rows.forEach(cards => {
    const bottoms = cards.map(card => card.getBoundingClientRect().bottom);
    expect(Math.max(...bottoms) - Math.min(...bottoms)).toBeLessThan(1);
    const actions = cards
      .map(card => card.querySelector('.mg-button'))
      .filter(Boolean);
    if (actions.length > 1) {
      const actionBottoms = actions.map(
        action => action.getBoundingClientRect().bottom
      );
      expect(
        Math.max(...actionBottoms) - Math.min(...actionBottoms)
      ).toBeLessThan(1);
    }
  });
};

export const StackedInColumn = {
  name: 'Stacked in a column',
  play: async ({ canvasElement }) => {
    await canvasElement.ownerDocument.fonts.ready;
    const columns = canvasElement.querySelectorAll('.mg-story-stack');
    const footer = canvasElement
      .querySelector('footer')
      .getBoundingClientRect();
    expect(columns).toHaveLength(2);
    columns.forEach((column, index) => {
      const cards = column.querySelectorAll('.mg-card__vc');
      expect(cards).toHaveLength(index === 0 ? 2 : 4);
      const bounds = column.getBoundingClientRect();
      let previousBottom = bounds.top;
      cards.forEach(card => {
        const rect = card.getBoundingClientRect();
        expect(rect.top).toBeGreaterThanOrEqual(previousBottom);
        previousBottom = rect.bottom;
      });
      expect(previousBottom).toBeLessThanOrEqual(bounds.bottom + 1);
      expect(previousBottom).toBeLessThanOrEqual(footer.top + 1);
    });
  },
  render: args => (
    <div style={{ maxWidth: '800px' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
        <div className="mg-story-stack" style={{ flex: '1 1 240px' }}>
          <VerticalCard {...args} items={groupedCards.slice(0, 2)} />
        </div>
        <div className="mg-story-stack" style={{ flex: '1 1 240px' }}>
          <VerticalCard {...args} items={groupedCards.slice(1, 5)} />
        </div>
      </div>
      <footer>End of related content</footer>
    </div>
  ),
};

export const InSeparateColumns = {
  name: 'In separate columns (uneven content)',
  play: async ({ canvasElement }) => {
    await canvasElement.ownerDocument.fonts.ready;
    const columns = Array.from(
      canvasElement.querySelectorAll('.mg-story-column')
    );
    expect(columns).toHaveLength(3);
    columns.forEach(column => {
      const card = column.querySelector('.mg-card__vc');
      const columnBottom = column.getBoundingClientRect().bottom;
      const cardBottom = card.getBoundingClientRect().bottom;
      const sibling = card.nextElementSibling;
      if (sibling) {
        const bounds = sibling.getBoundingClientRect();
        expect(bounds.top).toBeGreaterThanOrEqual(cardBottom);
        expect(bounds.bottom).toBeLessThanOrEqual(columnBottom + 1);
        return;
      }
      expect(Math.abs(columnBottom - cardBottom)).toBeLessThan(1);
    });
  },
  render: args => (
    <div
      style={{
        display: 'grid',
        // auto-fit rather than a fixed repeat(3, …): three columns above
        // ~800px, fewer below, so the demo does not push a 375px page
        // sideways. Each column is still its own box, which is what the
        // equal-height behaviour below is demonstrating.
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(240px, 100%), 1fr))',
        gap: '1rem',
        maxWidth: '900px',
      }}
    >
      {/* The outer cards fill their columns. The middle card shares
          its column with the paragraph, which must stay inside the row. */}
      <div className="mg-story-column">
        <VerticalCard {...args} items={[groupedCards[0]]} />
      </div>
      <div className="mg-story-column">
        <VerticalCard {...args} items={[groupedCards[1]]} />
        <p>
          Extra content below the card makes this column taller than its
          neighbours.
        </p>
      </div>
      <div className="mg-story-column">
        <VerticalCard {...args} items={[groupedCards[2]]} />
      </div>
    </div>
  ),
};
export const GridOfCards = {
  play: checkCardRows,
  render: args => (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
        gap: '1rem',
        maxWidth: '1000px',
      }}
    >
      <VerticalCard {...args} items={groupedCards} />
    </div>
  ),
};
export const FlexRowOfCards = {
  play: checkCardRows,
  render: args => (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'stretch',
        gap: '1rem',
        maxWidth: '1000px',
      }}
    >
      {groupedCards.map(card => (
        <div
          key={card.link}
          style={{
            display: 'flex',
            flex: '1 1 260px',
            minWidth: 0,
          }}
        >
          <VerticalCard {...args} items={[card]} />
        </div>
      ))}
    </div>
  ),
};
export const ScrollingCards = {
  play: checkCardRows,
  render: args => (
    <ScrollContainer stretchItems itemWidth="280px" showArrows>
      {groupedCards.map(card => (
        <VerticalCard {...args} key={card.link} items={[card]} />
      ))}
    </ScrollContainer>
  ),
};
export const NoLabels = {
  name: 'Without labels',
  render: (args, { globals: { locale } }) => {
    const data = getCaptionForLocale(locale).contentdata.map(item => ({
      ...item,
      labels: [null, null],
    }));
    return (
      <div
        style={{
          maxWidth: '300px',
        }}
      >
        <VerticalCard {...args} items={data} />
      </div>
    );
  },
  play: checkPhotoCardEdges,
};
