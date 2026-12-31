// The bad days, in the order in which they are tried. What each one teaches is used by the ones that follow.
export const DAYS = [
  { key: 'busy', name: 'Too many requests, once', what: 'The AI says "try again in a second", one time.' },
  { key: 'overloaded', name: 'It is down', what: 'Every request gets an error.' },
  { key: 'money', name: 'There is no money left', what: 'The account ran out of credit.', not: ['ollama'] },
  { key: 'key', name: 'The key does not work', what: 'The API key is wrong or expired.', not: ['ollama'] },
  { key: 'page', name: 'An error page', what: 'A proxy answers with HTML where JSON was expected.' },
  { key: 'gone', name: 'It hangs up', what: 'The connection closes before the first word.' },
  { key: 'silent', name: 'It never answers', what: 'The connection is open and nothing comes.' },
  { key: 'stalls', name: 'It stops in the middle', what: 'Half of the answer comes, and then silence.' },
  { key: 'cut', name: 'The answer ends too soon', what: 'Half of the answer comes and the connection ends as if that were all.' },
  { key: 'snaps', name: 'The line breaks', what: 'The connection breaks in the middle of the answer.' },
  { key: 'inside', name: 'An error in the middle', what: 'The answer begins with status 200, and in the middle comes an error.' },
  { key: 'limit', name: 'It runs out of room', what: 'The answer hits max_tokens and gets cut off halfway.' },
  { key: 'refuses', name: 'It says no', what: 'The safety filter leaves the answer empty.' },
  { key: 'empty', name: 'It says nothing', what: 'A perfect answer, without a single word.' },
  { key: 'long', name: 'The text is too long', what: 'The conversation does not fit in the model.' },
  { key: 'leaves', name: 'The person leaves', what: 'Somebody closes the page in the middle of the answer.', page: true },
];
export const dayOf = (key) => DAYS.find((day) => day.key === key) ?? null;
