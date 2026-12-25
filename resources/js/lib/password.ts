/** Petunjuk yang selalu sama dengan aturan kata sandi di server. */
export function passwordHint(rules: string): string {
    const length = /minlength:\s*(\d+)/.exec(rules)?.[1] ?? '8';

    return `Minimal ${length} karakter${rules.includes('required: special') ? ', dengan huruf besar, huruf kecil, angka, dan simbol' : ''}`;
}
