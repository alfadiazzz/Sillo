<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('perfumes', function (Blueprint $table) {
            $table->string('scene_color', 7)->nullable()->after('notes_source_url');
            $table->json('scene_ingredients')->nullable()->after('scene_color');
        });
    }

    public function down(): void
    {
        Schema::table('perfumes', function (Blueprint $table) {
            $table->dropColumn(['scene_color', 'scene_ingredients']);
        });
    }
};
