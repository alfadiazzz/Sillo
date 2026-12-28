<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('waitlist_entries', function (Blueprint $table) {
            $table->id();
            $table->string('email')->unique();
            $table->timestamp('consented_at')->index();
        });

        // Kunci kedua di Supabase: tanpa aturan izin, hanya pemilik tabel yang bisa membaca isinya.
        if (DB::connection()->getDriverName() === 'pgsql') {
            DB::statement('alter table waitlist_entries enable row level security');
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('waitlist_entries');
    }
};
