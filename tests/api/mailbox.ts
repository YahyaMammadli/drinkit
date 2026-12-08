export const mailbox: { to: string; name: string; code: string; purpose: string; locale: string }[] = [];
export const lastCode = (to: string) => [...mailbox].reverse().find((m) => m.to === to)?.code;
