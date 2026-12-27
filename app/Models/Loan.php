<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/** Money the user lent to someone. What came back is always the sum of its repayments. */
class Loan extends Model
{
    protected $fillable = ['name', 'amount', 'lent_at', 'due_at'];

    protected $casts = [
        'amount' => 'decimal:2',
        'lent_at' => 'date',
        'due_at' => 'date',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function repayments(): HasMany
    {
        return $this->hasMany(LoanRepayment::class);
    }

    public function repaidAmount(): float
    {
        return round((float) $this->repayments->sum(fn (LoanRepayment $r) => (float) $r->amount), 2);
    }

    public function remainingAmount(): float
    {
        return max(0, round((float) $this->amount - $this->repaidAmount(), 2));
    }
}
