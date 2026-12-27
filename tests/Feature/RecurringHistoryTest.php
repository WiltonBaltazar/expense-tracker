<?php

namespace Tests\Feature;

use App\Models\Expense;
use App\Models\User;
use App\Services\FinancialSplitterService;
use App\Services\MissingIncomeService;
use App\Services\WalletService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class RecurringHistoryTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow('2026-05-20 10:00:00');
        $this->user = User::factory()->create(['subscribed_at' => '2025-11-01']);
    }

    private function bill(array $data = []): Expense
    {
        return $this->user->expenses()->create([...$this->form(), 'spent_at' => '2026-01-31', ...$data]);
    }

    private function form(array $data = []): array
    {
        return ['description' => 'Casa', 'amount' => 100, 'category' => 'Aluguel', 'bucket' => 'necessidades', 'spent_at' => '2026-01-31', 'is_recurring' => true, 'frequency' => 'mensal', ...$data];
    }

    private function income(string $date, float $amount = 1000, array $data = []): void
    {
        $this->user->incomes()->create(['source' => 'salario', 'amount' => $amount, 'frequency' => 'mensal', 'received_at' => $date, ...$data]);
    }

    /** @return list<float> spent in January to June */
    private function spent(): array
    {
        return array_map(fn ($m) => app(WalletService::class)->forMonth($this->user, Carbon::create(2026, $m, 1))['spent'], range(1, 6));
    }

    public function test_ending_a_bill_keeps_the_months_already_charged(): void
    {
        $bill = $this->bill();
        $this->actingAs($this->user)->put("/despesas/{$bill->id}/terminar", ['last_month' => '2025-12'])->assertSessionHasErrors('last_month');
        $this->put("/despesas/{$bill->id}/terminar", ['last_month' => '2026-03'])->assertSessionHasNoErrors();

        $this->assertSame([100.0, 100.0, 100.0, 0.0, 0.0, 0.0], $this->spent());
        $this->assertSame(-300.0, app(WalletService::class)->carriedInto($this->user, Carbon::now()));
        $this->get('/despesas?month=2026-04')->assertInertia(fn (Assert $page) => $page->has('recurringExpenses', 0));

        $this->actingAs(User::factory()->create())->put("/despesas/{$bill->id}/terminar", ['last_month' => '2026-04'])->assertForbidden();
    }

    public function test_new_price_applies_from_the_chosen_month(): void
    {
        $bill = $this->bill();
        $this->actingAs($this->user)->put("/despesas/{$bill->id}", $this->form(['amount' => 150, 'apply_from' => '2026-04']))->assertSessionHasNoErrors();
        $this->assertSame([100.0, 100.0, 100.0, 150.0, 150.0, 150.0], $this->spent());
        $this->assertSame('2026-04-30', $this->user->expenses()->latest('id')->first()->spent_at->format('Y-m-d'));

        // Without a month the change corrects the record itself
        $this->put("/despesas/{$bill->id}", $this->form(['amount' => 90, 'last_month' => '2026-03']))->assertSessionHasNoErrors();
        $this->assertSame([90.0, 90.0, 90.0, 150.0, 150.0, 150.0], $this->spent());
    }

    public function test_price_change_keeps_the_billing_cycle_and_the_end(): void
    {
        $bill = $this->bill(['frequency' => 'trimestral']);
        $form = $this->form(['frequency' => 'trimestral', 'amount' => 150]);

        $this->actingAs($this->user)->put("/despesas/{$bill->id}", [...$form, 'apply_from' => '2026-05', 'last_month' => '2026-06'])->assertSessionHasErrors('last_month');
        $this->put("/despesas/{$bill->id}", [...$form, 'apply_from' => '2026-02'])->assertSessionHasNoErrors();
        $this->assertSame([100.0, 0.0, 0.0, 150.0, 0.0, 0.0], $this->spent());

        $other = $this->bill();
        $this->put("/despesas/{$other->id}", $this->form(['amount' => 7, 'apply_from' => '2026-01']))->assertSessionHasNoErrors();
        $this->assertSame(3, $this->user->expenses()->count());
    }

    public function test_forgotten_salaries_are_found_and_registered(): void
    {
        $this->income('2026-01-31');
        $this->income('2026-01-15', 400);
        $this->income('2026-01-10', 50, ['source' => 'bonus', 'frequency' => 'unico']);
        $this->income('2026-01-10', 50, ['source' => 'freelance', 'frequency' => 'semanal']);

        $groups = app(MissingIncomeService::class)->forUser($this->user);
        $this->assertCount(1, $groups);
        // The 31st of May has not come yet, the 15th has
        $this->assertSame(['2026-02', '2026-02', '2026-03', '2026-03', '2026-04', '2026-04', '2026-05'], array_column($groups[0]['entries'], 'month'));

        $entries = array_slice($groups[0]['entries'], 0, 5);
        $entries[0]['amount'] = 1200;
        $post = fn () => $this->actingAs($this->user)->post('/rendas/em-falta', ['source' => 'salario', 'frequency' => 'mensal', 'entries' => $entries]);
        $post()->assertSessionHasNoErrors();
        $this->assertSame(9, $this->user->incomes()->count());
        $this->assertTrue($this->user->incomes()->whereDate('received_at', '2026-02-28')->exists());

        $post()->assertSessionHasErrors('entries');
        $this->assertSame(9, $this->user->incomes()->count());
        $this->get('/rendas')->assertInertia(fn (Assert $page) => $page->has('missingIncomes', 0));

        Carbon::setTestNow('2026-06-30');
        $this->assertSame(['2026-06'], array_values(array_unique(array_column(app(MissingIncomeService::class)->forUser($this->user)[0]['entries'], 'month'))));
    }

    public function test_income_that_stopped_is_no_longer_expected(): void
    {
        $this->income('2026-02-10');
        $expected = fn (string $month) => app(FinancialSplitterService::class)->getTotalMonthlyIncome($this->user->fresh(), Carbon::parse($month));
        $this->assertSame(1000.0, $expected('2026-05-01'));

        $this->actingAs($this->user)->post('/rendas/em-falta/parar', ['source' => 'salario', 'frequency' => 'mensal'])->assertSessionHasNoErrors();
        $this->assertSame([1000.0, 0.0, 0.0], [$expected('2026-02-01'), $expected('2026-03-01'), $expected('2026-05-01')]);
        $this->assertSame([], app(MissingIncomeService::class)->forUser($this->user));

        $this->income('2026-05-01', 700);
        $this->assertSame([0.0, 700.0], [$expected('2026-04-01'), $expected('2026-05-01')]);
    }

    public function test_months_cannot_be_registered_from_another_users_income(): void
    {
        $this->income('2026-03-10');
        $id = $this->user->incomes()->sole()->id;
        $other = User::factory()->create();
        $other->incomes()->create(['source' => 'salario', 'amount' => 5, 'frequency' => 'mensal', 'received_at' => '2026-03-01']);

        $this->actingAs($other)->post('/rendas/em-falta', ['source' => 'salario', 'frequency' => 'mensal', 'entries' => [['income_id' => $id, 'month' => '2026-04', 'amount' => 5]]])->assertSessionHasErrors('entries');
        $this->post('/rendas/em-falta', ['source' => 'salario', 'frequency' => 'mensal', 'entries' => [['income_id' => 1, 'month' => '2030-01', 'amount' => 5]]])->assertSessionHasErrors('entries');
        $this->assertSame(1, $other->incomes()->count());
    }
}
