<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\FinancialSplitterService;
use App\Services\SpendingInsightsService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class SpendingInsightsTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow('2026-05-20 10:00:00');
        $this->user = User::factory()->create(['subscribed_at' => '2026-01-01']);
    }

    private function income(float $amount, string $date, string $source = 'salario', string $frequency = 'mensal'): void
    {
        $this->user->incomes()->create(['source' => $source, 'amount' => $amount, 'frequency' => $frequency, 'received_at' => $date]);
    }

    private function expense(float $amount, string $date, array $extra = []): void
    {
        $this->user->expenses()->create([
            'description' => 'Gasto', 'amount' => $amount, 'category' => 'Restaurantes',
            'bucket' => 'desejos', 'spent_at' => $date, 'is_recurring' => false, ...$extra,
        ]);
    }

    private function insights(string $month = '2026-05-20'): array
    {
        return app(SpendingInsightsService::class)->forMonth($this->user->fresh(), Carbon::parse($month));
    }

    private function baseIncome(string $month = '2026-05-20'): float
    {
        return app(FinancialSplitterService::class)->getTotalMonthlyIncome($this->user->fresh(), Carbon::parse($month));
    }

    public function test_base_income_does_not_add_up_past_salaries(): void
    {
        $this->income(20000, '2026-03-25');
        $this->income(20000, '2026-04-25');
        $this->income(25000, '2026-05-15');
        $this->income(5000, '2026-04-10', 'freelance');

        $this->assertSame(30000.0, $this->baseIncome());
        $this->assertSame(20000.0, $this->baseIncome('2026-03-01'));
        $this->assertSame(0.0, $this->baseIncome('2026-02-01'));
    }

    public function test_one_off_income_counts_only_in_its_month_and_weekly_pay_is_not_multiplied(): void
    {
        $this->income(9000, '2026-04-10', 'outro', 'unico');
        foreach (['2026-05-01', '2026-05-08', '2026-05-15'] as $date) {
            $this->income(1000, $date, 'freelance', 'semanal');
        }

        $this->assertSame(9000.0, $this->baseIncome('2026-04-30'));
        $this->assertSame(4000.0, $this->baseIncome());
    }

    public function test_quarterly_expense_started_mid_month_applies_every_third_month(): void
    {
        $this->expense(300, '2026-01-15', ['is_recurring' => true, 'frequency' => 'trimestral']);
        $expense = $this->user->expenses()->first();

        $applies = collect(range(1, 7))->filter(fn ($m) => $expense->appliesInMonth(Carbon::create(2026, $m, 1)))->values()->all();

        $this->assertSame([1, 4, 7], $applies);
    }

    public function test_weekly_and_fortnightly_expenses_count_every_charge_in_the_month(): void
    {
        $this->income(10000, '2026-05-01');
        $this->expense(500, '2026-05-04', ['is_recurring' => true, 'frequency' => 'semanal']);
        $this->expense(300, '2026-05-04', ['is_recurring' => true, 'frequency' => 'quinzenal']);
        $this->expense(1200, '2026-05-04', ['is_recurring' => true, 'frequency' => 'trimestral']);

        $this->assertSame(3800.0, $this->insights()['spent']);
        $this->assertEquals(3800, app(FinancialSplitterService::class)->getMonthlyExpensesByBucket($this->user, Carbon::now())['total']);
        $this->actingAs($this->user)->get('/despesas')
            ->assertInertia(fn (Assert $page) => $page->where('monthTotal', 3800));
    }

    public function test_daily_allowance_keeps_planned_savings_apart(): void
    {
        $this->income(10000, '2026-05-01');
        $this->expense(2000, '2026-05-10');

        $insights = $this->insights();

        // 80% of 10.000 less 2.000, over the 12 days from the 20th to the 31st
        $this->assertSame(500.0, $insights['per_day']);
        $this->assertSame('good', $insights['verdict']['tone']);
    }

    public function test_verdict_warns_on_pace_and_on_overspending(): void
    {
        $this->income(10000, '2026-05-01');
        $this->expense(6000, '2026-05-10');
        $this->assertSame('warn', $this->insights()['verdict']['tone']);

        $this->expense(5000, '2026-05-11');
        $insights = $this->insights();
        $this->assertSame('bad', $insights['verdict']['tone']);
        $this->assertSame(0.0, $insights['per_day']);
        $this->assertNotContains('save', array_column($insights['actions'], 'id'));
    }

    public function test_month_in_progress_is_compared_with_the_same_days(): void
    {
        $this->income(10000, '2026-05-01');
        $this->expense(500, '2026-04-10');
        $this->expense(4000, '2026-04-28');
        $this->expense(1500, '2026-05-10');

        $insights = $this->insights();
        $rising = collect($insights['actions'])->firstWhere('id', 'rising-Restaurantes');

        $this->assertSame('abril até dia 20', $insights['comparison_label']);
        $this->assertSame(1000.0, $insights['categories'][0]['change']);
        $this->assertSame(500, $rising['amount']);
    }

    public function test_existing_limit_replaces_the_suggestion_to_set_one(): void
    {
        $this->income(10000, '2026-05-01');
        $this->expense(500, '2026-04-10');
        $this->expense(1500, '2026-05-10');
        $this->user->budgetLimits()->create(['category' => 'Restaurantes', 'monthly_limit' => 1000]);

        $ids = array_column($this->insights()['actions'], 'id');

        $this->assertContains('limit-over-Restaurantes', $ids);
        $this->assertNotContains('rising-Restaurantes', $ids);
    }

    public function test_dashboard_and_expenses_render_for_new_and_past_months(): void
    {
        $this->actingAs($this->user)->get('/dashboard')->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('insights.verdict.tone', 'neutral')
                ->where('insights.actions.0.id', 'add-income'));

        $this->income(10000, '2026-04-01');
        $this->expense(500, '2026-04-10');

        $this->get('/dashboard?month=2026-04')->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('insights.per_day', null)->has('insights.trend', 4));
        $this->get('/despesas?month=2026-04')->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('insights.comparisonLabel', 'março'));
    }
}
