// The whiteboard of the owners, as data: 6 areas, 4 workflows each, always 5 steps. Start, app, check, approval, result.
// Each step says how it stands today: a = works in the app, h = a person does it by hand for now, k = ready but needs a connection,
// x = not built, you = an owner decides, n = no owner needed.
import { h, icon } from './ui.js';

// s = in the practice copy a made-up system answers. In the real app a person does it by hand for now.
let practice = false; export const mode = (on) => { practice = on; };
const kind = ([, s]) => s === 's' ? (practice ? 'sim' : 'h') : s === 'k' && practice ? 'sim' : s, why = ([, s, w, real]) => s === 's' && !practice ? real : w;
const a = (t) => [t, 'a'], by = (t, why) => [t, 'h', why], key = (t, why) => [t, 'k', why], you = (t) => [t, 'you'], no = (t = 'No approval needed') => [t, 'n'];
const MAIL = 'Needs your email or Teams', SIGN = 'Signed copy is added by hand, PandaDoc is not connected', DEVOPS = 'Needs the Azure DevOps key', MS = 'Needs the Microsoft 365 key', sim = (t, w, real) => [t, 's', w, real];
export const FLOWS = {
  payroll: { name: 'Monthly payroll', page: 'payroll', steps: [a('Leave and hours close on the 25th'), a('The app works out the pay'), a('Big changes and missing hours are checked'), you('You approve the total'), by('Salaries are paid, payslips are ready', 'Accounting pays in the bank by hand')] },
  invoices: { name: 'Invoices to clients', page: 'invoices', steps: [a('The approved hours of the month'), a('The invoice is drafted'), a('Hours and prices are checked'), you('You approve it'), key('Sent, and the money is followed', MAIL)] },
  bills: { name: 'Bills and taxes', page: 'bills', steps: [by('A bill arrives', 'Somebody adds the file, the invoices mailbox is not connected'), a('The app reads the bill'), a('Double bills, GST and TDS are checked'), you('You approve the payment'), by('Paid, and found in the bank', 'The bank file is added by hand')] },
  close: { name: 'Month end', page: 'close', steps: [a('The month ends'), by('The bank is compared', 'The bank file is added by hand'), a('One page shows everything odd'), you('You read it and close the month'), by('The CA gets the papers and dates', 'Accounting gives the papers by hand')] },
  hire: { name: 'Hiring', page: 'hr', steps: [a('A person is chosen'), by('Record and background check', 'HR writes it here, Zoho People is not connected'), a('Offer letter and NDA are drafted'), you('You approve the offer'), by('Signed and filed', SIGN)] },
  join: { name: 'Joining', page: 'hr', steps: [a('The joining date is set'), sim('Record, account, laptop and access are made', 'Zoho People, Microsoft 365, Intune and Azure DevOps are not connected', 'A person does it from the list'), key('Each person is reminded', MAIL), no(), by('Ready on day one', 'Somebody gives the WeWork pass and marks it')] },
  leave: { name: 'Leaving', page: 'hr', steps: [a('Somebody leaves'), a('Checklist: laptop, access, final pay'), a('The letters are drafted'), you('You approve it and the final pay'), by('Signed, and access is removed', SIGN)] },
  letters: { name: 'Letters and probation', page: 'hr', steps: [a('Somebody asks, or probation ends'), a('The request is in the app'), a('The letter is drafted'), you('You approve salary letters only'), by('Signed and filed', SIGN)] },
  hours: { name: 'Weekly hours', page: 'hours', steps: [a('Friday, the hours are due'), key('A reminder for who is missing', MAIL), a('Contractor hours are checked with their bills'), no('The manager approves'), a('Hours reach invoices and pay')] },
  monday: { name: 'Monday summary', page: 'messages', steps: [a('Monday morning'), a('The app reads all tasks and dates'), a('Due, late and stuck, for each person'), you('You read the red flags'), key('Everybody gets their own list', MAIL)] },
  role: { name: 'New roles and rules', page: 'roles', steps: [a('A new person is needed'), a('The request is in the app'), a('The job text and plan are drafted'), you('You approve the role and budget'), by('Posted, candidates go to HR', 'HR posts it by hand')] },
  contract: { name: 'Contracts', page: 'contracts', steps: [a('A new client or vendor'), a('Template for MSA, NDA or SOW'), a('Filled in, end dates are found'), you('You approve before signing'), by('Signed, reminder 60 days before the end', SIGN)] },
  code: { name: 'New code', page: 'dev', steps: [key('New code is ready', DEVOPS), key('Build and tests run', DEVOPS), ['AI reviews the code', 'x', 'Not built yet'], no('The lead approves'), key('In the product, notes updated', DEVOPS)] },
  release: { name: 'New version', page: 'dev', steps: [a('A new version is ready'), by('Tested on the test copy', 'The team writes the result'), a('Changes and risks are listed'), you('You approve it'), key('Live, and the client is told', MAIL)] },
  problem: { name: 'Big problems', page: 'dev', steps: [a('Something breaks'), a('A ticket is made in the app'), a('Likely cause, and who looks after it'), you('You see big problems only'), a('Fixed, and a short note is written')] },
  sprint: { name: 'End of a sprint', page: 'dev', steps: [a('The sprint ends'), key('Work and hours are collected', DEVOPS), a('The summary is written'), no(), key('Client is told, hours go to the invoice', MAIL)] },
  access: { name: 'Accounts and access', page: 'access', steps: [a('Somebody joins or leaves'), sim('Account and laptop are set up', 'Microsoft 365, Intune and Azure DevOps are not connected. Removing is done by hand', 'A person does it from the list'), key('The app checks nothing is left', MS), no(), a('Access fits the job')] },
  renewal: { name: 'Renewals', page: 'renewals', steps: [a('30 days before it renews'), a('The app puts it on the list'), key('Use, cost and a cheaper plan', 'The price search needs a paid Gemini key'), you('You approve every renewal'), a('Renewed, smaller plan or cancelled')] },
  tool: { name: 'New tool', page: 'renewals', steps: [a('Somebody needs a tool'), a('They ask in the app'), a('Compared with what you already pay for'), you('You approve every new tool'), a('Bought, and on the list')] },
  security: { name: 'Security and cloud cost', page: 'guard', steps: [a('Every day'), key('Warnings from Microsoft and the cloud', MS), a('Risks and costs on one list'), you('You read the red flags only'), a('One person fixes it')] },
  lead: { name: 'New contact', page: 'sales', steps: [a('A new contact'), by('In the list with details', 'Typed in by hand, no CRM is connected'), a('The first message is drafted'), no(), by('A meeting is booked', 'Sales books it by hand')] },
  offer: { name: 'Proposal', page: 'sales', steps: [a('A meeting with the client'), by('The notes are saved', 'Added by hand, Granola is not connected'), a('Proposal with a fixed price'), you('You approve price and proposal'), key('Sent to the client', MAIL)] },
  deal: { name: 'Deal', page: 'sales', steps: [a('The client says yes'), a('Template for SOW or LOI'), a('Filled in from the proposal'), you('You approve before signing'), by('Signed, the project starts', SIGN)] },
  follow: { name: 'Follow-up', page: 'sales', steps: [a('No answer for 5 days'), a('The next step is planned'), a('The message is drafted'), no(), a('Nobody is forgotten')] },
  // Two more that wait for an owner. On the whiteboard they are part of bills and of new roles.
  tax: { name: 'Tax payments', page: 'close', steps: [a('A tax date comes up'), a('Accounting writes the amount'), a('The app checks it'), you('You approve the payment'), by('Paid to the government', 'Accounting pays by hand')] },
  rule: { name: 'Company rules', page: 'roles', steps: [a('A rule is needed'), a('HR writes it'), a('The app shows what changes'), you('You approve it'), a('Everybody can read it')] },
};
export const AREAS = [['Accounting', ['payroll', 'invoices', 'bills', 'close']], ['HR', ['hire', 'join', 'leave', 'letters']], ['Company', ['hours', 'monday', 'role', 'contract']], ['Development', ['code', 'release', 'problem', 'sprint']], ['IT and tools', ['access', 'renewal', 'tool', 'security']], ['Sales', ['lead', 'offer', 'deal', 'follow']]];
export const MISSING = [
  ['Zoho', 'Zoho People, Payroll and Books are not connected. HR and accounting type things in, or add files.'],
  ['Approve on the phone', 'The whiteboard asks for one tap in Teams. Under Messages you can try a sample of that card. It is not sent by Teams.'],
  ['Email and Teams', 'Built, but your account is not filled in. Until then no message leaves the app.'],
  ['Bank', 'The bank file is added by hand. The app never pays by itself.'],
  ['PandaDoc', 'Letters and contracts are drafted here, but signed outside.'],
  ['Real AI', 'The checks and drafts use fixed rules and templates, not AI. There is no AI review of code.'],
  ['Microsoft 365 and Azure', 'Built to read only, never tried with your real accounts.'],
  ['Sales apps', 'No CRM is chosen, and meeting notes from Granola are added by hand.'],
];

// One decision: what is done, that you are next, and what happens after it.
export const journey = (id) => h('ol.journey', { 'aria-label': 'Where this stands' }, FLOWS[id].steps.map(([t], i) => h('li', { class: i < 3 ? 'been' : i === 3 ? 'now' : 'then', css: { '--i': i } }, h('i', { 'aria-hidden': 'true' }, i < 3 ? icon('good', 15) : i === 3 ? 'You' : icon('right', 15)), h('span', {}, t))));
// Every step of the 24 workflows in one of three groups. A decision of an owner is done by a person, so it counts as done by hand.
const GROUP = { a: 0, you: 1, h: 1, k: 2, x: 2, sim: 2 };
export const tallySteps = () => {
  const all = AREAS.flatMap(([, l]) => l.flatMap((id) => FLOWS[id].steps)).filter((x) => x[0] !== 'No approval needed').map((x) => (x[1] === 'n' ? 'h' : kind(x))), n = (g) => all.filter((k) => GROUP[k] === g).length, of = (...k) => all.filter((x) => k.includes(x)).length;
  return [{ key: 'g-a', name: 'Automatic', n: n(0), text: 'The app does it by itself.' }, { key: 'g-h', name: 'Done by hand', n: n(1), text: `${of('you')} are decisions of the owners and should stay with you. A person does the other ${of('h')}.` }, { key: 'g-k', name: 'Not connected', n: n(2), text: practice ? `${of('sim')} are simulated in this copy, and ${of('x')} is not built yet.` : `${of('k')} are built and need an account, and ${of('x')} is not built yet.` }];
};
// One workflow as on the whiteboard. count(i) gives how many things stand at a step.
export const board = (id, { count = () => 0, notes = false } = {}) => h('ol.board', { 'aria-label': FLOWS[id].name }, FLOWS[id].steps.map((x, i) => { const [t] = x, k = kind(x), w = why(x), n = count(i); return h('li', { class: `s-${k}`, css: { '--i': i }, title: notes ? null : w }, h('span', {}, t), n ? h('b', {}, String(n)) : null, k === 'sim' ? h('em', {}, 'Simulated') : k === 'x' ? h('em', {}, 'Not built') : null, notes && w ? h('small', {}, w) : null); }));
