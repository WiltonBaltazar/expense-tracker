<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Last day of the last month a recurring expense is charged; earlier months keep it
        Schema::table('expenses', fn (Blueprint $table) => $table->date('ends_on')->nullable());

        Schema::table('incomes', function (Blueprint $table) {
            // Months up to here were reviewed by the user, so they are not asked about again
            $table->date('reviewed_until')->nullable();
            // First month this regular income stopped coming
            $table->date('stopped_from')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('incomes', fn (Blueprint $table) => $table->dropColumn(['reviewed_until', 'stopped_from']));
        Schema::table('expenses', fn (Blueprint $table) => $table->dropColumn('ends_on'));
    }
};
