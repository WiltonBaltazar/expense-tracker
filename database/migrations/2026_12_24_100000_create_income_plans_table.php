<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('income_plans', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            // The plan keeps its own amount, so it survives the income being removed
            $table->foreignId('income_id')->nullable()->constrained()->nullOnDelete();
            $table->string('name');
            $table->decimal('amount', 12, 2);
            $table->unsignedTinyInteger('months');
            $table->date('start_month');
            // What is left of 100 goes to needs
            $table->unsignedTinyInteger('wants_pct');
            $table->unsignedTinyInteger('savings_pct');
            $table->decimal('other_income', 12, 2)->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('income_plans');
    }
};
