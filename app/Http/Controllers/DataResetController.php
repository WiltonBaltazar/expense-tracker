<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** Erases the user's own financial records. Account, plan split and subscription stay. */
class DataResetController extends Controller
{
    public function __invoke(Request $request)
    {
        $request->validate(
            ['password' => ['required', 'current_password']],
            ['password.required' => 'Escreva a sua senha para confirmar.', 'password.current_password' => 'A senha está incorreta.']
        );

        $user = $request->user();

        DB::transaction(function () use ($user) {
            $user->goalSavingsAllocations()->delete();
            $user->goalTransfers()->delete();
            $user->savingsTransfers()->delete();
            $user->goals()->delete();
            $user->budgetLimits()->delete();
            $user->expenses()->delete();
            $user->debts()->delete();
            $user->loans()->delete();
            $user->incomePlans()->delete();
            $user->incomes()->delete();
        });

        return redirect()->route('settings.edit')->with('success', 'Todos os seus registros foram apagados.');
    }
}
