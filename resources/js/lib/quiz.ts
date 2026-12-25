export type QuizAnswers = {
    untuk?: string;
    suasana?: string;
    suka?: string[];
    hindari?: string[];
    budget?: string | number;
};

/** Jawaban di alamat, supaya hasilnya bisa dibagikan dan jawabannya bisa diubah. */
export const quizQuery = (answers: QuizAnswers) => ({
    untuk: answers.untuk,
    suasana: answers.suasana,
    suka: answers.suka,
    hindari: answers.hindari?.length ? answers.hindari : undefined,
    budget: answers.budget || undefined,
});
