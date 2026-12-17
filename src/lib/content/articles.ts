export interface Article {
  id: string
  title: string
  paragraphs: string[]
}

export const ARTICLES: Article[] = [
  {
    id: 'pms',
    title: 'Understanding PMS',
    paragraphs: [
      'Premenstrual syndrome (PMS) is the name for the mix of physical and emotional symptoms many people notice in the week or two before their period. Common ones include bloating, tender breasts, headaches, irritability and low energy.',
      'These symptoms are linked to the natural rise and fall of hormones across the cycle. They usually ease once bleeding starts.',
      'Gentle movement, regular sleep, steady meals and cutting back on alcohol or caffeine help some people. If symptoms are severe or get in the way of daily life, talk to a doctor — there are treatments that can help.',
    ],
  },
  {
    id: 'sleep',
    title: 'Sleep & hormones',
    paragraphs: [
      'Sleep and the menstrual cycle affect each other. Some people sleep worse in the late luteal phase, when body temperature rises slightly and hormone levels shift.',
      'Going to bed and waking at consistent times, keeping the bedroom cool and dimming screens an hour before bed can make a difference.',
      'If you log your sleep for a few cycles, you may spot a pattern of when your sleep is most disrupted.',
    ],
  },
  {
    id: 'cycle-basics',
    title: 'Your cycle, phase by phase',
    paragraphs: [
      'A cycle starts on the first day of your period. The follicular phase runs from then until ovulation, when an egg is released. After ovulation the luteal phase lasts until the next period.',
      'Cycle length varies from person to person and from month to month. Ruler’s predictions are estimates based on your own logged history.',
      'Ovulation timing is not the same for everyone, so predictions should never be used as a method of contraception.',
    ],
  },
]
