<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Income extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'source',
        'amount',
        'frequency',
        'description',
        'notes',
        'payment_method',
        'received_at',
    ];

    protected $casts = [
        'amount' => 'decimal:2',
        'received_at' => 'date',
        'reviewed_until' => 'date',
        'stopped_from' => 'date',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function debtPayments(): HasMany
    {
        return $this->hasMany(Expense::class);
    }

    public function leftAfterDebts(): float
    {
        return max(0, round((float) $this->amount - (float) $this->debtPayments->sum(fn (Expense $e) => (float) $e->amount), 2));
    }

    public function monthlyAmount(): float
    {
        return match ($this->frequency) {
            'semanal' => (float) $this->amount * 4,
            'quinzenal' => (float) $this->amount * 2,
            'mensal' => (float) $this->amount,
            'bimestral' => (float) $this->amount / 2,
            'trimestral' => (float) $this->amount / 3,
            'semestral' => (float) $this->amount / 6,
            'anual' => (float) $this->amount / 12,
            'unico' => (float) $this->amount,
        };
    }
}
