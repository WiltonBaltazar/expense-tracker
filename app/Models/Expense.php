<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Expense extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'description',
        'notes',
        'payment_method',
        'amount',
        'category',
        'bucket',
        'spent_at',
        'is_recurring',
        'frequency',
        'ends_on',
    ];

    protected $casts = [
        'amount' => 'decimal:2',
        'spent_at' => 'date',
        'ends_on' => 'date',
        'is_recurring' => 'boolean',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** Set when this expense is a debt payment. */
    public function debt(): BelongsTo
    {
        return $this->belongsTo(Debt::class);
    }

    /** The income a debt payment was taken from, when the user said which. */
    public function income(): BelongsTo
    {
        return $this->belongsTo(Income::class);
    }

    public function monthlyAmount(): float
    {
        if (!$this->is_recurring) {
            return (float) $this->amount;
        }

        return match ($this->frequency) {
            'semanal' => (float) $this->amount * 4,
            'quinzenal' => (float) $this->amount * 2,
            'mensal' => (float) $this->amount,
            'bimestral' => (float) $this->amount / 2,
            'trimestral' => (float) $this->amount / 3,
            'semestral' => (float) $this->amount / 6,
            'anual' => (float) $this->amount / 12,
            default => (float) $this->amount,
        };
    }

    /**
     * What this expense costs in a month it applies to. Weekly and fortnightly
     * charges repeat within the month; longer cycles are charged in full.
     */
    public function amountInMonth(): float
    {
        return $this->is_recurring && in_array($this->frequency, ['semanal', 'quinzenal'], true)
            ? $this->monthlyAmount()
            : (float) $this->amount;
    }

    public function appliesInMonth(\Carbon\Carbon $month): bool
    {
        $startDate = $this->spent_at;
        $firstMonth = $startDate->copy()->startOfMonth();
        $monthStart = $month->copy()->startOfMonth();
        $monthEnd = $month->copy()->endOfMonth();

        if (!$this->is_recurring) {
            return $startDate->between($monthStart, $monthEnd);
        }

        if ($startDate->isAfter($monthEnd) || ($this->ends_on && $this->ends_on->lt($monthStart))) {
            return false;
        }

        return match ($this->frequency) {
            'semanal', 'quinzenal', 'mensal' => true,
            'bimestral' => (int) round($firstMonth->diffInMonths($monthStart)) % 2 === 0,
            'trimestral' => (int) round($firstMonth->diffInMonths($monthStart)) % 3 === 0,
            'semestral' => (int) round($firstMonth->diffInMonths($monthStart)) % 6 === 0,
            'anual' => $startDate->month === $monthStart->month,
            default => true,
        };
    }
}
