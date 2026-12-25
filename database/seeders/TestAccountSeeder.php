<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Database\Seeder;
use RuntimeException;

/**
 * Akun untuk mencoba toko dan admin di komputer sendiri. Kata sandinya tertulis di README yang
 * terbuka untuk umum, jadi seeder ini menolak jalan di luar komputer lokal.
 */
class TestAccountSeeder extends Seeder
{
    public const PASSWORD = 'sillo-lokal-2026';

    /** Kunci aplikasi autentikator untuk admin tes. */
    public const TWO_FACTOR_SECRET = 'SILLOKOMPUTERLOK';

    public const RECOVERY_CODES = [
        'lokal-satu', 'lokal-dua', 'lokal-tiga', 'lokal-empat', 'lokal-lima', 'lokal-enam', 'lokal-tujuh', 'lokal-delapan',
    ];

    public function run(): void
    {
        if (! app()->environment('local', 'testing')) {
            throw new RuntimeException('Akun tes hanya boleh dibuat di komputer lokal.');
        }

        $this->account('pembeli@sillo.test', 'Pembeli Tes', UserRole::Customer);

        $this->account('admin@sillo.test', 'Admin Tes', UserRole::Admin)->forceFill([
            'two_factor_secret' => encrypt(self::TWO_FACTOR_SECRET),
            'two_factor_recovery_codes' => encrypt(json_encode(self::RECOVERY_CODES)),
            'two_factor_confirmed_at' => now(),
        ])->save();
    }

    private function account(string $email, string $name, UserRole $role): User
    {
        $user = User::query()->firstOrNew(['email' => $email]);
        $user->forceFill([
            'name' => $name,
            'password' => self::PASSWORD,
            'role' => $role,
            'email_verified_at' => now(),
        ])->save();

        return $user;
    }
}
