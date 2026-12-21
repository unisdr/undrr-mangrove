import { withLanguage } from '../../../.storybook/withLanguage';
// stories\Components\Tab\Tab.stories.jsx
import { Tab } from './Tab';
import OnThisPageNav from '../OnThisPageNav/OnThisPageNav';
import './tab-stories.scss';
import { expect, within } from 'storybook/test';

// Tab content (tabdata) per locale — separate from UI labels.
const getCaptionForLocale = locale => {
  switch (locale) {
    case 'arabic':
      return [
        {
          text: 'عنوان التبويب 1',
          text_id: 'tab-1',
          data: 'بصفته مكتب الأمم المتحدة للحد من مخاطر الكوارث، يجمع المكتب الشركاء وينسق الأنشطة لإنشاء مجتمعات أكثر أمانًا ومرونة.',
        },
        {
          text: 'عنوان التبويب 2',
          text_id: 'tab-2',
          data: 'إطار سنداي هو خارطة الطريق العالمية للحد من الخسائر البشرية والاقتصادية الناتجة مباشرة عن الكوارث.',
          is_default: 'true',
        },
        {
          text: 'عنوان التبويب 3 وهو أطول قليلاً',
          text_id: 'tab-3',
          data: 'المراجعة النصفية لإطار سنداي - سجل اهتمامك للمشاركة في المشاورات حول الإعلان السياسي.',
        },
      ];
    case 'japanese':
      return [
        {
          text: 'タブ1',
          text_id: 'tab-1',
          data: 'ダミーテキストとは、Webサイトのモックアップを埋めるために使用されるコンテンツの一部を指します。このテキストは、WebデザイナーがWebサイトが完成品としてどのように見えるかをよりよく想像するのに役立ちます。ダミーテキストには何の意味もないことを理解することが重要です。その唯一の目的は、著作権を侵害することなく、「単語のような」コンテンツで空白を埋めることです。',
        },
        {
          text: 'タブ2',
          text_id: 'tab-2',
          data: 'このテキストは、WebデザイナーがWebサイトが完成品としてどのように見えるかをよりよく想像するのに役立ちます。ダミーテキストには何の意味もないことを理解することが重要です。その唯一の目的は、著作権を侵害することなく、「単語のような」コンテンツで空白を埋めることです。',
          is_default: 'true',
        },
        {
          text: 'タブ3',
          text_id: 'tab-3',
          data: 'ダミーテキストとは、Webサイトのモックアップを埋めるために使用されるコンテンツの一部を指します。このテキストは、WebデザイナーがWebサイトが完成品としてどのように見えるかをよりよく想像するのに役立ちます。ダミーテキストには何の意味もないことを理解することが重要です。',
        },
      ];
    case 'english':
    default:
      return [
        {
          text: 'Tab title 1',
          text_id: 'tab-1',
          data: "<a href='#'>As the United Nations Office for Disaster Risk Reduction</a>, UNDRR convenes partners and coordinates activities to create safer, more resilient communities.",
        },
        {
          text: 'Tab title 2',
          text_id: 'tab-2',
          data: "The Sendai Framework is the <a href='#'>global roadmap</a> for reducing human and economic loss as a direct result of disasters.",
          is_default: 'true',
        },
        {
          text: 'Tab title 3 i am a bit longer and on and on',
          text_id: 'tab-3',
          data: 'Midterm Review of the Sendai Framework - Register your interest for consultations on the Political Declaration.',
        },
      ];
  }
};

export default {
  title: 'Components/Tabs',
  component: Tab,
  decorators: [withLanguage],
  // Storybook 11 infers argTypes through its docgen service, which a
  // standalone iframe.html does not load. Declared here so `?args=` links can
  // set this prop on stories whose args do not already include it.
  argTypes: {
    stackOnMobile: { control: 'boolean' },
  },
};

export const Tabs = {
  render: (args, { globals: { locale } }) => {
    let caption = getCaptionForLocale(locale);
    caption = caption.map(tab => ({ ...tab, is_default: 'false' }));
    return <Tab {...args} tabdata={caption} />;
  },
};

export const TabsWithDefault = {
  render: (args, { globals: { locale } }) => {
    const caption = getCaptionForLocale(locale);
    return <Tab {...args} tabdata={caption} />;
  },
};

export const StackedTabs = {
  render: (args, { globals: { locale } }) => {
    const caption = getCaptionForLocale(locale);
    return <Tab {...args} tabdata={caption} variant="stacked" />;
  },
};

export const StackedWithDefaultOpen = {
  render: (args, { globals: { locale } }) => {
    const caption = getCaptionForLocale(locale);
    return <Tab {...args} tabdata={caption} variant="stacked" defaultOpen />;
  },
  name: 'Stacked with default open',
};

export const StackedWithDeepLink = {
  render: (args, { globals: { locale } }) => {
    const caption = getCaptionForLocale(locale);
    return (
      <>
        <p>Click a link below to activate a section via deep link:</p>
        <ul>
          <li>
            <a href="#mg-tabs__section-tab-1">Open section 1</a>
          </li>
          <li>
            <a href="#mg-tabs__section-tab-2">Open section 2</a>
          </li>
          <li>
            <a href="#mg-tabs__section-tab-3">Open section 3</a>
          </li>
        </ul>
        <Tab {...args} tabdata={caption} variant="stacked" />
      </>
    );
  },
  name: 'Stacked with deep link',
};

const faqData = [
  {
    text: 'What is the Sendai Framework?',
    text_id: 'faq-sendai',
    data: '<p>The Sendai Framework for Disaster Risk Reduction 2015-2030 is a voluntary, non-binding agreement that maps out a broad, people-centred approach to disaster risk reduction.</p>',
  },
  {
    text: 'How do I report national progress?',
    text_id: 'faq-reporting',
    data: '<p>National progress is reported through the <a href="#">Sendai Framework Monitor</a>, an online tool for countries to track and report on their implementation.</p>',
  },
  {
    text: 'What data sources are available?',
    text_id: 'faq-data',
    data: '<p>Several data platforms support disaster risk reduction:</p><ul><li>DesInventar Sendai — disaster loss data</li><li>Sendai Monitor — national progress reports</li><li>Global Risk Data Platform — hazard and risk data</li></ul>',
  },
  {
    text: 'Who can I contact for support?',
    text_id: 'faq-contact',
    data: '<p>Contact the UNDRR regional offices or visit <a href="#">preventionweb.net</a> for resources and community support.</p>',
  },
];

export const StackedAsFaq = {
  render: args => (
    <Tab
      {...args}
      tabdata={faqData}
      variant="stacked"
      defaultOpen={false}
      filterable
      labels={{ filterPlaceholder: 'Filter questions…', ...args.labels }}
    />
  ),
  name: 'Stacked as FAQ',
  play: async ({ canvasElement }) => {
    // Limit document-wide search and selection changes to the browser suite.
    if (import.meta.env.MODE !== 'test') return;
    const panel = canvasElement.querySelector('[hidden="until-found"]');
    await expect(panel).not.toBeNull();
    await expect(getComputedStyle(panel).display).not.toBe('none');
    await expect(panel.offsetHeight).toBe(0);
    try {
      await expect(
        window.find('voluntary, non-binding', false, false, true)
      ).toBe(true);
    } finally {
      window.getSelection()?.removeAllRanges();
    }
  },
};

export const StackedSingleOpen = {
  render: args => (
    <Tab
      {...args}
      tabdata={faqData}
      variant="stacked"
      defaultOpen={false}
      singleOpen
    />
  ),
  name: 'Stacked single-open',
};

export const StackedFaqAccordion = {
  render: args => (
    <Tab
      {...args}
      tabdata={faqData}
      variant="stacked"
      defaultOpen={false}
      singleOpen
      filterable
      labels={{ filterPlaceholder: 'Search questions…', ...args.labels }}
    />
  ),
  name: 'Stacked FAQ accordion',
};

const sectionData = [
  ['Overview', 'An overview of the programme and its priorities.'],
  ['Risk knowledge', 'Evidence and resources to understand disaster risk.'],
  ['Early warning', 'Early warning systems that reach everyone at risk.'],
  [
    'Local resilience',
    'Support for cities and communities building resilience.',
  ],
  ['Progress and reporting', 'Track progress against the Sendai Framework.'],
  ['Resources', 'Explore publications, tools and learning materials.'],
].map(([text, summary], index) => ({
  text,
  text_id: `rail-${index + 1}`,
  data: `<p>${summary}</p>`,
}));

export const CentredGroup = {
  args: {
    tabdata: sectionData.slice(0, 3),
    labels: { tabListLabel: 'Programme sections' },
  },
};

export const ScrollableGroup = {
  args: {
    tabdata: sectionData,
    labels: { tabListLabel: 'Programme sections' },
  },
};

export const StacksOnMobile = {
  args: {
    tabdata: sectionData,
    stackOnMobile: true,
    labels: { tabListLabel: 'Programme sections' },
  },
  parameters: {
    docs: {
      description: {
        story:
          'Resize below 480px to switch to stacked disclosures. At 480px and above, the same sections use the horizontal rail. The selected panel is retained when changing layout.',
      },
    },
  },
};

export const NarrowContainer = {
  ...ScrollableGroup,
  decorators: [
    Story => (
      <div style={{ maxWidth: '24rem' }}>
        <Story />
      </div>
    ),
  ],
};

export const OversizedLabel = {
  args: {
    tabdata: sectionData.map((tab, index) =>
      index === 1
        ? {
            ...tab,
            text: 'Understanding disaster risk and strengthening resilience across communities and institutions',
          }
        : tab
    ),
  },
  decorators: [
    Story => (
      <div style={{ maxWidth: '24rem' }}>
        <Story />
      </div>
    ),
  ],
};

export const OffscreenDefault = {
  args: {
    tabdata: sectionData.map((tab, index) => ({
      ...tab,
      is_default: index === sectionData.length - 1 ? 'true' : 'false',
    })),
  },
  decorators: [
    Story => (
      <div style={{ maxWidth: '24rem' }}>
        <Story />
      </div>
    ),
  ],
};

export const HorizontalDeepLink = {
  render: args => (
    <>
      <p>
        <a href="#mg-tabs__section-rail-6">Open resources</a>
      </p>
      <Tab {...args} tabdata={sectionData} />
    </>
  ),
};

export const IndependentGroups = {
  render: args => (
    <>
      <Tab
        {...args}
        tabdata={sectionData}
        labels={{ tabListLabel: 'Programme sections', ...args.labels }}
      />
      <Tab
        {...args}
        tabdata={sectionData
          .slice(0, 3)
          .map(tab => ({ ...tab, text_id: `second-${tab.text_id}` }))}
        labels={{ tabListLabel: 'Related sections', ...args.labels }}
      />
    </>
  ),
};

export const RightToLeft = {
  globals: { locale: 'arabic' },
  args: { labels: { tabListLabel: 'أقسام البرنامج' } },
  render: args => (
    <div dir="rtl" lang="ar">
      <Tab {...args} tabdata={getCaptionForLocale('arabic')} />
      <Tab
        {...args}
        variant="stacked"
        filterable
        tabdata={getCaptionForLocale('arabic').map(tab => ({
          ...tab,
          text_id: `stacked-${tab.text_id}`,
        }))}
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole('tablist', { name: 'أقسام البرنامج' })
    ).toBeInTheDocument();
    await expect(
      await canvas.findByPlaceholderText('تصفية الأقسام…')
    ).toBeInTheDocument();
    const groups = canvasElement.querySelectorAll('.mg-tabs');
    await expect(groups).toHaveLength(2);
    await Promise.all(
      Array.from(groups, async group => {
        await expect(group).toHaveAttribute('lang', 'ar');
        await expect(group).toHaveAttribute('dir', 'rtl');
        await expect(group).toHaveAttribute(
          'data-mg-js-tabs-label',
          'أقسام البرنامج'
        );
        await expect(getComputedStyle(group).direction).toBe('rtl');
      })
    );
  },
};

// The component owns sticky geometry; the fixture composes the page offset.
export const StickyWithinSection = {
  name: 'Sticky within section',
  args: { sticky: true },
  render: (args, { globals: { locale } }) => {
    const caption = getCaptionForLocale(locale).map((tab, index) => ({
      ...tab,
      text_id: `sticky-${index}`,
      data: Array.from({ length: 12 }, () => `<p>${tab.data}</p>`).join(''),
    }));
    return (
      <div className="mg-tabs-sticky-example">
        <OnThisPageNav
          lang={args.lang}
          dir={args.dir}
          items={[
            { href: '#sticky-example-tabs', text: caption[0].text },
            { href: '#sticky-example-after', text: caption[1].text },
          ]}
        />
        <div className="mg-tabs-sticky-example__intro">
          <h1>{caption[0].text}</h1>
          <p>{caption[0].text}</p>
        </div>
        <section
          id="sticky-example-tabs"
          className="mg-tabs-sticky-example__tabs"
        >
          <h2>{caption[1].text}</h2>
          <Tab {...args} tabdata={caption} />
        </section>
        <section
          id="sticky-example-after"
          className="mg-tabs-sticky-example__after"
        >
          <h2>{caption[2].text}</h2>
        </section>
      </div>
    );
  },
};
