<?php

use App\Http\Controllers\ActivityController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\ConnectController;
use App\Http\Controllers\JournalController;
use Illuminate\Support\Facades\Route;

Route::view('/login', 'auth.login')->middleware('guest')->name('login');
Route::post('/login', [AuthController::class, 'login'])->middleware(['guest', 'throttle:5,1'])->name('login.submit');
Route::get('/setup', [AuthController::class, 'setupForm'])->middleware('guest')->name('setup');
Route::post('/setup', [AuthController::class, 'setup'])->middleware(['guest', 'throttle:10,1'])->name('setup.submit');
Route::middleware('auth')->group(function () {
    Route::view('/', 'app')->name('home');
    Route::post('/logout', [AuthController::class, 'logout'])->name('logout');
    Route::prefix('api/v1')->group(function () {
        Route::get('tracker', [ActivityController::class, 'index']);
        Route::post('sync', [ConnectController::class, 'sync'])->middleware('throttle:6,1');
        Route::post('ask', [ConnectController::class, 'ask'])->middleware('throttle:10,1');
        Route::controller(JournalController::class)->group(function () {
            Route::get('state', 'state');
            Route::post('record', 'save');
            Route::delete('record/{id}', 'remove')->whereNumber('id');
            Route::post('settings', 'settings');
            Route::post('timer', 'timer');
            Route::post('device', 'device');
            Route::get('export', 'export');
        });
    });
});
