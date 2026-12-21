<!doctype html>
<html lang="{{ app()->getLocale() }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#E7EDF3">
    <title>{{ __('Sign in to') }} {{ $brand }}</title>
    @vite(['resources/css/app.css'])
</head>
<body class="auth-body">
    <main class="auth-shell">
        <section class="auth-panel">
            <a class="auth-brand" href="/"><span aria-hidden="true">✦</span> {{ $brand }}</a>
            <h1>{{ __('Welcome back') }}</h1>
            <p class="auth-lead">{{ __('Sign in to open your private diary.') }}</p>
            @if($errors->any())
                <p class="auth-error" role="alert">{{ $errors->first() }}</p>
            @endif
            <form class="auth-form" method="post" action="{{ route('login.submit') }}">
                @csrf
                <label>{{ __('Email') }}
                    <input required name="email" type="email" value="{{ old('email') }}" autocomplete="username">
                </label>
                <label>{{ __('Password') }}
                    <input required name="password" type="password" autocomplete="current-password">
                </label>
                <button type="submit">{{ __('Sign in') }}</button>
            </form>
        </section>
    </main>
</body>
</html>