<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** One income spread over several months. A simulation: it never changes recorded totals. */
class IncomePlan extends Model
{
    public const MAX_MONTHS = 24;

    protected $fillable = [
        'income_id',
        'name',
        'amount',
        'months',
        'start_month',
        'wants_pct',
        'savings_pct',
        'other_income',
    ];

    protected $casts = [
        'amount' => 'decimal:2',
        'other_income' => 'decimal:2',
        'months' => 'integer',
        'wants_pct' => 'integer',
        'savings_pct' => 'integer',
        'start_month' => 'date',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
