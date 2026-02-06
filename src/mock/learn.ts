export interface LearnContent {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  videoUrl: string;
  brief: string;
  fullContent: string;
  s_factor: number;
  duration: number;
  category: 'how-to-guides' | 'academy';
}

export const mockLearnContent: LearnContent[] = [
  {
    id: '1',
    slug: 'crypto-for-beginners',
    title: 'Crypto for beginners',
    subtitle: 'Understanding cryptocurrency fundamentals',
    videoUrl: 'https://vimeo.com/1131330938?fl=ip&fe=ec',
    brief:
      'Start from the basics and learn what cryptocurrency is, how blockchains work, and why this matters.',
    fullContent: '',
    s_factor: 0.85,
    duration: 90,
    category: 'academy',
  },
  {
    id: '3',
    slug: 'what-is-lisar-in-depth',
    title: "What is Lisar?",
    subtitle: "Deep dive into Lisar's mission and technology",
    videoUrl: 'https://vimeo.com/1131343545?share=copy&fl=sv&fe=ci',
    brief:
      "Explore how Lisar makes crypto staking accessible and learn about the Livepeer network that powers your earnings.",
    fullContent: '',
    s_factor: 1,
    duration: 155,
    category: 'academy',
  },
  {
    id: '5',
    slug: 'where-do-rewards-come-from',
    title: 'Where do the rewards come from?',
    subtitle: 'Understanding the legitimacy of staking rewards',
    videoUrl: 'https://vimeo.com/1131306496?fl=ip&fe=ec',
    brief:
      'Discover how blockchain rewards work and why staking is a legitimate way to earn income through network security.',
    fullContent: '',
    s_factor: 1,
    duration: 86,
    category: 'academy',
  },
  {
    id: '6',
    slug: 'risks-associated-with-staking',
    title: 'Risks associated with staking',
    subtitle: 'Comprehensive risk analysis for informed decisions',
    videoUrl: 'https://vimeo.com/1131317928?fl=ip&fe=ec',
    brief:
      'Deep dive into the four main risks of staking: counterparty, volatility, orchestrator actions, and governance risks.',
    fullContent: '',
    s_factor: 1.02,
    duration: 78,
    category: 'academy',
  },
  {
    id: '8',
    slug: 'conclusion-and-community-links',
    title: 'Conclusion and community links',
    subtitle: 'Next steps and joining the Lisar community',
    videoUrl: 'https://vimeo.com/1131329056?fl=ip&fe=ec',
    brief:
      'Wrap up your learning journey and discover how to connect with the Lisar community for ongoing support.',
    fullContent: '',
    s_factor: 1.02,
    duration: 63,
    category: 'academy',
  },
  {
    id: '9',
    slug: 'how-to-deposit',
    title: 'How to Deposit',
    subtitle: 'Learn how to add funds to your Lisar wallet',
    videoUrl: 'https://vimeo.com/1148260957?fl=ip&fe=ec',
    brief:
      'A quick guide on depositing funds into your Lisar wallet to get started.',
    fullContent: '',
    s_factor: 1.02,
    duration: 45,
    category: 'how-to-guides',
  },
  {
    id: '10',
    slug: 'how-to-stake',
    title: 'How to Vest on Lisar',
    subtitle: 'Step-by-step guide to staking your LPT',
    videoUrl: 'https://vimeo.com/1148260986?fl=ip&fe=ec',
    brief:
      "Learn how to stake your LPT tokens and start earning rewards.",
    fullContent: '',
    s_factor: 1.02,
    duration: 48,
    category: 'how-to-guides',
  },
  {
    id: '11',
    slug: 'how-to-unstake',
    title: 'How to Unvest on Lisar',
    subtitle: 'Understand the unstaking process and unbonding period',
    videoUrl: 'https://vimeo.com/1148266260?fl=ip&fe=ec',
    brief:
      "Learn how to unstake your staked LPT tokens from a validator.",
    fullContent: '',
    s_factor: 1.02,
    duration: 41,
    category: 'how-to-guides',
  },
  {
    id: '12',
    slug: 'how-to-withdraw',
    title: 'How to Withdraw',
    subtitle: 'Withdraw your funds from your Lisar wallet to your bank account',
    videoUrl: 'https://vimeo.com/1148261031?fl=ip&fe=ec',
    brief:
      'A simple guide to withdrawing from your Lisar wallet to your bank account.',
    fullContent: '',
    s_factor: 1.02,
    duration: 45,
    category: 'how-to-guides',
  },
];
