<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bottles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('perfume_id')->constrained()->restrictOnDelete();
            $table->integer('initial_volume')->comment('persepuluh ml');
            $table->integer('remaining')->comment('persepuluh ml');
            $table->integer('reserved')->default(0)->comment('persepuluh ml');
            $table->unsignedInteger('purchase_price')->comment('rupiah');
            $table->string('batch_code', 60)->nullable();
            $table->string('status', 20)->default('aktif');
            $table->timestamps();
        });

        // SQLite, yang dipakai versi pamer, tidak bisa menambah aturan ini ke tabel yang sudah ada.
        if (DB::getDriverName() !== 'sqlite') {
            DB::statement('ALTER TABLE bottles ADD CONSTRAINT bottles_volume_check CHECK (initial_volume > 0 AND remaining >= 0 AND reserved >= 0 AND reserved <= remaining)');
        }

        // Satu tabel untuk foto parfum dan foto botol. Foto botol, misalnya kode batch, punya bottle_id.
        Schema::create('perfume_images', function (Blueprint $table) {
            $table->id();
            $table->foreignId('perfume_id')->constrained()->cascadeOnDelete();
            $table->foreignId('bottle_id')->nullable()->constrained()->cascadeOnDelete();
            $table->uuid('key')->unique();
            $table->string('original_path');
            $table->json('widths')->nullable();
            $table->unsignedInteger('width')->nullable();
            $table->unsignedInteger('height')->nullable();
            $table->string('alt');
            $table->string('status', 20)->default('menunggu');
            $table->timestamps();
        });

        // Kolom pembeli, alamat, dan uang ditambahkan di tahap transaksi.
        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->string('number', 32)->unique();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('status', 20)->default('menunggu_bayar')->index();
            $table->timestamps();
        });

        Schema::create('order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->foreignId('perfume_id')->constrained()->restrictOnDelete();
            $table->string('perfume_name');
            $table->unsignedSmallInteger('size')->comment('persepuluh ml');
            $table->unsignedSmallInteger('quantity');
            $table->unsignedInteger('unit_price')->comment('rupiah');
            $table->unsignedInteger('unit_cost')->nullable()->comment('rupiah');
            $table->timestamps();
        });

        // Satu baris sama dengan satu decant.
        Schema::create('bottle_allocations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_item_id')->constrained()->restrictOnDelete();
            $table->foreignId('bottle_id')->constrained()->restrictOnDelete();
            $table->unsignedSmallInteger('size')->comment('persepuluh ml');
            $table->unsignedSmallInteger('shrinkage')->comment('persepuluh ml');
            $table->string('status', 20)->default('dipesan');
            $table->timestamp('poured_at')->nullable();
            $table->timestamps();
        });

        Schema::create('stock_movements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('bottle_id')->constrained()->restrictOnDelete();
            $table->string('type', 20);
            $table->integer('remaining_delta');
            $table->integer('reserved_delta');
            $table->integer('remaining_after');
            $table->integer('reserved_after');
            $table->string('reason')->nullable();
            $table->foreignId('order_item_id')->nullable()->constrained()->restrictOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamp('created_at');
        });

        Schema::create('settings', function (Blueprint $table) {
            $table->string('key', 60)->primary();
            $table->json('value');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        foreach (['settings', 'stock_movements', 'bottle_allocations', 'order_items', 'orders', 'perfume_images', 'bottles'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
