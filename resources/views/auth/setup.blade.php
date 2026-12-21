<!doctype html>
<html lang="{{ app()->getLocale() }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#E7EDF3">
    <title>{{ __('Set up') }} {{ $brand }}</title>
    @vite(['resources/css/app.css'])
</head>
<body class="auth-body">
    <main class="auth-shell">
        <section class="auth-panel">
            <a class="auth-brand" href="/"><span aria-hidden="true">✦</span> {{ $brand }}</a>
            <form class="auth-form" method="get" action="{{ route('setup') }}">
                <label>{{ __('Interface language') }}
                  <select name="locale" onchange="this.form.submit()" style="display:block;width:100%;border-radius:14px;padding:10px;background:#eff4f8;border:1px solid #bfdcef">
                     <option value="en" @selected(app()->getLocale()==='en')>English</option>
                     <option value="ru" @selected(app()->getLocale()==='ru')>Русский</option>
                  </select>
                </label>
                <noscript><button type="submit">{{ __('Apply language') }}</button></noscript>
            </form>
            <h1>{{ __('Set up your diary') }}</h1>
            <p class="auth-lead">{{ __('Enter the one-time setup key generated on your server. This diary has one private owner account.') }}</p>
            @if($errors->any())
                <p class="auth-error" role="alert">{{ $errors->first() }}</p>
            @endif
            <form class="auth-form" method="post" action="{{ route('setup.submit') }}">
                @csrf
                <input type="hidden" name="locale" value="{{ app()->getLocale() }}">
                <label>{{ __('One-time setup key') }}
                    <input required name="token" type="password" autocomplete="off">
                </label>
                <label>{{ __('Name') }}
                    <input required name="name" autocomplete="name">
                </label>
                <label>{{ __('Email') }}
                    <input required name="email" type="email" autocomplete="username">
                </label>
                <label>{{ __('Password (at least 12 characters)') }}
                    <input required minlength="12" name="password" type="password" autocomplete="new-password">
                </label>
                <label>{{ __('Confirm password') }}
                    <input required name="password_confirmation" type="password" autocomplete="new-password">
                </label>
                <button type="submit">{{ __('Create diary') }}</button>
            </form>
        </section>
    </main>
</body>
</html>