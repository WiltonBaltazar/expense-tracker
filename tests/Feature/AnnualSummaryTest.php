<?php

namespace Tests\Feature;

use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AnnualSummaryTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow('2026-05-20 10:00:00');
        $this->user = User::factory()->create(['subscribed_at' => '2026-02-01']);
    }

    private function expense(User $user, float $amount, string $category, string $date, ?string $frequency = null): void
    {
        $user->expenses()->create([
            'description' => 'Gasto', 'amount' => $amount, 'category' => $category, 'bucket' => 'necessidades',
            'spent_at' => $date, 'is_recurring' => $frequency !== null, 'frequency' => $frequency,
        ]);
    }

    public function test_year_adds_up_by_month_and_group_without_counting_the_future(): void
    {
        $this->user->incomes()->create(['source' => 'salario', 'amount' => 10000, 'frequency' => 'mensal', 'received_at' => '2026-02-25']);
        $this->user->incomes()->create(['source' => 'bonus', 'amount' => 2000, 'frequency' => 'unico', 'received_at' => '2026-05-01']);
        $this->user->incomes()->create(['source' => 'salario', 'amount' => 9000, 'frequency' => 'mensal', 'received_at' => '2025-12-25']);
        $this->user->savingsTransfers()->create(['amount' => 500, 'transferred_at' => '2026-05-02']);
        $this->expense($this->user, 1000, 'Aluguel', '2026-02-01', 'mensal');
        $this->expense($this->user, 300, 'Combustivel', '2026-05-03');
        $this->expense($this->user, 50, 'Categoria antiga', '2026-05-03');

        $this->actingAs($this->user)->get('/anual')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('Annual/Index')
            ->where('firstYear', 2025)
            ->where('summary.income.total', 12000)
            ->where('summary.expenses.total', 4350)
            ->where('summary.expenses.values.4', 1350)
            ->where('summary.expenses.values.5', 0)
            ->where('summary.balance.total', 7650)
            ->where('summary.savings.total', 500)
            ->where('summary.groups.0.key', 'casa')
            ->where('summary.groups.0.total', 4000)
            ->where('summary.groups.1.key', 'carro')
            ->where('summary.groups.2.rows.0.label', 'Categoria antiga')
            ->where('summary.months.0.can_open', false)
            ->where('summary.months.1.can_open', true));

        $this->get('/anual?ano=2025')->assertInertia(fn (Assert $page) => $page->where('summary.income.total', 9000));
        $this->get('/anual?ano=1900')->assertInertia(fn (Assert $page) => $page->where('summary.year', 2025));
    }

    public function test_empty_account_opens_the_year(): void
    {
        $this->actingAs($this->user)->get('/anual')->assertOk();
    }

    public function test_reset_erases_only_the_users_own_records(): void
    {
        $other = User::factory()->create();

        foreach ([$this->user, $other] as $user) {
            $user->incomes()->create(['source' => 'salario', 'amount' => 1, 'frequency' => 'mensal', 'received_at' => '2026-05-01']);
            $this->expense($user, 1, 'Agua', '2026-05-01');
            $user->incomePlans()->create(['name' => 'Plano', 'amount' => 10, 'months' => 2, 'start_month' => '2026-05-01', 'wants_pct' => 30, 'savings_pct' => 20]);
            $user->budgetLimits()->create(['category' => 'Agua', 'monthly_limit' => 5]);
            $user->setting()->create(['needs_pct' => 60, 'wants_pct' => 20, 'savings_pct' => 20]);
            $transfer = $user->savingsTransfers()->create(['amount' => 5, 'transferred_at' => '2026-05-01']);
            $goal = $user->goals()->create(['name' => 'Meta', 'target_amount' => 10]);
            $user->goalTransfers()->create(['goal_id' => $goal->id, 'type' => 'to_goal', 'amount' => 1, 'transferred_at' => '2026-05-01']);
            $user->goalSavingsAllocations()->create(['goal_id' => $goal->id, 'savings_transfer_id' => $transfer->id, 'amount' => 1, 'allocated_at' => '2026-05-01']);
        }

        $this->actingAs($this->user)->from('/ajustes')->delete('/ajustes/dados', ['password' => 'errada'])->assertSessionHasErrors('password');
        $this->assertSame(1, $this->user->expenses()->count());

        $this->delete('/ajustes/dados', ['password' => 'password'])->assertRedirect('/ajustes')->assertSessionHas('success');

        foreach (['incomes', 'incomePlans', 'expenses', 'budgetLimits', 'savingsTransfers', 'goals', 'goalTransfers', 'goalSavingsAllocations'] as $relation) {
            $this->assertSame(0, $this->user->{$relation}()->count(), $relation);
            $this->assertSame(1, $other->{$relation}()->count(), "other {$relation}");
        }

        $this->assertSame('60.00', $this->user->setting()->first()->needs_pct);
        $this->assertTrue($this->user->subscription()->exists());
    }
}
