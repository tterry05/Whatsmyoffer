export interface GuideSection {
  heading: string;
  id: string;
  content: string;
}

export interface FAQItem {
  question: string;
  answer: string;
}

export interface Guide {
  slug: string;
  title: string;
  metaTitle: string;
  metaDescription: string;
  keywords: string[];
  lastUpdated: string;
  tldr: string;
  sections: GuideSection[];
  faqs: FAQItem[];
  relatedSlugs: string[];
}
