<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('addresses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('label', 40);
            $table->string('name', 100);
            $table->string('phone', 20);
            $table->text('address');
            $table->unsignedBigInteger('destination_id');
            $table->string('destination_label');
            $table->string('province');
            $table->boolean('is_main')->default(false);
            $table->timestamps();
        });

        Schema::create('wishlists', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('perfume_id')->constrained()->cascadeOnDelete();
            $table->timestamps();
            $table->unique(['user_id', 'perfume_id']);
        });

        Schema::create('reviews', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->foreignId('perfume_id')->constrained()->cascadeOnDelete();
            $table->string('name', 100)->comment('nama depan yang tampil di toko');
            $table->unsignedTinyInteger('rating');
            $table->text('body');
            $table->string('status', 20)->default('menunggu')->index();
            $table->string('reject_reason', 20)->nullable();
            $table->timestamps();
            $table->unique(['order_id', 'perfume_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reviews');
        Schema::dropIfExists('wishlists');
        Schema::dropIfExists('addresses');
    }
};
