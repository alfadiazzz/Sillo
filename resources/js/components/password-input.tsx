import type { ComponentProps, Ref } from 'react';
import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export default function PasswordInput({
    className,
    ref,
    ...props
}: Omit<ComponentProps<'input'>, 'type'> & { ref?: Ref<HTMLInputElement> }) {
    const [shown, setShown] = useState(false);

    return (
        <div className="relative">
            <Input
                type={shown ? 'text' : 'password'}
                className={cn('h-12 pr-28', className)}
                ref={ref}
                {...props}
            />
            <button
                type="button"
                onClick={() => setShown(!shown)}
                aria-label={
                    shown ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'
                }
                className="absolute inset-y-0 right-0 cursor-pointer rounded-r-md px-3.5 text-[0.9375rem] text-muted-foreground hover:text-foreground"
            >
                {shown ? 'Sembunyikan' : 'Lihat'}
            </button>
        </div>
    );
}
