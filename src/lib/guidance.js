import { addDays, today } from './dates'

/*
  The coach. Everything Pursuit suggests (follow-up timing, stage tips,
  resume tailoring steps, message starters, encouragement) lives here,
  with the source each piece of advice came from.
*/

export const SOURCES = {
  hoh: { name: 'Hiring Our Heroes', url: 'https://www.hiringourheroes.org/stories/networking-the-art-of-following-up/' },
  preplounge: { name: 'PrepLounge', url: 'https://www.preplounge.com/consulting-forum/when-to-follow-up-after-a-networking-call-21917' },
  bni: { name: 'BNI', url: 'https://www.bni.com/the-latest/blog-news/how-to-follow-up-after-a-networking-event/' },
  indeed: { name: 'Indeed', url: 'https://www.indeed.com/career-advice/resumes-cover-letters/tailoring-resume' },
  arizona: { name: 'University of Arizona Career Services', url: 'https://career.arizona.edu/resources/tailoring-your-resume/' },
}

// ------------------------------------------------------------
// Follow-up timing
// ------------------------------------------------------------

// How long to wait before checking in on an application you haven't heard back on.
export const APPLICATION_CHECK_IN_DAYS = 14

/*
  Suggested follow-up dates for a contact, based on the last touchpoint.
  Returns up to two options, each with a short reason and its source.
*/
export function suggestFollowUps(lastTouchpoint) {
  const kind = lastTouchpoint?.kind
  const from = lastTouchpoint?.happened_on ?? today()
  const summary = (lastTouchpoint?.summary ?? '').toLowerCase()
  const alreadyThanked = /thank/.test(summary)

  // After meeting in person, on a call, or at an event: thank them while it's fresh.
  if (['coffee', 'call', 'event'].includes(kind) && !alreadyThanked) {
    return [
      {
        date: laterOf(addDays(from, 1)),
        label: 'Send a thank-you',
        reason: 'Follow up within 24 to 48 hours, while the conversation is fresh. Mention something specific you talked about.',
        source: 'bni',
      },
      {
        date: laterOf(addDays(from, 90)),
        label: 'Reconnect in 3 months',
        reason: 'Small, steady check-ins every few months build the relationship more than one polished message.',
        source: 'bni',
      },
    ]
  }

  // After a message or email that hasn't been answered: give it 2 to 3 weeks.
  if (['message', 'email'].includes(kind) && !alreadyThanked) {
    return [
      {
        date: laterOf(addDays(from, 14)),
        label: 'Check in after 2 weeks',
        reason: 'If you haven\'t heard back, 2 to 3 weeks is a reasonable time to follow up. Keep it short and thank them again.',
        source: 'preplounge',
      },
      {
        date: laterOf(addDays(from, 90)),
        label: 'Reconnect in 3 months',
        reason: 'If you said you\'d reconnect in a few months, put it on the calendar so it actually happens.',
        source: 'bni',
      },
    ]
  }

  // After a thank-you, or anything else: keep the relationship warm.
  return [
    {
      date: laterOf(addDays(from, 90)),
      label: 'Reconnect in 3 months',
      reason: 'Share an update, congratulate them on news, or send something related to what you talked about.',
      source: 'bni',
    },
  ]
}

// Never suggest a date in the past.
function laterOf(date) {
  return date < today() ? today() : date
}

// ------------------------------------------------------------
// Message starters (fill in the blanks, never send as-is)
// ------------------------------------------------------------

export function messageStarters(contact) {
  const first = contact?.name?.split(' ')[0] || 'there'
  const where = contact?.where_met ? ` at ${contact.where_met}` : ''

  return [
    {
      id: 'thanks',
      label: 'Thank-you',
      source: 'hoh',
      text: `Hi ${first}, thank you for taking the time to talk with me${where}. I really enjoyed hearing about [something specific they shared]. [One line on what you'll do with their advice.] I'd love to stay in touch.`,
    },
    {
      id: 'check-in',
      label: 'Check-in',
      source: 'preplounge',
      text: `Hi ${first}, thanks again for your help with [the role or topic]. I wanted to check in and see if there are any updates or next steps I should know about. I'm still very interested and happy to share anything that would help.`,
    },
    {
      id: 'reconnect',
      label: 'Reconnect',
      source: 'bni',
      text: `Hi ${first}, I saw [their news, a post, or an article related to your conversation] and thought of you. [A quick update on your search.] Hope things are going well on your end!`,
    },
  ]
}

// The rules every message should pass, from the sources above.
export const MESSAGE_RULES = [
  'Mention something you could only say to this person.',
  'Keep it short and move the conversation forward.',
  'If you promised a resource or intro, include it.',
  'Use whichever channel they actually answer on.',
]

// ------------------------------------------------------------
// Tips for each stage of a job
// ------------------------------------------------------------

export const STAGE_TIPS = {
  saved: {
    title: 'Before you apply',
    tips: [
      'Tailor your resume to this posting. Use the helper below to find the words the employer repeats.',
      'Check if you know anyone at this company. A referral or a quick chat can get your resume seen.',
      'Set an "Apply by" date so it shows up on your Today page.',
    ],
    source: 'arizona',
  },
  applied: {
    title: 'While you wait',
    tips: [
      `If you haven't heard back in about 2 weeks, check in. Keep it brief, restate your interest, and ask about next steps.`,
      'If someone referred you and it goes quiet, ask them for the recruiter or HR contact so you can follow up directly.',
      'Keep the conversation brief and courteous. Thank them again for their time.',
    ],
    source: 'preplounge',
  },
  interviewing: {
    title: 'Interview stage',
    tips: [
      'Send a thank-you within 24 hours of every interview. Most hiring managers notice, and few candidates do it.',
      'Mention something specific from the conversation, or a skill you didn\'t get to talk about.',
      'Log who you met as contacts so you remember names for the next round.',
    ],
    source: 'hoh',
  },
  offer: {
    title: 'You have an offer',
    tips: [
      'Take a breath and celebrate. Then get the offer in writing before you decide.',
      'Thank everyone who helped you get here, including people who referred you.',
      'If you\'re still interviewing elsewhere, let those companies know you have an offer and a deadline.',
    ],
    source: 'hoh',
  },
  closed: {
    title: 'Closing this one out',
    tips: [
      'A no on this role isn\'t a no on you. Most searches have a lot of these before the yes.',
      'If you interviewed, it\'s fine to ask for brief feedback and to stay in touch for future roles.',
      'Keep the contacts you made. People remember candidates who handled a no well.',
    ],
    source: 'hoh',
  },
}

// ------------------------------------------------------------
// Resume tailoring checklist (Indeed + Arizona)
// ------------------------------------------------------------

export const TAILORING_STEPS = [
  { id: 'keywords', label: 'Mark the keywords and phrases in the posting', source: 'arizona' },
  { id: 'priorities', label: 'Note what they repeat or list first. Those are their priorities.', source: 'arizona' },
  { id: 'summary', label: 'Update your summary with the job title and top keywords', source: 'indeed' },
  { id: 'bullets', label: 'Lead each role with your most relevant bullets, using their words', source: 'indeed' },
  { id: 'results', label: 'Add numbers and results where you can', source: 'indeed' },
  { id: 'skills', label: 'List their priority skills first in your skills section', source: 'indeed' },
  { id: 'cut', label: 'Cut what isn\'t relevant and keep it to one page', source: 'arizona' },
  { id: 'proof', label: 'Proofread, skip columns and text boxes, and name the file well', source: 'arizona' },
]

// ------------------------------------------------------------
// Keyword finder: the words a job posting repeats most
// ------------------------------------------------------------

const STOPWORDS = new Set(`a about above across after again against all also am an and any are as at be because been before being
between both but by can could did do does doing during each either etc for from further had has have having he her here
hers him his how i if in into is it its itself just me more most must my no nor not of off on once only or other our ours
out over own per same she should so some such than that the their theirs them then there these they this those through to
too under until up very via was we well were what when where which while who whom why will with within without would you
your yours yourself able ability across based including include includes including job role position candidate candidates
team teams work working company opportunity opportunities experience experiences years year required requirements preferred
qualifications responsibilities responsible strong excellent new using use help helps ensure across like make makes
one two three plus etc us within across key may also ideal looking join please apply equal employer status applicants`.split(/\s+/))

/*
  Finds the most-repeated words and two-word phrases in a job posting.
  The Arizona guide says repetition is the clearest signal of what an
  employer cares about most.
*/
export function findKeywords(text, limit = 18) {
  if (!text?.trim()) return []

  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9+#./\s-]/g, ' ')
    .split(/\s+/)
    .map((w) => w.replace(/^[-./]+|[-./]+$/g, ''))
    .filter(Boolean)

  const counts = new Map()
  const bump = (term) => counts.set(term, (counts.get(term) ?? 0) + 1)

  words.forEach((word, i) => {
    const usable = (w) => w && w.length > 1 && !STOPWORDS.has(w) && !/^\d+$/.test(w)
    if (usable(word)) bump(word)
    const next = words[i + 1]
    if (usable(word) && usable(next)) bump(`${word} ${next}`)
  })

  // Count "design system" and "design systems" as the same thing,
  // shown in whichever form the posting uses more.
  for (const [term, n] of [...counts.entries()]) {
    if (!term.endsWith('s') || term.length < 5) continue
    const singular = term.slice(0, -1)
    if (!counts.has(singular)) continue
    const m = counts.get(singular)
    const [keep, drop] = n >= m ? [term, singular] : [singular, term]
    counts.set(keep, n + m)
    counts.delete(drop)
  }

  const ranked = [...counts.entries()].sort(
    (a, b) => b[1] - a[1] || b[0].includes(' ') - a[0].includes(' '),
  )

  // Keep anything mentioned 2 or more times. If a phrase like
  // "design systems" made the list, skip its single words unless
  // they also show up a lot on their own.
  const result = []
  for (const [term, n] of ranked) {
    if (result.length >= limit || n < 2) break
    const coveredBy = result.find((r) => r.term.includes(' ') && r.term.split(' ').some((w) => term.startsWith(w)))
    if (!term.includes(' ') && coveredBy && n <= coveredBy.count + 1) continue
    result.push({ term, count: n })
  }

  // Short posting? Fill in with single words mentioned once.
  for (const [term, n] of ranked) {
    if (result.length >= Math.min(limit, 10)) break
    if (n === 1 && !term.includes(' ') && !result.some((r) => r.term.includes(term))) result.push({ term, count: n })
  }
  return result
}

// ------------------------------------------------------------
// Encouragement
// ------------------------------------------------------------

const ENCOURAGEMENT = [
  'Every application is practice for the one that works.',
  'Progress over perfection. Send the one you have.',
  'A no is information, not a verdict.',
  'Small steps every day add up faster than big bursts once a month.',
  'The people you meet now will matter for years, not just this search.',
  'You only need one yes.',
  'Rest counts as part of the process too.',
]

// Same line all day, a new one tomorrow.
export function dailyEncouragement() {
  const day = Math.floor(Date.now() / 86_400_000)
  return ENCOURAGEMENT[day % ENCOURAGEMENT.length]
}

// What to say right after someone takes an action.
export const CHEERS = {
  applied: (company) => `You applied to ${company}. That's one more door knocked on.`,
  interviewing: (company) => `${company} wants to talk to you. Remember to send a thank-you within 24 hours of the interview.`,
  offer: (company) => `An offer from ${company}! Take a moment to celebrate.`,
  closed: () => `Closed out. A no on this one isn't a no on you.`,
}
