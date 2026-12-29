<?php

namespace Tests\Feature\Auth;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RegistrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_screen_can_be_rendered(): void
    {
        $response = $this->get('/register');

        $response->assertStatus(200);
    }

    public function test_new_users_can_register(): void
    {
        $response = $this->post('/register', [
            'name' => 'Test User',
            'email' => 'test@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
        ]);

        $this->assertAuthenticated();
        $response->assertRedirect(route('dashboard', absolute: false));
    }

    public function test_split_from_the_landing_page_becomes_the_users_plan(): void
    {
        $this->post('/register', $this->form(['split' => [45, 25, 30]]))->assertSessionHasNoErrors();

        $setting = \App\Models\User::firstWhere('email', 'split@example.com')->setting;
        $this->assertEquals([45, 25, 30], [$setting->needs_pct, $setting->wants_pct, $setting->savings_pct]);
    }

    public function test_invalid_splits_are_refused(): void
    {
        foreach ([[50, 30, 30], [50, 50], [120, -40, 20], ['a', 50, 50], [50, 30, null], 'x'] as $split) {
            $this->post('/register', $this->form(['split' => $split]))->assertSessionHasErrors();
            $this->assertGuest();
        }
    }

    private function form(array $extra): array
    {
        return [
            'name' => 'Split User', 'email' => 'split@example.com',
            'password' => 'password', 'password_confirmation' => 'password', ...$extra,
        ];
    }
}
