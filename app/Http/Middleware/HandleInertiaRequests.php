<?php

namespace App\Http\Middleware;

use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that is loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determine the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /** @return array{0: float, 1: float, 2: float} necessidades, desejos and poupança */
    private function split(User $user): array
    {
        $setting = $user->setting()->first(['needs_pct', 'wants_pct', 'savings_pct']);

        return $setting
            ? [(float) $setting->needs_pct, (float) $setting->wants_pct, (float) $setting->savings_pct]
            : [50.0, 30.0, 20.0];
    }

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();
        $subscription = null;

        if ($user) {
            $user->loadMissing('subscription.plan');

            $plan = $user->subscription?->plan;

            $subscription = [
                'status' => $user->subscription?->status ?? 'active',
                'started_at' => $user->subscription?->started_at?->toISOString(),
                'plan' => [
                    'code' => $plan?->code ?? 'gratis',
                    'name' => $plan?->name ?? 'Grátis',
                    'price_monthly' => (float) ($plan?->price_monthly ?? 0),
                    'currency' => $plan?->currency ?? 'MZN',
                ],
                'features' => $user->planFeatures(),
            ];
        }

        return [
            ...parent::share($request),
            'flash' => [
                'success' => session('success'),
                'error'   => session('error'),
            ],
            'auth' => [
                'user' => $user,
                'subscribed_at' => $user?->subscribed_at?->toISOString(),
                'subscription_start_month' => $user?->subscriptionStartMonth()->format('Y-m'),
                'subscription' => $subscription,
                'split' => $user ? $this->split($user) : null,
            ],
        ];
    }
}
