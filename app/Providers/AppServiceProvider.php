<?php

namespace App\Providers;

use App\Models\User;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Facades\View;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        if (str_starts_with(config('app.url'), 'https://')) {
            URL::forceScheme('https');
        }
        View::composer(['auth.*', 'app'], function ($view) {
            $view->with('brand', User::first()?->preferences['title'] ?? __(config('app.name')));
        });
    }
}
