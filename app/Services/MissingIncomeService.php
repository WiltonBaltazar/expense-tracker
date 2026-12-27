<?php

namespace App\Services;

use App\Models\Income;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Bills repeat by themselves but income is registered by hand, so a forgotten salary
 * makes the wallet look empty. This finds those months; only the user can confirm them.
 */
class MissingIncomeService
{
    /** Months between payments. Weekly and fortnightly pay is too irregular to guess. */
    private const STEPS = ['mensal' => 1, 'bimestral' => 2, 'trimestral' => 3, 'semestral' => 6, 'anual' => 12];

    /** @return list<array{source: string, frequency: string, entries: list<array{income_id: int, month: string, name: ?string, amount: float}>}> */
    public function forUser(User $user): array
    {
        return $this->latestBySource($user)
            ->map(fn (Collection $latest) => [
                'source' => $latest->first()->source,
                'frequency' => $latest->first()->frequency,
                'entries' => $latest->flatMap(fn (Income $i) => array_map(fn (Carbon $date) => [
                    'income_id' => $i->id,
                    'month' => $date->format('Y-m'),
                    'name' => $i->description,
                    'amount' => (float) $i->amount,
                ], $this->missingDates($i)))->sortBy('month')->values()->all(),
            ])
            ->filter(fn (array $group) => $group['entries'] !== [])
            ->values()->all();
    }

    /**
     * Registers the months the user received. The others are taken as not received.
     *
     * @param  list<array{income_id: int, month: string, amount: float|string}>  $entries
     */
    public function register(User $user, string $source, string $frequency, array $entries): void
    {
        DB::transaction(function () use ($user, $source, $frequency, $entries) {
            $latest = $this->lockedGroup($user, $source, $frequency);
            $reviewed = $latest->flatMap(fn (Income $i) => $this->missingDates($i))->max()->copy()->endOfMonth();

            foreach ($entries as $entry) {
                $template = $latest->firstWhere('id', (int) $entry['income_id']);
                $dates = $template ? collect($this->missingDates($template))->keyBy(fn (Carbon $d) => $d->format('Y-m')) : collect();

                if (! $dates->has($entry['month'])) {
                    throw ValidationException::withMessages(['entries' => 'Estes meses já foram registrados. Atualize a página.']);
                }

                $user->incomes()->create([
                    ...$template->only(['source', 'frequency', 'description', 'payment_method']),
                    'amount' => $entry['amount'],
                    'received_at' => $dates[$entry['month']],
                ]);
            }

            Income::whereKey($this->latestBySource($user)->get("{$source}|{$frequency}")->modelKeys())->update(['reviewed_until' => $reviewed->format('Y-m-d')]);
        });
    }

    /** The income no longer comes: stop asking, and stop counting on it from the first missing month. */
    public function stop(User $user, string $source, string $frequency): void
    {
        DB::transaction(function () use ($user, $source, $frequency) {
            $latest = $this->lockedGroup($user, $source, $frequency);
            $first = $latest->flatMap(fn (Income $i) => $this->missingDates($i))->min();

            Income::whereKey($latest->modelKeys())->update(['stopped_from' => $first->copy()->startOfMonth()->format('Y-m-d')]);
        });
    }

    private function lockedGroup(User $user, string $source, string $frequency): Collection
    {
        // Locked so that a double click cannot register the same month twice
        User::query()->lockForUpdate()->find($user->id);
        $latest = $this->latestBySource($user)->get("{$source}|{$frequency}");

        if (! $latest || $latest->every(fn (Income $i) => $this->missingDates($i) === [])) {
            throw ValidationException::withMessages(['entries' => 'Estes meses já foram registrados. Atualize a página.']);
        }

        return $latest;
    }

    /** @return Collection<string, \Illuminate\Database\Eloquent\Collection<int, Income>> what each source paid in its latest registered month */
    private function latestBySource(User $user): Collection
    {
        return $user->incomes()->whereIn('frequency', array_keys(self::STEPS))->orderBy('received_at')->orderBy('id')->get()
            ->groupBy(fn (Income $i) => "{$i->source}|{$i->frequency}")
            ->map(fn ($all) => $all->filter(fn (Income $i) => $i->received_at->isSameMonth($all->last()->received_at))->values())
            ->toBase();
    }

    /** @return list<Carbon> expected payment dates since this income, up to today */
    private function missingDates(Income $income): array
    {
        if ($income->stopped_from) {
            return [];
        }

        $dates = [];
        $step = self::STEPS[$income->frequency];

        for ($n = $step; ($date = $income->received_at->copy()->addMonthsNoOverflow($n))->lte(Carbon::now()); $n += $step) {
            if (! $income->reviewed_until || $date->gt($income->reviewed_until)) {
                $dates[] = $date;
            }
        }

        return $dates;
    }
}
