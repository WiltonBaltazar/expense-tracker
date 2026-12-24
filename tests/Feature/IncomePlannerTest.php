<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\ExcelExportService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class IncomePlannerTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow('2026-05-31 10:00:00');
        $this->user = User::factory()->create(['subscribed_at' => '2026-01-01']);
    }

    private function plan(array $overrides = []): array
    {
        return [
            'name' => 'Contrato', 'income_id' => null, 'amount' => 60000, 'months' => 6, 'start_month' => '2026-06',
            'wants_pct' => 30, 'savings_pct' => 20, 'other_income' => 0, ...$overrides,
        ];
    }

    public function test_planner_knows_the_bills_of_each_month_and_the_other_income(): void
    {
        $bonus = $this->user->incomes()->create(['source' => 'bonus', 'amount' => 60000, 'frequency' => 'unico', 'received_at' => '2026-05-20']);
        $salary = $this->user->incomes()->create(['source' => 'salario', 'amount' => 10000, 'frequency' => 'mensal', 'received_at' => '2026-05-01']);
        $expense = fn (float $amount, string $date, ?string $frequency) => $this->user->expenses()->create([
            'description' => 'Gasto', 'amount' => $amount, 'category' => 'Aluguel', 'bucket' => 'necessidades',
            'spent_at' => $date, 'is_recurring' => $frequency !== null, 'frequency' => $frequency,
        ]);
        $expense(4000, '2026-01-31', 'mensal');
        $expense(900, '2026-04-10', 'trimestral');
        $expense(300, '2026-04-03', null);
        $expense(500, '2026-03-03', null);
        $expense(9999, '2026-05-03', null);

        $this->actingAs($this->user)->get("/rendas/distribuir?renda={$bonus->id}")->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('Incomes/Planner')
            ->where('selectedIncome', $bonus->id)
            ->where('incomes.0.id', $bonus->id)
            ->where('incomes.0.other_income', 10000)
            ->where('incomes.1.id', $salary->id)
            ->where('incomes.1.other_income', 0)
            ->where('regularIncome', 10000)
            ->where('bills.2026-06', 4000)
            ->where('bills.2026-07', 4900)
            ->has('bills', 36)
            ->where('everydayAverage', 400));
    }

    public function test_empty_account_opens_the_planner(): void
    {
        $this->actingAs($this->user)->get('/rendas/distribuir')->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('incomes', [])->where('regularIncome', 0)->where('everydayAverage', null));
    }

    public function test_plan_is_saved_changed_and_outlives_its_income(): void
    {
        $income = $this->user->incomes()->create(['source' => 'bonus', 'amount' => 60000, 'frequency' => 'unico', 'received_at' => '2026-05-20']);
        $this->actingAs($this->user)->post('/rendas/planos', $this->plan(['income_id' => $income->id]))->assertSessionHasNoErrors();
        $plan = $this->user->incomePlans()->sole();

        $this->put("/rendas/planos/{$plan->id}", $this->plan(['income_id' => $income->id, 'months' => 4]))->assertSessionHasNoErrors();
        $this->assertSame(4, $plan->fresh()->months);
        $this->assertSame('2026-06-01', $plan->fresh()->start_month->format('Y-m-d'));

        $income->delete();
        $this->assertNull($plan->fresh()->income_id);

        $this->from('/rendas/distribuir')->delete("/rendas/planos/{$plan->id}")->assertRedirect('/rendas/distribuir');
        $this->assertSame(0, $this->user->incomePlans()->count());
    }

    public function test_saved_plans_are_part_of_the_full_export(): void
    {
        $this->user->incomePlans()->create($this->plan(['name' => '=1+1', 'start_month' => '2026-06-01']));

        $sheet = app(ExcelExportService::class)->everything($this->user)->getSheetByName('Planos');

        $this->assertSame(['=1+1', 60000.0, '6', 10000.0, '50%', '30%', '20%'], array_map(
            fn (string $cell) => $sheet->getCell($cell)->getValue(), ['A2', 'B2', 'D2', 'E2', 'F2', 'G2', 'H2']
        ));
        $this->assertSame('s', $sheet->getCell('A2')->getDataType());
    }

    public function test_invalid_or_foreign_input_is_refused(): void
    {
        $other = User::factory()->create();
        $foreignIncome = $other->incomes()->create(['source' => 'bonus', 'amount' => 1, 'frequency' => 'unico', 'received_at' => '2026-05-20']);
        $foreignPlan = $other->incomePlans()->create($this->plan(['start_month' => '2026-06-01']));

        $this->actingAs($this->user);
        foreach ([
            'savings_pct' => ['wants_pct' => 60, 'savings_pct' => 50],
            'months' => ['months' => 25],
            'start_month' => ['start_month' => '2027-06'],
            'amount' => ['amount' => 0],
            'income_id' => ['income_id' => $foreignIncome->id],
        ] as $field => $bad) {
            $this->post('/rendas/planos', $this->plan($bad))->assertSessionHasErrors($field);
        }
        $this->post('/rendas/planos', $this->plan(['start_month' => '2027-05']))->assertSessionHasNoErrors();

        $this->put("/rendas/planos/{$foreignPlan->id}", $this->plan())->assertForbidden();
        $this->delete("/rendas/planos/{$foreignPlan->id}")->assertForbidden();
        $this->get("/rendas/distribuir?plano={$foreignPlan->id}")->assertInertia(fn (Assert $page) => $page->has('plans', 1)->where('plans.0.start_month', '2027-05'));
    }
}
