<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('perfumes', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->string('brand');
            $table->string('tagline')->nullable();
            $table->string('gender', 20)->default('unisex');
            $table->string('concentration')->nullable();
            $table->unsignedSmallInteger('release_year')->nullable();
            $table->string('top_notes')->nullable();
            $table->string('middle_notes')->nullable();
            $table->string('base_notes')->nullable();
            $table->text('impression')->nullable();
            $table->string('best_for')->nullable();
            $table->string('longevity')->nullable();
            $table->string('official_video_url')->nullable();
            $table->string('notes_source_url')->nullable();
            $table->boolean('is_visible')->default(false)->index();
            $table->timestamps();
        });

        Schema::create('perfume_prices', function (Blueprint $table) {
            $table->id();
            $table->foreignId('perfume_id')->constrained()->cascadeOnDelete();
            $table->unsignedSmallInteger('size')->comment('persepuluh ml');
            $table->unsignedInteger('price')->comment('rupiah');
            $table->timestamps();
            $table->unique(['perfume_id', 'size']);
        });

        Schema::create('tags', function (Blueprint $table) {
            $table->id();
            $table->string('type', 20);
            $table->string('name', 60);
            $table->timestamps();
            $table->unique(['type', 'name']);
        });

        Schema::create('perfume_tag', function (Blueprint $table) {
            $table->foreignId('perfume_id')->constrained()->cascadeOnDelete();
            $table->foreignId('tag_id')->constrained()->cascadeOnDelete();
            $table->primary(['perfume_id', 'tag_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('perfume_tag');
        Schema::dropIfExists('tags');
        Schema::dropIfExists('perfume_prices');
        Schema::dropIfExists('perfumes');
    }
};
