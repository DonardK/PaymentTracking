export const PAYMENT_METHODS = [
  "PCB",
  "NLB",
  "BKT",
  "KESH",
  "KOMPENZIM",
] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  PCB: "PCB",
  NLB: "NLB",
  BKT: "BKT",
  KESH: "Cash (KESH)",
  KOMPENZIM: "Kompensim",
};
