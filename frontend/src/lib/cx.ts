/** Junta classes CSS ignorando valores falsos: cx('a', cond && 'b'). */
export const cx = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(' ')
