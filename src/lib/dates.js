const format = (options) => {
  const f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', ...options });
  return (value) => (value ? f.format(new Date(value)) : 'Never');
};
/** Moments shown in the club's timezone. */
export const onDay = format({ day: 'numeric', month: 'short', year: 'numeric' });
export const atTime = format({ day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });
