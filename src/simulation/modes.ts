/** What differs between game modes. Change the rules of a mode here and nowhere else. */
export interface ModeRules {
  readonly name: string;
  /** Pennies in the bank on the first day. */
  readonly startingMoney: number;
  /** Research unlocks things to build. Without it, everything is unlocked. */
  readonly hasResearch: boolean;
  /** True where a scenario says what can be built. */
  readonly isLimited: boolean;
  /** Months in a row below zero before the park fails, or undefined if it never does. */
  readonly monthsInDebt: number | undefined;
  readonly loan: {
    /** The most that can be owed, in pennies. */
    readonly limit: number;
    /** The share of the amount owed that is charged each month. */
    readonly monthlyRate: number;
    /** Loans are taken and repaid in amounts of this many pennies. */
    readonly step: number;
  };
}

export const MODES = {
  sandbox: {
    name: 'Sandbox',
    startingMoney: 5_000_000,
    hasResearch: false,
    isLimited: false,
    monthsInDebt: undefined,
    loan: { limit: 5_000_000, monthlyRate: 0.005, step: 100_000 },
  },
  career: {
    name: 'Career',
    startingMoney: 1_200_000,
    hasResearch: true,
    isLimited: false,
    monthsInDebt: 3,
    loan: { limit: 2_000_000, monthlyRate: 0.01, step: 100_000 },
  },
  /** The budget, the time and the things to build come from each scenario. */
  challenge: {
    name: 'Challenge',
    startingMoney: 0,
    hasResearch: false,
    isLimited: true,
    monthsInDebt: 3,
    loan: { limit: 2_000_000, monthlyRate: 0.01, step: 100_000 },
  },
} as const satisfies Record<string, ModeRules>;

export type Mode = keyof typeof MODES;
export const rulesOf = ({ mode }: { readonly mode: Mode }): ModeRules => MODES[mode];
