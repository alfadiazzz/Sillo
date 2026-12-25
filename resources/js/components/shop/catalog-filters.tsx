import { useId } from 'react';
import type { ReactNode } from 'react';
import { Checkbox } from '@/components/ui/checkbox';

export type Filters = {
    q: string;
    /** ml */
    ukuran: number | null;
    maks: number | null;
    aroma: string[];
    suasana: string[];
    untuk: string[];
    ada: boolean;
    urut: 'terbaru' | 'termurah';
};

export type Option = { value: string; label: string };
export type OptionGroup = 'aroma' | 'suasana' | 'untuk';
export type Options = Record<OptionGroup, Option[]>;

export const GROUPS: [OptionGroup, string][] = [
    ['aroma', 'Aroma'],
    ['suasana', 'Suasana'],
    ['untuk', 'Untuk'],
];

const SIZES = [2, 5, 10];
const number = new Intl.NumberFormat('id-ID');

function CheckRow({
    checked,
    onChange,
    children,
}: {
    checked: boolean;
    onChange: (checked: boolean) => void;
    children: ReactNode;
}) {
    const id = useId();

    return (
        <div className="flex items-center">
            <Checkbox
                id={id}
                checked={checked}
                onCheckedChange={(value) => onChange(value === true)}
                className="size-5"
            />
            <label
                htmlFor={id}
                className="flex min-h-11 flex-1 cursor-pointer items-center pl-3 lg:min-h-8.5"
            >
                {children}
            </label>
        </div>
    );
}

export default function CatalogFilters({
    filters,
    options,
    priceId,
    onChange,
}: {
    filters: Filters;
    options: Options;
    priceId: string;
    /** `typing` berarti pembeli mungkin masih mengetik, jadi permintaannya ditunda sebentar. */
    onChange: (patch: Partial<Filters>, typing?: boolean) => void;
}) {
    return (
        <div>
            <fieldset>
                <legend className="font-medium">Ukuran</legend>
                <div className="mt-3 flex gap-2">
                    {SIZES.map((size) => {
                        const selected = filters.ukuran === size;

                        return (
                            <button
                                key={size}
                                type="button"
                                aria-pressed={selected}
                                onClick={() =>
                                    onChange({ ukuran: selected ? null : size })
                                }
                                className={`min-h-11 flex-1 cursor-pointer rounded-md border transition-colors ${
                                    selected
                                        ? 'border-primary bg-primary font-medium text-primary-foreground'
                                        : 'border-input hover:border-foreground'
                                }`}
                            >
                                {size} ml
                            </button>
                        );
                    })}
                </div>
            </fieldset>

            <label htmlFor={priceId} className="mt-7 block font-medium">
                Harga paling tinggi
            </label>
            <div className="mt-3 flex min-h-11 items-center rounded-md border border-input px-3.5 focus-within:border-foreground focus-within:ring-1 focus-within:ring-foreground">
                <span className="text-muted-foreground">Rp</span>
                <input
                    id={priceId}
                    inputMode="numeric"
                    autoComplete="off"
                    value={
                        filters.maks === null ? '' : number.format(filters.maks)
                    }
                    onChange={(event) => {
                        const digits = event.target.value
                            .replace(/\D/g, '')
                            .slice(0, 9);

                        onChange({ maks: Number(digits) || null }, true);
                    }}
                    className="min-h-11 w-full min-w-0 bg-transparent pl-0.5 outline-none"
                />
            </div>

            {GROUPS.map(
                ([group, title]) =>
                    options[group].length > 0 && (
                        <fieldset key={group} className="mt-7">
                            <legend className="mb-1.5 font-medium">
                                {title}
                            </legend>
                            <div className="grid grid-cols-2 gap-x-4 lg:grid-cols-1">
                                {options[group].map(({ value, label }) => (
                                    <CheckRow
                                        key={value}
                                        checked={filters[group].includes(value)}
                                        onChange={(checked) =>
                                            onChange({
                                                [group]: checked
                                                    ? [...filters[group], value]
                                                    : filters[group].filter(
                                                          (item) =>
                                                              item !== value,
                                                      ),
                                            })
                                        }
                                    >
                                        {label}
                                    </CheckRow>
                                ))}
                            </div>
                        </fieldset>
                    ),
            )}

            <div className="mt-6 border-t border-border pt-3">
                <CheckRow
                    checked={filters.ada}
                    onChange={(ada) => onChange({ ada })}
                >
                    Sembunyikan yang habis
                </CheckRow>
            </div>
        </div>
    );
}
