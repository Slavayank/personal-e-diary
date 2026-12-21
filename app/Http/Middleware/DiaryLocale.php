<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;

class DiaryLocale
{
    public function handle(Request $request, Closure $next)
    {
        $owner = $request->user();
        if (! $owner && $request->is('login', 'setup')) {
            $owner = User::first();
        }
        $default = config('app.locale') === 'ru' ? 'ru' : 'en';
        $lang = $owner?->preferences['locale'] ?? $default;
        if (! $owner && $request->is('setup')) {
            $choice = $request->input('locale', $request->session()->get('setup_language', $default));
            if (in_array($choice, ['en', 'ru'], true)) {
                $lang = $choice;
                $request->session()->put('setup_language', $lang);
            }
        }
        app()->setLocale($lang);

        return $next($request);
    }
}
