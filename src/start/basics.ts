// Licence and basics for the Getting started screen. Licence copy from the
// NSW DPI fishing fee and exemptions pages, read 28 Nov 2026.

export const LICENCE: { text: string; url: string } = {
  text:
    'In NSW you must pay the recreational fishing fee if you are 18 or over, and carry your receipt (digital or card) while fishing. ' +
    'Fees: $7 for 3 days, $14 for 1 month, $35 for 1 year, $85 for 3 years. ' +
    'Exemptions include under-18s, Aboriginal people and some pensioner card holders. ' +
    'Checked 28 Nov 2026.',
  url: 'https://www.service.nsw.gov.au/services/recreational-fishing-licence',
};

export const BASICS: { title: string; text: string }[] = [
  {
    title: 'Check the zone first',
    text: 'Open the spot and read the zone banner before you fish. Sanctuary zones are no-fishing areas.',
  },
  {
    title: 'Measure, then keep or release',
    text: 'Measure every fish against the legal length on its card. Bream, snapper, sand whiting and tailor are measured to the fork of the tail. Flathead and mulloway are measured to the tip of the tail.',
  },
  {
    title: 'Releasing a fish',
    text: 'Wet your hands, keep the fish in the water if you can, and be quick. If it swallowed the hook, cut the line close to its mouth instead of pulling.',
  },
  {
    title: 'Set the drag',
    text: 'Set the reel’s drag so a firm pull on the line takes some out. A big fish can then run without breaking it.',
  },
  {
    title: 'Bait and berley',
    text: 'Prawns, pilchards, whitebait and squid from a tackle shop cover most fish. A little berley brings fish to you; too much fills them up.',
  },
  {
    title: 'Keeping your catch',
    text: 'Put fish you keep straight into an esky with ice so they stay fresh.',
  },
  {
    title: 'Eating advice',
    text: 'Some waters have official eating advice, like Sydney Harbour and parts of the Georges River. The app shows it on the spot.',
  },
  {
    title: 'Take your rubbish home',
    text: 'Bring old line, hooks and bait bags home. Birds and other animals get tangled in line.',
  },
];
