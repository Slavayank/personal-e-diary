<!doctype html>
<html lang="{{ app()->getLocale() }}" data-owner="{{ auth()->id() }}" data-timezone="{{config('diary.timezone')}}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="csrf-token" content="{{csrf_token()}}"><title>{{$brand}}</title>
@viteReactRefresh
@vite(['resources/css/app.css','resources/js/app.tsx'])
</head>
<body style="--journal-landscape:url('/images/world/background.png')"><div id="app"></div>
<form hidden id="logout" method="post" action="{{route('logout')}}">@csrf</form>
</body></html>