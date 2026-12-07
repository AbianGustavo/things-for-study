export interface Question {
    id: number
    text: string
    options: string[]
    correctIndex: number
}

export const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export const letterFor = (index: number): string => OPTION_LETTERS[index] ?? '?';
