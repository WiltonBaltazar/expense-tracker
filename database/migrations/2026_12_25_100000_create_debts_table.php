<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('debts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->decimal('total_amount', 12, 2);
            $table->decimal('monthly_payment', 12, 2)->nullable();
            $table->timestamps();
        });

        // A payment is an expense, so every total that counts expenses already subtracts it.
        // The money stays spent when the debt or the income is removed.
        Schema::table('expenses', function (Blueprint $table) {
            $table->foreignId('debt_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('income_id')->nullable()->constrained()->nullOnDelete();
        });

        // Features missing from a plan count as enabled; write that down so plans list it
        DB::table('subscription_plans')->get(['id', 'features'])->each(function ($plan) {
            $features = json_decode($plan->features ?? '', true);

            if (is_array($features) && $features !== [] && ! array_is_list($features)) {
                DB::table('subscription_plans')->where('id', $plan->id)
                    ->update(['features' => json_encode($features + ['debts' => true])]);
            }
        });
    }

    public function down(): void
    {
        Schema::table('expenses', function (Blueprint $table) {
            $table->dropConstrainedForeignId('income_id');
            $table->dropConstrainedForeignId('debt_id');
        });

        Schema::dropIfExists('debts');
    }
};
