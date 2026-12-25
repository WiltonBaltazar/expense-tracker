<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/** Money owed. What was paid is always the sum of its payments, never a stored balance. */
class Debt extends Model
{
    protected $fillable = [
        'name',
        'total_amount',
        'monthly_payment',
    ];

    protected $casts = [
        'total_amount' => 'decimal:2',
        'monthly_payment' => 'decimal:2',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Expense::class);
    }

    public function paidAmount(): float
    {
        return round((float) $this->payments->sum(fn (Expense $e) => (float) $e->amount), 2);
    }

    public function remainingAmount(): float
    {
        return max(0, round((float) $this->total_amount - $this->paidAmount(), 2));
    }

    /** This month's payment is done, so the next one falls in the following month. */
    public function isPaidThisMonth(): bool
    {
        $paid = $this->payments->filter(fn (Expense $e) => $e->spent_at->isSameMonth(Carbon::now()))->sum(fn (Expense $e) => (float) $e->amount);

        return $paid > 0 && $paid >= (float) $this->monthly_payment;
    }

    /** What the monthly payment asks for, counting months from the current one (0). */
    public function plannedPayment(int $monthsAhead): float
    {
        $monthly = (float) $this->monthly_payment;
        $turn = $monthsAhead - ($this->isPaidThisMonth() ? 1 : 0);

        if ($monthly <= 0 || $turn < 0) {
            return 0;
        }

        return round(max(0, min($monthly, $this->remainingAmount() - $monthly * $turn)), 2);
    }
}
