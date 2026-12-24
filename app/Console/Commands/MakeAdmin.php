<?php

namespace App\Console\Commands;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

#[Signature('sillo:make-admin {email : Email akun admin}')]
#[Description('Membuat akun admin, atau menjadikan akun yang sudah ada sebagai admin')]
class MakeAdmin extends Command
{
    public function handle(): int
    {
        $email = Str::lower((string) $this->argument('email'));
        $user = User::query()->where('email', $email)->first();

        return $user ? $this->promote($user) : $this->create($email);
    }

    private function promote(User $user): int
    {
        // Tanpa pemeriksaan ini, orang lain bisa mendaftar dulu memakai email pemilik lalu ikut menjadi admin.
        if (! $user->hasVerifiedEmail()) {
            $this->error('Akun ini belum memverifikasi emailnya, jadi tidak bisa dijadikan admin.');

            return self::FAILURE;
        }

        if (! $this->confirm("Jadikan akun {$user->email} yang sudah ada sebagai admin?")) {
            return self::FAILURE;
        }

        $user->forceFill(['role' => UserRole::Admin])->save();

        return $this->done();
    }

    private function create(string $email): int
    {
        $data = [
            'email' => $email,
            'name' => $this->ask('Nama'),
            'password' => $this->secret('Kata sandi (minimal 12 karakter)'),
        ];

        $validator = Validator::make($data, [
            'email' => ['required', 'email', 'max:255'],
            'name' => ['required', 'string', 'max:255'],
            'password' => ['required', 'string', 'min:12'],
        ]);

        if ($validator->fails()) {
            foreach ($validator->errors()->all() as $message) {
                $this->error($message);
            }

            return self::FAILURE;
        }

        (new User)->forceFill([...$data, 'role' => UserRole::Admin, 'email_verified_at' => now()])->save();

        return $this->done();
    }

    private function done(): int
    {
        $this->info('Admin siap. Masuk ke /admin, lalu aktifkan verifikasi dua langkah saat diminta.');

        return self::SUCCESS;
    }
}
