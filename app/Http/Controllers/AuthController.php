<?php

namespace App\Http\Controllers;

use App\Http\Requests\LoginRequest;
use App\Http\Requests\SetupRequest;
use App\Models\User;
use Illuminate\Contracts\View\View;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function setupForm(Request $request): View
    {
        abort_unless(DB::table('owner_installations')->where('id', 1)->whereNull('consumed_at')->whereNotNull('token_hash')->exists() && ! User::query()->exists(), 404);

        return view('auth.setup');
    }

    public function setup(SetupRequest $request): RedirectResponse
    {
        $user = DB::transaction(function () use ($request): User {
            $claimed = DB::table('owner_installations')->where('id', 1)->whereNull('consumed_at')
                ->where('token_hash', hash('sha256', $request->validated('token')))
                ->update(['token_hash' => null, 'consumed_at' => now()]);
            abort_unless($claimed === 1 && ! User::query()->exists(), 403);
            $user = new User($request->safe()->only(['name', 'email', 'password']));
            $user->preferences = ['locale' => app()->getLocale(), 'title' => __(config('app.name'))];
            $user->save();
            DB::table('owner_installations')->where('id', 1)->update(['owner_user_id' => $user->id]);

            return $user;
        }, 3);
        Auth::login($user, remember: false);
        $request->session()->regenerate();

        return redirect()->route('home');
    }

    public function login(LoginRequest $request): RedirectResponse
    {
        if (! Auth::attempt($request->validated(), remember: false)) {
            throw ValidationException::withMessages(['email' => __('Check your email and password.')]);
        }
        $request->session()->regenerate();

        return redirect()->intended(route('home'));
    }

    public function logout(Request $request): RedirectResponse
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('login');
    }
}
