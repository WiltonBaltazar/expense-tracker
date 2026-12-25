<?php

namespace Tests\Feature;

use App\Models\Debt;
use App\Models\Income;
use App\Models\User;
use App\Services\FinancialSplitterService;
use App\Services\IncomePlannerService;
use App\Services\SpendingInsightsService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class DebtTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    private Income $salary;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow('2026-05-10 10:00:00');
        $this->user = User::factory()->create(['subscribed_at' => '2026-01-01']);
        $this->salary = $this->user->incomes()->create(['source' => 'salario', 'amount' => 20000, 'frequency' => 'mensal', 'received_at' => '2026-05-01']);
    }

    private function debt(array $data = []): Debt
    {
        return $this->user->debts()->create(['name' => 'Banco', 'total_amount' => 30000, 'monthly_payment' => 4000, ...$data]);
    }

    private function pay(Debt $debt, float $amount, array $data = [])
    {
        return $this->actingAs($this->user)->post("/dividas/{$debt->id}/pagamentos", ['amount' => $amount, 'paid_at' => '2026-05-10', ...$data]);
    }

    public function test_debt_is_registered_and_changed(): void
    {
        $this->actingAs($this->user)->post('/dividas', ['name' => 'Banco', 'total_amount' => 30000, 'monthly_payment' => ''])->assertSessionHasNoErrors();
        $debt = $this->user->debts()->sole();
        $this->assertNull($debt->monthly_payment);

        $this->pay($debt, 5000)->assertSessionHasNoErrors();
        $this->put("/dividas/{$debt->id}", ['name' => 'BCI', 'total_amount' => 4000])->assertSessionHasErrors('total_amount');
        $this->put("/dividas/{$debt->id}", ['name' => 'BCI', 'total_amount' => 25000, 'monthly_payment' => 2500])->assertSessionHasNoErrors();
        $this->assertSame(20000.0, $debt->fresh()->remainingAmount());
    }

    public function test_payment_lowers_the_debt_the_month_and_the_income_it_came_from(): void
    {
        $debt = $this->debt();
        $this->pay($debt, 4000, ['income_id' => $this->salary->id, 'payment_method' => 'mpesa'])->assertSessionHasNoErrors();
        $this->pay($debt, 1500.5)->assertSessionHasNoErrors();

        $this->get('/dividas')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('Debts/Index')
            ->where('debts.0.paid', 5500.5)
            ->where('debts.0.remaining', 24499.5)
            ->where('debts.0.paid_this_month', true)
            ->has('debts.0.payments', 2)
            ->where('debts.0.payments.1.income', 'Salário')
            ->where('incomes.0.left', 16000)
            ->where('month.income', 20000)
            ->where('month.spent', 5500.5));
        $this->get('/rendas')->assertInertia(fn (Assert $page) => $page->where('incomes.0.used_for_debts', 4000));
        $this->assertEquals(4499.5, app(FinancialSplitterService::class)->getBucketStatus($this->user->fresh())['necessidades']['restante']);
    }

    public function test_payment_cannot_exceed_the_debt_or_the_income(): void
    {
        $debt = $this->debt(['total_amount' => 25000]);
        $this->pay($debt, 25000.01)->assertSessionHasErrors('amount');
        $this->pay($debt, 21000, ['income_id' => $this->salary->id])->assertSessionHasErrors('amount');
        $this->pay($debt, 100, ['paid_at' => '2026-06-10'])->assertSessionHasErrors('paid_at');
        $this->pay($debt, 0)->assertSessionHasErrors('amount');
        $this->assertSame(0, $this->user->expenses()->count());

        $this->pay($debt, 25000)->assertSessionHas('success', 'Pagamento registrado. Esta dívida está paga.');
        $this->pay($debt, 1)->assertSessionHasErrors('amount');
    }

    public function test_removing_or_editing_a_payment_restores_the_balances(): void
    {
        $debt = $this->debt(['total_amount' => 10000]);
        $this->pay($debt, 8000, ['income_id' => $this->salary->id]);
        $payment = $debt->payments()->sole();
        $form = ['description' => 'P', 'category' => 'Emprestimos', 'bucket' => 'necessidades', 'spent_at' => '2026-05-10', 'is_recurring' => true, 'frequency' => 'mensal'];

        $this->put("/despesas/{$payment->id}", [...$form, 'amount' => 10001])->assertSessionHasErrors('amount');
        $this->put("/despesas/{$payment->id}", [...$form, 'amount' => 10000])->assertSessionHasNoErrors();
        $this->assertFalse($payment->fresh()->is_recurring);
        $this->assertSame(0.0, $debt->fresh()->remainingAmount());

        $this->delete("/dividas/{$debt->id}/pagamentos/{$payment->id}")->assertSessionHasNoErrors();
        $this->assertSame(10000.0, $debt->fresh()->remainingAmount());
        $this->assertSame(20000.0, $this->salary->fresh()->leftAfterDebts());
    }

    public function test_deleting_a_debt_or_income_keeps_the_money_spent(): void
    {
        $debt = $this->debt();
        $this->pay($debt, 4000, ['income_id' => $this->salary->id]);

        $this->delete("/rendas/{$this->salary->id}");
        $this->assertSame(26000.0, $debt->fresh()->remainingAmount());
        $this->delete("/dividas/{$debt->id}")->assertSessionHasNoErrors();

        $expense = $this->user->expenses()->sole();
        $this->assertNull($expense->debt_id);
        $this->assertNull($expense->income_id);
    }

    public function test_other_users_records_are_out_of_reach(): void
    {
        $debt = $this->debt();
        $this->pay($debt, 1000);
        $payment = $debt->payments()->sole();
        $grocery = $this->user->expenses()->create(['description' => 'Pão', 'amount' => 50, 'category' => 'Mercado', 'bucket' => 'necessidades', 'spent_at' => '2026-05-02', 'is_recurring' => false]);
        $this->delete("/dividas/{$debt->id}/pagamentos/{$grocery->id}")->assertNotFound();

        $other = User::factory()->create();
        $this->actingAs($other)->put("/dividas/{$debt->id}", ['name' => 'x', 'total_amount' => 1])->assertForbidden();
        $this->post("/dividas/{$debt->id}/pagamentos", ['amount' => 1, 'paid_at' => '2026-05-10'])->assertForbidden();
        $this->delete("/dividas/{$debt->id}/pagamentos/{$payment->id}")->assertForbidden();
        $this->delete("/dividas/{$debt->id}")->assertForbidden();

        $own = $other->debts()->create(['name' => 'Amigo', 'total_amount' => 500]);
        $this->post("/dividas/{$own->id}/pagamentos", ['amount' => 1, 'paid_at' => '2026-05-10', 'income_id' => $this->salary->id])->assertSessionHasErrors('income_id');
    }

    public function test_insights_do_not_treat_a_debt_payment_as_a_daily_habit(): void
    {
        $this->user->expenses()->create(['description' => 'x', 'amount' => 500, 'category' => 'Emprestimos', 'bucket' => 'necessidades', 'spent_at' => '2026-04-05', 'is_recurring' => false]);
        $this->pay($this->debt(), 9000);

        $insights = app(SpendingInsightsService::class)->forMonth($this->user->fresh(), Carbon::now());

        $this->assertSame('good', $insights['verdict']['tone']);
        $this->assertNotContains('rising-Emprestimos', array_column($insights['actions'], 'id'));
    }

    public function test_income_planner_counts_the_payments_still_to_come(): void
    {
        $this->pay($this->debt(['total_amount' => 13000]), 4000);
        $planner = app(IncomePlannerService::class)->forUser($this->user->fresh());

        $this->assertSame([0.0, 4000.0, 4000.0, 1000.0, 0.0], array_map(fn ($m) => (float) $planner['bills'][$m], ['2026-05', '2026-06', '2026-07', '2026-08', '2026-09']));
    }

    public function test_reset_erases_debts(): void
    {
        $this->pay($this->debt(), 1000);
        $this->actingAs($this->user)->delete('/ajustes/dados', ['password' => 'password'])->assertSessionHasNoErrors();
        $this->assertSame(0, $this->user->debts()->count() + $this->user->expenses()->count());
    }
}
